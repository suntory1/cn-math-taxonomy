#!/usr/bin/env node
/* 运行构建产物的浏览器回归：BASE_URL=http://127.0.0.1:8080 CHROME=/path/to/chrome node tests/test_selfhost_browser.js */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { spawn } = require('child_process');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cnm-selfhost-'));
const base = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, label) {
  const end = Date.now() + 20000;
  while (Date.now() < end) { if (await fn()) return; await sleep(100); }
  throw new Error('Timeout: ' + label);
}
class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.handlers = [];
    ws.addEventListener('message', e => {
      const m = JSON.parse(e.data);
      if (m.id) {
        const p = this.pending.get(m.id); this.pending.delete(m.id);
        if (m.error) p.reject(new Error(p.method + ": " + m.error.message)); else p.resolve(m.result);
      } else this.handlers.forEach(fn => fn(m));
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject, method }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  }
}

let chrome, cdp;
(async () => {
  assert.ok(process.env.CHROME, '请设置 CHROME 浏览器路径');
  const profile = path.join(out, 'profile');
  chrome = spawn(process.env.CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu',
    '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0',
    '--user-data-dir=' + profile, 'about:blank'],
    { stdio: ['ignore', 'ignore', fs.openSync(path.join(out, 'chrome.log'), 'w')] });
  const active = path.join(profile, 'DevToolsActivePort');
  await until(() => fs.existsSync(active), 'Chrome debugger');
  const port = fs.readFileSync(active, 'utf8').split('\n')[0];
  const tabs = await fetch('http://127.0.0.1:' + port + '/json').then(r => r.json());
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
  cdp = new CDP(ws);
  const errors = [], external = [], failed = [];
  cdp.handlers.push(m => {
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails);
    if (m.method === 'Network.requestWillBeSent' && /^https?:/.test(m.params.request.url) && !m.params.request.url.startsWith(base + '/')) external.push(m.params.request.url);
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) failed.push([m.params.response.url, m.params.response.status]);
  });
  for (const domain of ['Page', 'Runtime', 'Network']) await cdp.send(domain + '.enable');
  async function page(url, ready) {
    await cdp.send('Page.navigate', { url: base + url });
    await until(() => cdp.eval('location.href === ' + JSON.stringify(base + url) + ' && document.readyState === "complete" && (' + ready + ')'), url);
    assert.equal(await cdp.eval('!!window.CnmAccount'), false, '默认禁用云登录');
  }
  const topics = await fetch(base + '/data/topics.json').then(r => r.json());
  const subjects = [...new Set(topics.map(t => t.subject || 'math'))];
  for (const subject of subjects) {
    const expected = topics.length;
    await page('/?subject=' + subject, 'Number(document.getElementById("n-topics")?.textContent.replace(/,/g, "")) === ' + expected);
    const count = await cdp.eval('Number(document.getElementById("n-topics").textContent.replace(/,/g, ""))');
    assert.equal(count, expected, subject);
    const t = topics.find(t => (t.subject || 'math') === subject);
    await page('/explore/?subject=' + subject + '#' + t.id, '!!document.querySelector("#detail .detail-title")');
    assert.equal(await cdp.eval('document.querySelector("#detail .detail-title").textContent'), t.name);
    await page('/diagnose/?subject=' + subject + '&target=' + t.id, '!!document.querySelector(".q-title")');
    console.log('PASS: ' + subject + ' 首页计数、图谱、诊断');
  }
  await page('/explore/#cnm_p218', '!!document.querySelector(".q-figure img")');
  await cdp.eval('document.querySelector(".q-figure img").scrollIntoView()');
  await until(() => cdp.eval('document.querySelector(".q-figure img").naturalWidth > 0'), 'WebP loaded');
  await page('/diagnose/?target=cnm_p254&demo=1&step=0&seed=selfhost', '!!document.querySelector(".q-title")');
  assert.equal(await cdp.eval('ShareCard.url'), base + '/?from=share');
  await cdp.eval('document.querySelector(".q-figure img")?.scrollIntoView()');
  await until(() => cdp.eval('document.querySelector(".q-figure img")?.naturalWidth > 0'), 'diagnose WebP');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
  await cdp.send('Page.captureScreenshot', { format: 'png' }).then(r => fs.writeFileSync(path.join(out, 'diagnose-mobile.png'), Buffer.from(r.data, 'base64')));
  await until(() => cdp.eval('!!navigator.serviceWorker.controller'), 'PWA activation');
  await page('/', 'Number(document.getElementById("n-topics")?.textContent.replace(/,/g, "")) > 0');
  await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await cdp.send('Page.reload');
  await until(() => cdp.eval('document.readyState === "complete" && Number(document.getElementById("n-topics")?.textContent.replace(/,/g, "")) > 0'), 'offline homepage');
  assert.deepStrictEqual(errors, []);
  assert.deepStrictEqual(external, []);
  assert.deepStrictEqual(failed, []);
  console.log('PASS: 两个页面的本地 WebP、当前域名分享、375px 截图、PWA 离线首页；无外站请求和页面异常');
  console.log('Artifacts: ' + out);
})().catch(async e => { console.error(e.stack); if (cdp) console.error(await cdp.eval('({url:location.href,body:document.body.innerText.slice(0,1800)})')); process.exitCode = 1; }).finally(() => {
  if (cdp) cdp.ws.close();
  if (chrome) chrome.kill();
});
