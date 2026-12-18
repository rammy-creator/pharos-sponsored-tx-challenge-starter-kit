#!/usr/bin/env node
/**
 * SponsorFix: read-only, block-pinned counterfactual diagnosis for Pharos 0x53 calls.
 * It never loads or uses a private key and never signs or broadcasts a transaction.
 * Usage: node sponsorfix.mjs --from 0x... [--run 1] [--gas-limit 150000] [--max-fee-gwei 10]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Interface, JsonRpcProvider, getAddress, formatEther, toQuantity,
} from 'ethers';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootCandidates = [path.resolve(__dirname, '../..'), process.cwd(), __dirname];
const root = rootCandidates.find((candidate) => fs.existsSync(path.join(candidate, 'config.atlantic.json')));
if (!root) throw new Error('Could not locate config.atlantic.json from the Track 2 folder or current directory.');
const configPath = path.join(root, 'config.atlantic.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    // Only load the non-secret RPC and sponsor settings; deliberately ignore private-key variables.
    if (!match || !['PHAROS_RPC_URL', 'PHAROS_CHALLENGE_SPONSOR'].includes(match[1]) || Object.hasOwn(process.env, match[1])) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

function getArg(name, fallback = undefined) {
  const index = process.argv.indexOf(name);
  return index === -1 ? fallback : process.argv[index + 1];
}

const sponsorIface = new Interface([
  'function checkPayment((uint256 chainId,address sender,uint64 nonce,uint64 gasLimit,uint256 maxFeePerGas,uint256 effectivePriorityFeePerGas,(address to,uint256 value,bytes data)[] calls,bytes payerData) ctx) view returns (uint8 decision,uint256 reserveWei,uint256 remainingWei)',
]);
const appIface = new Interface([
  'function run(uint256 input) view returns (uint256)',
  'error ZeroInput()',
]);
const decisions = [
  'APPROVED', 'PAUSED', 'WRONG_CHAIN', 'SENDER_MISMATCH', 'NOT_SINGLE_CALL',
  'WRONG_TARGET', 'NONZERO_VALUE', 'WRONG_SELECTOR', 'GAS_LIMIT_TOO_HIGH', 'INSUFFICIENT_BUDGET',
];

function classify(decisionName, targetOk) {
  if (decisionName !== 'APPROVED') return 'SPONSOR_WILL_DECLINE';
  return targetOk ? 'SPONSOR_AND_TARGET_SIMULATE_OK' : 'SPONSOR_APPROVES_BUT_TARGET_REVERTS';
}

function diagnoseDecision(decisionName, targetOk) {
  if (decisionName === 'APPROVED' && !targetOk) {
    return {
      reason: 'The sponsor approves this request, but the target simulation reverts; approval can still reserve quota.',
      action: 'Do not broadcast casually. Review the target error; any calldata change is only a candidate and must match your intent.',
      semanticRisk: 'HIGH — changing calldata may change what the app does.',
      automaticChange: false,
    };
  }
  if (decisionName === 'APPROVED') {
    return {
      reason: 'Both sponsor preview and target simulation pass at the inspected block.',
      action: 'Recheck immediately before signing because sponsor state and quota can change.',
      semanticRisk: 'LOW — preview is block-specific, not a guarantee of later inclusion.',
      automaticChange: false,
    };
  }
  const guides = {
    PAUSED: ['The sponsor is paused.', 'Wait for the operator or use another explicitly authorized payment path; do not try to bypass the pause.'],
    WRONG_CHAIN: ['The request chain does not match the sponsor chain.', 'Use the intended chain configuration; for this challenge that is Atlantic chain 688689.'],
    SENDER_MISMATCH: ['The sender in the payment context does not match the recovered transaction sender.', 'Keep the real signer as sender; do not impersonate another account in payerData.'],
    NOT_SINGLE_CALL: ['This policy accepts exactly one call per sponsored transaction.', 'Submit one call only if that preserves the requested operation; otherwise choose a compatible sponsor.'],
    WRONG_TARGET: ['The target contract is not allowed by this sponsor.', 'Do not silently retarget. Use an allowed contract only if it is the contract you intend to call.'],
    NONZERO_VALUE: ['This sponsor rejects calls that transfer native value.', 'Set value to zero only if the operation does not require a transfer; otherwise use another authorized payment route.'],
    WRONG_SELECTOR: ['The function selector is not allowed by this sponsor.', 'Choose a permitted function only if it fulfills the same user intent; otherwise this sponsor is incompatible.'],
    GAS_LIMIT_TOO_HIGH: ['The requested gas limit exceeds the sponsor policy cap.', 'Use a measured estimate with a safety margin; do not blindly lower the limit below what execution needs.'],
    INSUFFICIENT_BUDGET: ['This sender has no remaining sponsor quota or not enough for the requested reservation.', 'There is no safe automatic fix: use only an account with an authorized grant or wait for an approved top-up; never switch/impersonate a sender automatically.'],
  };
  const [reason, action] = guides[decisionName] || ['The sponsor returned an unrecognized decision.', 'Stop and inspect the sponsor ABI and live state before signing.'];
  return { reason, action, semanticRisk: 'REVIEW — any change may affect user intent.', automaticChange: false };
}

function parseRpcError(error) {
  const raw = String(error?.shortMessage || error?.message || error || 'RPC call failed');
  return raw.replace(/https?:\/\/\S+/g, '[rpc]').slice(0, 240);
}

export async function diagnose(options = {}) {
  loadEnv(path.join(root, '.env'));
  const fromArg = options.from;
  if (!fromArg) {
    throw new Error('A public sender address is required.');
  }
  const from = getAddress(fromArg);
  const input = BigInt(options.run ?? '1');
  const to = getAddress(options.to ?? config.contracts.referenceApp);
  const sponsor = getAddress(options.sponsor ?? process.env.PHAROS_CHALLENGE_SPONSOR ?? config.contracts.challengeSponsor);
  const gasLimit = BigInt(options.gasLimit ?? config.gas.fallbackGasLimit ?? '150000');
  const maxFeeGwei = BigInt(options.maxFeeGwei ?? '10');
  const tipGwei = BigInt(options.tipGwei ?? '1');
  const maxFeePerGas = maxFeeGwei * 1_000_000_000n;
  const priorityFee = tipGwei * 1_000_000_000n;
  const value = BigInt(options.valueWei ?? '0');
  const data = options.data ?? appIface.encodeFunctionData('run', [input]);
  const rpcUrl = process.env.PHAROS_RPC_URL || config.network.defaultRpcUrl;
  const provider = new JsonRpcProvider(rpcUrl, Number(config.network.chainId));

  const net = await provider.getNetwork();
  if (net.chainId !== BigInt(config.network.chainId)) {
    throw new Error(`Wrong chain: expected ${config.network.chainId}, got ${net.chainId}`);
  }
  const blockHex = await provider.send('eth_blockNumber', []);
  const blockNumber = BigInt(blockHex);
  const blockTag = toQuantity(blockNumber);
  const nonceHex = await provider.send('eth_getTransactionCount', [from, blockTag]);
  const nonce = BigInt(nonceHex);
  const context = {
    chainId: BigInt(config.network.chainId),
    sender: from,
    nonce,
    gasLimit,
    maxFeePerGas,
    effectivePriorityFeePerGas: priorityFee,
    calls: [{ to, value, data }],
    payerData: '0x',
  };
  const previewData = sponsorIface.encodeFunctionData('checkPayment', [context]);
  const previewRaw = await provider.send('eth_call', [{ to: sponsor, data: previewData }, blockTag]);
  const [decision, reserveWei, remainingWei] = sponsorIface.decodeFunctionResult('checkPayment', previewRaw);
  const decisionName = decisions[Number(decision)] || `UNKNOWN_${decision}`;

  const isKnownZeroInput = to.toLowerCase() === config.contracts.referenceApp.toLowerCase()
    && data.toLowerCase() === appIface.encodeFunctionData('run', [0n]).toLowerCase();
  let targetResult;
  try {
    const returnData = await provider.send('eth_call', [{
      from, to, data, value: toQuantity(value), gas: toQuantity(gasLimit),
    }, blockTag]);
    targetResult = { ok: true, returnData };
  } catch (error) {
    targetResult = {
      ok: false,
      error: isKnownZeroInput ? 'ZeroInput(): ReferenceApp.run rejects input 0.' : parseRpcError(error),
    };
  }

  const diagnosis = diagnoseDecision(decisionName, targetResult.ok);
  const report = {
    tool: 'SponsorFix read-only diagnosis',
    chainId: Number(config.network.chainId),
    blockNumber: blockNumber.toString(),
    sender: from,
    sponsor,
    target: to,
    call: { input: input.toString(), valueWei: value.toString(), gasLimit: gasLimit.toString(), maxFeePerGasGwei: maxFeeGwei.toString() },
    sponsorPreview: {
      decision: decisionName,
      reservePros: formatEther(reserveWei),
      remainingBudgetPros: formatEther(remainingWei),
      remainingAfterApprovalPros: decisionName === 'APPROVED' && remainingWei >= reserveWei
        ? formatEther(remainingWei - reserveWei)
        : null,
      blockNumber: blockNumber.toString(),
    },
    feeAttributionIfBroadcast: decisionName === 'APPROVED'
      ? {
        payer: sponsor,
        sponsorQuotaReservedPros: formatEther(reserveWei),
        quotaStillReservedIfTargetReverts: true,
      }
      : {
        payer: 'sender, if the declined transaction is included',
        sponsorQuotaReservedPros: '0',
        senderMaximumGasExposurePros: formatEther(gasLimit * maxFeePerGas),
      },
    targetSimulation: targetResult,
    classification: classify(decisionName, targetResult.ok),
    diagnosis,
    broadcasted: false,
  };

  // Counterfactual example for the official ReferenceApp, which reverts on run(0).
  // It is advisory only and never mutates the original request or sends a transaction.
  if (to.toLowerCase() === config.contracts.referenceApp.toLowerCase() && input === 0n && !targetResult.ok) {
    const alternativeData = appIface.encodeFunctionData('run', [1n]);
    const alternativeContext = { ...context, calls: [{ to, value, data: alternativeData }] };
    const alternativePreview = await provider.send('eth_call', [{
      to: sponsor,
      data: sponsorIface.encodeFunctionData('checkPayment', [alternativeContext]),
    }, blockTag]);
    const [altDecision, altReserve, altRemaining] = sponsorIface.decodeFunctionResult('checkPayment', alternativePreview);
    let altTarget;
    try {
      const returnData = await provider.send('eth_call', [{
        from, to, data: alternativeData, value: toQuantity(value), gas: toQuantity(gasLimit),
      }, blockTag]);
      altTarget = { ok: true, returnData };
    } catch (error) {
      altTarget = { ok: false, error: parseRpcError(error) };
    }
    report.counterfactual = {
      label: 'Example only; changes run(0) to run(1), which changes the input and may not match your intent.',
      decision: decisions[Number(altDecision)] || `UNKNOWN_${altDecision}`,
      reservePros: formatEther(altReserve),
      remainingBudgetPros: formatEther(altRemaining),
      targetSimulation: altTarget,
      broadcasted: false,
    };
  }

  await provider.destroy();
  return report;
}

async function main() {
  const from = getArg('--from');
  if (!from) throw new Error('Usage: node tracks/02-preflight-guard/sponsorfix.mjs --from 0xSENDER [--run 1]');
  const report = await diagnose({
    from,
    run: getArg('--run', '1'),
    to: getArg('--to', config.contracts.referenceApp),
    sponsor: getArg('--sponsor', process.env.PHAROS_CHALLENGE_SPONSOR || config.contracts.challengeSponsor),
    gasLimit: getArg('--gas-limit', config.gas.fallbackGasLimit || '150000'),
    maxFeeGwei: getArg('--max-fee-gwei', '10'),
    tipGwei: getArg('--tip-gwei', '1'),
    valueWei: getArg('--value-wei', '0'),
    data: getArg('--data'),
  });
  console.log(JSON.stringify(report, null, 2));
}

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectExecution && process.argv.includes('--help')) {
  console.log('Read-only: node tracks/02-preflight-guard/sponsorfix.mjs --from 0xSENDER [--run 1] [--gas-limit 150000] [--max-fee-gwei 10]');
} else if (isDirectExecution) {
  main().catch((error) => {
    console.error(`SponsorFix error: ${parseRpcError(error)}`);
    process.exitCode = 1;
  });
}

export { classify, decisions, diagnoseDecision };
