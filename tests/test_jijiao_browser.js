#!/usr/bin/env node
/* 运行构建产物的浏览器回归：BASE_URL=http://127.0.0.1:8080 CHROME=/path/to/chrome node tests/test_selfhost_browser.js */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { spawn } = require('child_process');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cnm-jijiao-'));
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
  const mapping = await fetch(base + '/data/mappings/jijiao-math.json').then(r => r.json());
  const hujiao = await fetch(base + '/data/mappings/hujiao-math.json').then(r => r.json());
  const mapped6 = Object.keys(mapping.entries).filter(id => mapping.entries[id].grade === 6).sort();
  const ids = () => cdp.eval('Array.from(document.querySelectorAll("#list .topic-item")).map(e => e.dataset.jump).sort()');
  const select = (selector, value) => cdp.eval(`(() => { const s = document.querySelector(${JSON.stringify(selector)}); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event('change', {bubbles:true})); })()`);
  const click = selector => cdp.eval(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const text = selector => cdp.eval(`document.querySelector(${JSON.stringify(selector)})?.textContent || ''`);

  await page('/explore/', '!!window.CnmChildren && document.getElementById("count").textContent.includes("显示")');
  await select('#fGrade', '6');
  await select('#fEdition', 'jijiao');
  await until(async () => (await ids()).length === mapped6.length, '冀教六年级目录');
  assert.deepEqual(await ids(), mapped6);
  assert.ok(!(await text('#list')).includes('初中预备'));
  assert.ok((await text('#list')).includes('六年级上册') && (await text('#list')).includes('六年级下册'));
  await select('#fEdition', 'hujiao');
  await until(async () => (await text('#edition-note')).includes('预备年级'), '沪教六年级空态');
  assert.deepEqual(await ids(), []);
  await select('#fEdition', 'jijiao');
  await until(async () => (await ids()).length === mapped6.length, '切回冀教');
  assert.deepEqual(await ids(), mapped6);
  console.log('PASS: 冀教六上/六下按映射筛选，与沪教切换不串册次');

  await page('/diagnose/', '!!document.getElementById("grade-card")');
  assert.equal(await cdp.eval('document.querySelector("#edition-card [aria-selected=true]").dataset.value'), 'jijiao');
  await click('#progress-card [data-value="全"]');
  await click('#grade-card [aria-label="年级"] [data-value="六"]');
  assert.ok(!(await cdp.eval('document.getElementById("btn-grade-start").disabled')));
  assert.ok((await text('#grade-info')).includes(mapped6.length + ' 个知识点'));
  await click('#grade-card [aria-label="范围"] [data-value="下"]');
  const down = mapped6.filter(id => mapping.entries[id].term === 2);
  assert.ok((await text('#grade-info')).includes(down.length + ' 个知识点'));
  await click('#btn-grade-start');
  await until(() => cdp.eval('!!document.querySelector(".q-title")'), '冀教六下整体诊断');
  assert.ok((await cdp.eval('document.body.innerText')).includes('冀教版'));
  const saved = await cdp.eval(`(() => { const k = Object.keys(localStorage).find(k => k.startsWith('cnmDiagnose.session')); return JSON.parse(localStorage.getItem(k)); })()`);
  assert.deepEqual(saved.targets.slice().sort(), down);
  await cdp.eval(`Object.keys(localStorage).filter(k => k.startsWith('cnmDiagnose.session')).forEach(k => localStorage.removeItem(k))`);
  console.log('PASS: 冀教六下整体诊断实际目标与11个映射知识点一致');

  await page('/diagnose/', '!!document.getElementById("edition-card")');
  await click('#edition-card [data-value="hujiao"]');
  await until(() => cdp.eval('document.querySelector("#edition-card [aria-selected=true]").dataset.value === "hujiao"'), '沪教诊断');
  await cdp.eval(`window.originalEditionLoad = CnmEdition.load; CnmEdition.load = async () => { throw new Error('simulated unavailable mapping'); }`);
  await click('#edition-card [data-value="jijiao"]');
  await until(() => cdp.eval('document.body.innerText.includes("教材册次加载失败")'), '映射失败提示');
  assert.equal(await cdp.eval('CnmChildren.currentEdition("math")'), 'jijiao');
  assert.equal(await cdp.eval('!!document.getElementById("grade-card") || !!document.getElementById("target-list")'), false);
  await cdp.eval('CnmEdition.load = window.originalEditionLoad');
  await cdp.eval('Array.from(document.querySelectorAll("button")).find(b => b.textContent === "重试").click()');
  await until(() => cdp.eval('!!document.getElementById("grade-card")'), '失败后重试');
  assert.equal(await cdp.eval('document.querySelector("#edition-card [aria-selected=true]").dataset.value'), 'jijiao');
  console.log('PASS: 映射失败保留冀教选择、隐藏目标池，重试后恢复');

  await page('/children/', '!!document.querySelector("#f-math-edition option[value=jijiao]")');
  await cdp.eval(`localStorage.clear(); document.getElementById('f-name').value='冀教测试'; document.getElementById('f-grade').value='六年级'; document.getElementById('f-book').value='冀教版'; document.getElementById('f-math-edition').value='jijiao'; document.getElementById('form').requestSubmit()`);
  await until(() => cdp.eval('CnmChildren.list().length === 1'), '创建冀教档案');
  assert.equal(await cdp.eval('CnmChildren.currentEdition("math")'), 'jijiao');
  const childIds = await cdp.eval(`(() => {
    const a = CnmChildren.current().id;
    const b = CnmChildren.add({name:'沪教测试',grade:'五年级',textbook:'沪教版',editions:{math:'hujiao'}}).child.id;
    [a,b].forEach(id => CnmChildren.saveRecord(id,{key:'browser-test',subject:'math',label:'目录验证',weak:['cnm_p078'],shaky:[],roots:[],mastered:[],targets:['cnm_p078'],counts:{weak:1,shaky:0,mastered:0,untested:0}}));
    return [a,b];
  })()`);
  const jid = mapping.entries.cnm_p078;
  const hid = hujiao.entries.cnm_p078;
  assert.notEqual(jid.unit, hid.unit, '样本须能识别两个教材的章节差异');
  await page('/children/history.html', '!!document.querySelector(".wk-meta")');
  assert.ok((await text('.wk-meta')).includes(jid.unit));
  await select('#kid-select', childIds[1]);
  assert.ok((await text('.wk-meta')).includes(hid.unit));
  await select('#kid-select', childIds[0]);
  assert.ok((await text('.wk-meta')).includes(jid.unit));
  assert.ok(!(await text('.wk-meta')).includes(hid.unit));
  await cdp.send('Page.captureScreenshot', {format:'png'}).then(r => fs.writeFileSync(path.join(out,'jijiao-history.png'),Buffer.from(r.data,'base64')));
  console.log('PASS: 冀教档案表单与混合沪教/冀教档案的历史章节独立');
  assert.deepStrictEqual(errors, []);
  assert.deepStrictEqual(external, []);
  assert.deepStrictEqual(failed, []);
  console.log('Artifacts: ' + out);
})().catch(async e => { console.error(e.stack); if (cdp) console.error(await cdp.eval('({url:location.href,body:document.body.innerText.slice(0,1800)})')); process.exitCode = 1; }).finally(() => {
  if (cdp) cdp.ws.close();
  if (chrome) chrome.kill();
});
