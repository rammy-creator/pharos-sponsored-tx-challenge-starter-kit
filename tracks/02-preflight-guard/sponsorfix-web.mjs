#!/usr/bin/env node
/** Read-only SponsorFix web experience. No key loading, signing, or broadcasting. */
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = [path.resolve(here, '../..'), process.cwd(), here]
  .find((dir) => fs.existsSync(path.join(dir, 'config.atlantic.json')));
if (!root) throw new Error('Could not locate config.atlantic.json. Run the server from the starter-kit repository.');
const cli = path.join(here, 'sponsorfix.mjs');
const port = Number(process.env.PORT || 4173);

const page = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#f5f4ef">
<meta name="description" content="Understand sponsored transaction failures before you send. Read-only preflight for Pharos Atlantic.">
<title>SponsorFix — See the risk before you send</title>
<style>
:root{color-scheme:light;--paper:#f5f4ef;--white:#fff;--ink:#13211d;--muted:#69756e;--line:#dce2d8;--green:#caff55;--green-dark:#18351e;--coral:#ff755d;--navy:#15251f;--soft:#edf0e9;--shadow:0 24px 70px #13211d12}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.55 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}button,input{font:inherit}a{color:inherit;text-decoration:none}.wrap{width:min(1160px,calc(100% - 48px));margin:auto}.topbar{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #dfe3da}.brand{display:inline-flex;align-items:center;gap:11px;font-size:15px;font-weight:850;letter-spacing:-.035em}.brandmark{width:34px;height:34px;border-radius:11px;background:var(--green);display:grid;place-items:center;color:var(--ink);box-shadow:inset 0 0 0 1px #13211d12}.brandmark svg{width:20px;height:20px}.brand small{display:block;color:#778079;font-size:9px;letter-spacing:.16em;font-weight:750;margin-top:-2px}.navright{display:flex;gap:22px;align-items:center;font-size:12px;font-weight:700;color:#536158}.navright a:hover{color:#182a20}.network{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:99px;background:#ffffff96;padding:8px 12px;color:#34463a}.dot{height:7px;width:7px;background:#83ca43;border-radius:50%;box-shadow:0 0 0 3px #83ca4324}
.hero{padding:64px 0 48px;display:grid;grid-template-columns:1fr .83fr;gap:44px;align-items:center}.eyebrow{display:flex;align-items:center;gap:9px;color:#526259;text-transform:uppercase;font-size:10px;letter-spacing:.17em;font-weight:850}.eyebrow:before{content:"";display:block;width:24px;height:2px;background:var(--coral)}h1{font-size:clamp(48px,7.1vw,84px);letter-spacing:-.078em;line-height:.96;margin:22px 0 22px;font-weight:790;max-width:660px}h1 em{font-style:normal;color:#788b4c}.intro{max-width:540px;color:#59665e;font-size:17px;line-height:1.7;margin:0}.hero-points{display:flex;gap:18px;flex-wrap:wrap;margin-top:26px;color:#425248;font-size:12px;font-weight:700}.hero-points span{display:inline-flex;align-items:center;gap:7px}.check{height:18px;width:18px;border-radius:50%;background:#e4eed8;color:#39612a;display:grid;place-items:center;font-size:11px;font-weight:900}.hero-stamp{display:flex;gap:10px;align-items:center;margin-top:35px;color:#79847d;font-size:10px;letter-spacing:.11em;text-transform:uppercase;font-weight:750}.hero-stamp b{color:#21392a}
.analyzer{position:relative;background:var(--navy);color:#f6f7ef;border-radius:23px;padding:25px;box-shadow:0 26px 80px #12231e24;overflow:hidden}.analyzer:before{content:"";position:absolute;width:290px;height:290px;border-radius:50%;border:1px solid #ffffff0c;right:-135px;top:-165px;box-shadow:0 0 0 35px #ffffff05,0 0 0 70px #ffffff04}.analyzer-head{display:flex;justify-content:space-between;align-items:flex-start;position:relative}.analyzer-title{font-size:17px;font-weight:780;letter-spacing:-.03em}.analyzer-kicker{font-size:10px;color:#a6b3a9;margin-top:4px}.live-pill{border:1px solid #ffffff20;border-radius:99px;padding:6px 9px;display:flex;align-items:center;gap:7px;color:#d8e6d6;font-size:9px;text-transform:uppercase;letter-spacing:.1em;font-weight:800}.live-pill i{width:6px;height:6px;background:var(--green);border-radius:50%}.formbody{margin-top:25px}.fieldlabel{display:flex;justify-content:space-between;color:#dfe8dc;font-size:11px;font-weight:700;margin-bottom:8px}.fieldlabel small{color:#91a095;font-weight:500}.inputbox{width:100%;height:48px;border:1px solid #43544a;border-radius:10px;background:#0f1d18;color:#fff;padding:0 13px;outline:none;font:12px ui-monospace,SFMono-Regular,Menlo,monospace;transition:border .18s,box-shadow .18s}.inputbox::placeholder{color:#738178}.inputbox:focus{border-color:var(--green);box-shadow:0 0 0 3px #caff5522}.input-help{font-size:10px;color:#96a499;margin:7px 1px 17px}.inputrow{display:grid;grid-template-columns:1fr 105px;gap:12px;align-items:end}.selectish{height:48px;border:1px solid #43544a;border-radius:10px;background:#0f1d18;color:white;padding:0 12px;width:100%;outline:none}.analyze{height:50px;width:100%;border:0;border-radius:10px;background:var(--green);color:#152019;font-size:13px;font-weight:850;letter-spacing:-.01em;cursor:pointer;transition:transform .18s,background .18s;display:flex;align-items:center;justify-content:center;gap:9px}.analyze:hover{transform:translateY(-2px);background:#d7ff83}.analyze:disabled{opacity:.68;cursor:wait;transform:none}.arrow{font-size:17px;line-height:1}.safetyline{display:flex;gap:9px;align-items:flex-start;border-top:1px solid #ffffff17;margin-top:19px;padding-top:15px;font-size:10px;line-height:1.55;color:#a9b6ac}.safety-icon{color:var(--green);font-size:13px}.quick-title{font-size:9px;text-transform:uppercase;letter-spacing:.15em;color:#a0ada3;font-weight:800;margin:22px 0 9px}.quickcases{display:flex;gap:8px;flex-wrap:wrap}.casebtn{border:1px solid #46564b;border-radius:8px;background:#1a2b23;color:#e2e9df;padding:8px 10px;font-size:10px;cursor:pointer;transition:all .16s}.casebtn:hover{border-color:var(--green);color:var(--green)}
#status{min-height:22px;margin:0 0 8px;color:#536259;font-size:12px;font-weight:650}.results{padding:0 0 28px}.result-top{display:flex;justify-content:space-between;align-items:end;margin-bottom:15px;gap:20px}.result-top h2{font-size:26px;letter-spacing:-.055em;margin:0}.result-top p{color:var(--muted);font-size:12px;margin:3px 0 0}.result-stamp{font-size:10px;color:#58675c;text-align:right}.result-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.result-card{background:var(--white);border:1px solid var(--line);border-radius:14px;padding:17px;min-width:0;box-shadow:0 5px 18px #10241906}.result-card h3{font-size:9px;color:#69776e;text-transform:uppercase;letter-spacing:.14em;margin:0 0 13px}.result-value{font-size:16px;font-weight:800;letter-spacing:-.03em;overflow-wrap:anywhere}.result-detail{font-size:11px;color:#707c73;margin-top:7px;overflow-wrap:anywhere}.badge{display:inline-flex;border-radius:99px;padding:5px 8px;font-size:9px;letter-spacing:.07em;font-weight:850;margin-bottom:10px}.good{background:#e2f4d6;color:#31561c}.bad{background:#ffe3df;color:#a33b2a}.warn{background:#fff0cd;color:#78540d}.wide{grid-column:span 2}.recommend{grid-column:span 2;background:#eaf1df;border-color:#d7e5c5}.recommend h3{color:#536b39}.recommend .result-value{font-size:15px;line-height:1.45}.recommend .result-detail{color:#52634a}.counter{grid-column:span 2;background:#edf4f1;border-color:#dce7e1}.counter h3{color:#4e7160}.counter .result-value{font-size:14px}.hidden{display:none!important}
.how{padding:78px 0 80px;border-top:1px solid var(--line)}.section-head{display:flex;justify-content:space-between;gap:30px;align-items:end;margin-bottom:28px}.section-head h2{font-size:clamp(32px,4vw,48px);letter-spacing:-.065em;line-height:1.05;margin:11px 0 0;max-width:590px}.section-head p{font-size:13px;color:#68756d;max-width:300px;margin:0}.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:13px}.step{padding:22px;background:#fff;border:1px solid var(--line);border-radius:15px;min-height:164px}.step-num{height:28px;width:28px;border-radius:9px;display:grid;place-items:center;background:var(--soft);color:#50643a;font-size:11px;font-weight:850}.step h3{font-size:16px;letter-spacing:-.035em;margin:17px 0 7px}.step p{font-size:12px;color:#6c786f;margin:0;max-width:280px}.statement{background:#d9f482;border-radius:19px;padding:34px 36px;display:flex;justify-content:space-between;align-items:center;gap:20px;margin:0 0 70px}.statement strong{font-size:clamp(22px,3vw,34px);letter-spacing:-.055em;line-height:1.1;max-width:650px}.statement span{font-size:10px;text-transform:uppercase;letter-spacing:.14em;font-weight:850;color:#3c5224;white-space:nowrap}.footer{border-top:1px solid var(--line);padding:22px 0 30px;display:flex;justify-content:space-between;gap:20px;color:#738078;font-size:10px}.footer strong{color:#344339}.footnote{max-width:660px;text-align:right}
@media(max-width:850px){.hero{grid-template-columns:1fr;gap:32px;padding-top:48px}.hero-copy{max-width:690px}.analyzer{max-width:650px;width:100%;margin:auto}.result-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.result-card{grid-column:span 1}.wide,.recommend,.counter{grid-column:span 2}.how{padding-top:58px}.statement{margin-bottom:52px}}
@media(max-width:560px){.wrap{width:min(100% - 30px,1160px)}.topbar{height:64px}.navright{gap:0}.navright>a{display:none}.hero{padding:40px 0 31px;gap:25px}h1{font-size:54px}.intro{font-size:15px}.hero-points{gap:10px 15px;font-size:11px}.analyzer{padding:19px;border-radius:17px}.inputrow{grid-template-columns:1fr 91px}.result-top{align-items:start;flex-direction:column;gap:6px}.result-stamp{text-align:left}.result-grid{gap:9px}.result-card{padding:14px}.result-value{font-size:14px}.result-detail{font-size:10px}.section-head{display:block}.section-head p{margin-top:14px}.steps{grid-template-columns:1fr}.step{min-height:0}.statement{padding:25px;display:block}.statement span{display:block;margin-top:13px}.footer{display:block}.footnote{text-align:left;margin-top:9px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition:none!important}}
</style></head>
<body>
<header class="wrap topbar"><a class="brand" href="#top" aria-label="SponsorFix home"><span class="brandmark"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 17 17.5 4.5M8 4.5h9.5V14" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>SPONSORFIX<small>TRANSACTION PREFLIGHT</small></span></a><div class="navright"><a href="#how">How it works</a><span class="network"><i class="dot"></i> Pharos Atlantic</span></div></header>
<main id="top">
<section class="wrap hero" aria-labelledby="hero-title"><div class="hero-copy"><div class="eyebrow">Sponsored calls, made legible</div><h1 id="hero-title">See the risk<br>before you <em>send.</em></h1><p class="intro">A sponsored transaction can fail in more than one way. SponsorFix checks the sponsor decision and the app call separately—so you know who may pay, what may revert, and what to do next.</p><div class="hero-points"><span><i class="check">✓</i> Block-pinned preview</span><span><i class="check">✓</i> No wallet connection</span><span><i class="check">✓</i> Never broadcasts</span></div><div class="hero-stamp"><b>Pharos Atlantic</b><span>·</span><span>Read-only by design</span></div></div>
<section class="analyzer" aria-label="SponsorFix transaction analyzer"><div class="analyzer-head"><div><div class="analyzer-title">Run a preflight</div><div class="analyzer-kicker">Check the call before it leaves your app.</div></div><span class="live-pill"><i></i> Read-only</span></div>
<form id="form" class="formbody"><label class="fieldlabel" for="sender">Public sender address <small>Never enter a private key</small></label><input class="inputbox" id="sender" name="sender" autocomplete="off" spellcheck="false" placeholder="0x…"><div class="input-help">An account is needed to evaluate sponsor eligibility.</div><div class="inputrow"><div><label class="fieldlabel" for="input">ReferenceApp.run input</label><input class="selectish" id="input" name="input" type="number" min="0" step="1" value="1" required></div><button class="analyze" id="submit" type="submit">Analyze this call <span class="arrow">↗</span></button></div></form>
<div class="quick-title">Explore a known scenario</div><div class="quickcases"><button class="casebtn" type="button" data-address="0xeD99695C5c0f2c159B0165d8Ba4b34c41605d4d2" data-run="0">A · sponsored app revert</button><button class="casebtn" type="button" data-address="0x1c272BDC4EEd2B1f2b46Dd3bF441006aCaaEa828" data-run="1">C · sponsor budget limit</button></div><div class="safetyline"><span class="safety-icon">✳</span><span>We only simulate against public chain state. No wallet, signature, or transaction is involved.</span></div></section></section>
<section class="wrap results hidden" id="results" aria-live="polite"><div class="result-top"><div><h2>Your preflight, at a glance.</h2><p>One snapshot. Two checks. A safer next step.</p></div><div class="result-stamp" id="snapshotMeta"></div></div><div class="result-grid"><article class="result-card"><h3>01 · Sponsor policy</h3><span id="sponsorBadge" class="badge"></span><div id="decision" class="result-value"></div><div id="reserve" class="result-detail"></div></article><article class="result-card"><h3>02 · App behavior</h3><span id="targetBadge" class="badge"></span><div id="target" class="result-value"></div><div id="targetDetail" class="result-detail"></div></article><article class="result-card"><h3>Who may pay?</h3><div id="payer" class="result-value"></div><div id="quota" class="result-detail"></div><div id="exposure" class="result-detail"></div></article><article class="result-card"><h3>Snapshot details</h3><div id="block" class="result-value"></div><div id="senderDisplay" class="result-detail" style="font-family:ui-monospace,monospace"></div></article><article class="result-card recommend"><h3>Recommended next step</h3><div id="reason" class="result-value"></div><div id="action" class="result-detail"></div><div id="risk" class="result-detail"></div></article><article id="counter" class="result-card counter hidden"><h3>Counterfactual · example only</h3><div id="counterText" class="result-value"></div><div id="counterDetail" class="result-detail"></div></article></div></section>
<div class="wrap" id="status" role="status" aria-live="polite"></div>
<section class="wrap how" id="how"><div class="section-head"><div><div class="eyebrow">A clearer mental model</div><h2>One call. Two different ways it can go wrong.</h2></div><p>Don't mistake sponsor approval for app success—or a sponsor decline for a safe call.</p></div><div class="steps"><article class="step"><div class="step-num">01</div><h3>Check the sponsor</h3><p>Will policy approve this sender and call? See the decision and quota reservation.</p></article><article class="step"><div class="step-num">02</div><h3>Check the app</h3><p>Does the target call simulate successfully at that same block—or will it revert?</p></article><article class="step"><div class="step-num">03</div><h3>Choose with context</h3><p>Understand likely fee exposure and the recommended action. SponsorFix never changes intent for you.</p></article></div></section>
<section class="wrap statement"><strong>Better sponsored transactions start with knowing what you're actually asking the network to do.</strong><span>Diagnose first · Decide yourself</span></section>
</main><footer class="wrap footer"><div><strong>SPONSORFIX</strong> · Pharos Atlantic</div><div class="footnote">Read-only previews are not guarantees. Sponsor policy, quota, and chain state may change before inclusion. Any calldata change may change app behavior; review it before use.</div></footer>
<script>
const form=document.getElementById('form');
const statusEl=document.getElementById('status');
const results=document.getElementById('results');
const $=id=>document.getElementById(id);
function setBadge(el,text,kind){el.textContent=text;el.className='badge '+kind}
document.querySelectorAll('.casebtn').forEach(button=>button.addEventListener('click',()=>{
  $('sender').value=button.dataset.address;
  $('input').value=button.dataset.run;
  $('sender').focus();
  statusEl.textContent='Example loaded. Review the address and input, then run the preflight.';
}));
form.addEventListener('submit',async event=>{
  event.preventDefault();
  results.classList.add('hidden');
  const sender=$('sender').value.trim();
  const input=Number($('input').value);
  if(!/^0x[0-9a-fA-F]{40}$/.test(sender)){statusEl.textContent='Enter a valid public address. Private keys are never needed.';$('sender').focus();return;}
  if(!Number.isSafeInteger(input)||input<0){statusEl.textContent='Enter a non-negative whole-number input.';$('input').focus();return;}
  $('submit').disabled=true;statusEl.textContent='Checking sponsor policy and app behavior at the same block…';
  try{
    const response=await fetch('/api/diagnose',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({from:sender,run:input})});
    const report=await response.json();
    if(!response.ok)throw new Error(report.error||'Diagnosis request failed');
    const approved=report.sponsorPreview.decision==='APPROVED';
    const targetOk=report.targetSimulation.ok;
    setBadge($('sponsorBadge'),approved?'SPONSOR APPROVES':'SPONSOR DECLINES',approved?'good':'bad');
    $('decision').textContent=report.sponsorPreview.decision;
    $('reserve').textContent='Quota reserve: '+report.sponsorPreview.reservePros+' PROS · before approval: '+report.sponsorPreview.remainingBudgetPros+' PROS';
    setBadge($('targetBadge'),targetOk?'SIMULATION SUCCEEDS':'TARGET REVERTS',targetOk?'good':'warn');
    $('target').textContent=targetOk?'Call succeeds at preview block':'Call reverts at preview block';
    $('targetDetail').textContent=targetOk?'Read-only simulation succeeded.':(report.targetSimulation.error||'Target call reverted.');
    $('payer').textContent=approved?'Sponsor, if included':'Sender may pay if included';
    $('quota').textContent='Potential sponsor quota reserve: '+report.feeAttributionIfBroadcast.sponsorQuotaReservedPros+' PROS';
    $('exposure').textContent=report.feeAttributionIfBroadcast.senderMaximumGasExposurePros?'Sender maximum gas exposure: '+report.feeAttributionIfBroadcast.senderMaximumGasExposurePros+' PROS':'Sponsor quota may be reserved even if the app reverts.';
    $('block').textContent='Block #'+report.blockNumber;
    $('senderDisplay').textContent=report.sender;
    $('snapshotMeta').textContent='PHAROS ATLANTIC · BLOCK '+report.blockNumber+' · NO TRANSACTION SENT';
    $('reason').textContent=report.diagnosis.reason;
    $('action').textContent=report.diagnosis.action;
    $('risk').textContent=report.diagnosis.semanticRisk;
    if(report.counterfactual){
      $('counter').classList.remove('hidden');
      $('counterText').textContent='run(1): '+report.counterfactual.decision+' · '+(report.counterfactual.targetSimulation.ok?'target succeeds':'target reverts');
      $('counterDetail').textContent=report.counterfactual.label+' This is an intent-changing example—not a recommendation. No transaction was sent.';
    }else{$('counter').classList.add('hidden');}
    results.classList.remove('hidden');statusEl.textContent='Preflight complete. No transaction was sent.';
    results.scrollIntoView({behavior:'smooth',block:'start'});
  }catch(error){statusEl.textContent='Could not complete preflight: '+String(error.message||error).slice(0,220);}
  finally{$('submit').disabled=false;}
});
</script></body></html>`;

function send(res, status, type, body) {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:",
  });
  res.end(body);
}

function runCli(sender, input) {
  return new Promise((resolve, reject) => {
    const childEnv = { ...process.env };
    for (const name of Object.keys(childEnv)) if (/^PRIVATE_KEY_/i.test(name)) delete childEnv[name];
    const child = spawn(process.execPath, [cli, '--from', sender, '--run', String(input)], {
      cwd: root, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), 20_000);
    child.stdout.on('data', (chunk) => { stdout += chunk; if (stdout.length > 100_000) child.kill('SIGTERM'); });
    child.stderr.on('data', (chunk) => { stderr += chunk; if (stderr.length > 4_000) child.kill('SIGTERM'); });
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) return reject(new Error('RPC diagnosis failed. Check Codespaces terminal for a non-secret error.'));
      try { resolve(JSON.parse(stdout)); }
      catch { reject(new Error('Diagnosis returned invalid JSON.')); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    return send(res, 200, 'text/html; charset=utf-8', page);
  }
  if (req.method === 'POST' && req.url === '/api/diagnose') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; if (body.length > 4096) req.destroy(); });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        if (typeof payload.from !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(payload.from)) {
          return send(res, 400, 'application/json; charset=utf-8', JSON.stringify({ error: 'A valid public sender address is required.' }));
        }
        const input = Number(payload.run);
        if (!Number.isSafeInteger(input) || input < 0 || input > 1_000_000) {
          return send(res, 400, 'application/json; charset=utf-8', JSON.stringify({ error: 'Input must be a whole number from 0 to 1000000.' }));
        }
        const report = await runCli(payload.from, input);
        return send(res, 200, 'application/json; charset=utf-8', JSON.stringify(report));
      } catch (error) {
        return send(res, 500, 'application/json; charset=utf-8', JSON.stringify({ error: String(error.message || 'Read-only diagnosis failed').slice(0, 220) }));
      }
    });
    return;
  }
  return send(res, 404, 'text/plain; charset=utf-8', 'Not found');
});

server.listen(port, '0.0.0.0', () => {
  console.log('SponsorFix read-only UI listening on 0.0.0.0:' + port);
});
