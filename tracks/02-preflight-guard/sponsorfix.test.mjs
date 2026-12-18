import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, decisions, diagnoseDecision } from './sponsorfix.mjs';

test('distinguishes a sponsor refusal', () => {
  assert.equal(classify('INSUFFICIENT_BUDGET', true), 'SPONSOR_WILL_DECLINE');
  assert.equal(classify('WRONG_SELECTOR', false), 'SPONSOR_WILL_DECLINE');
});

test('distinguishes approved app revert from approved success', () => {
  assert.equal(classify('APPROVED', false), 'SPONSOR_APPROVES_BUT_TARGET_REVERTS');
  assert.equal(classify('APPROVED', true), 'SPONSOR_AND_TARGET_SIMULATE_OK');
});

test('challenge enum decision names match the verified Solidity ordering', () => {
  assert.equal(decisions[0], 'APPROVED');
  assert.equal(decisions[5], 'WRONG_TARGET');
  assert.equal(decisions[9], 'INSUFFICIENT_BUDGET');
});

test('approved revert warns about quota burn and refuses silent calldata edits', () => {
  const result = diagnoseDecision('APPROVED', false);
  assert.match(result.reason, /reserve quota/i);
  assert.equal(result.automaticChange, false);
  assert.match(result.semanticRisk, /HIGH/);
});

test('zero quota advice never suggests impersonating another account', () => {
  const result = diagnoseDecision('INSUFFICIENT_BUDGET', true);
  assert.match(result.reason, /no remaining sponsor quota/i);
  assert.match(result.action, /never switch\/impersonate/i);
  assert.equal(result.automaticChange, false);
});

test('gas-cap advice is measured rather than blindly reducing the limit', () => {
  const result = diagnoseDecision('GAS_LIMIT_TOO_HIGH', true);
  assert.match(result.action, /measured estimate/i);
  assert.equal(result.automaticChange, false);
});
