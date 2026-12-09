#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const siteURL = new URL(process.env.SITE_URL || 'http://localhost:8080');
if (!['http:', 'https:'].includes(siteURL.protocol) || siteURL.pathname !== '/' || siteURL.search || siteURL.hash) {
  throw new Error('SITE_URL 必须是部署站点的根地址，例如 https://math.example.com');
}

// 先检查所有题目配图，避免部署成功后才遇到无图题目。
const questions = JSON.parse(fs.readFileSync(path.join(root, 'data/questions.json'), 'utf8'));
for (const q of questions) {
  for (const obj of [q, ...(q.choices || [])]) {
    if (typeof obj?.figure === 'string' && obj.figure.startsWith('/assets/')) {
      if (!/^\/assets\/fig\/[A-Za-z0-9_-]+\.webp$/.test(obj.figure) || !fs.existsSync(path.join(root, obj.figure))) {
        throw new Error(`${q.id} 缺少配图 ${obj.figure}；请先运行 python3 scripts/sync-figures.py`);
      }
    }
  }
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const name of ['index.html', 'sw.js', 'manifest.webmanifest', '.nojekyll', 'assets', 'explore', 'diagnose', 'children', 'goods', 'wrongbook', 'finals', 'english', 'LICENSE']) {
  fs.cpSync(path.join(root, name), path.join(out, name), { recursive: true });
}
fs.mkdirSync(path.join(out, 'data'));
for (const name of ['topics.json', 'dependencies.json', 'cn-curriculum-standards.json', 'id-aliases.json', 'questions.json', 'questions', 'english', 'mappings']) {
  fs.cpSync(path.join(root, 'data', name), path.join(out, 'data', name), { recursive: true });
}
fs.rmSync(path.join(out, 'diagnose/README.md'));
// 页面分享元数据使用当前站点；署名和来源链接保留。
for (const name of ['index.html', 'explore/index.html', 'diagnose/index.html']) {
  const file = path.join(out, name);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/https:\/\/math\.pansgo\.com/g, siteURL.origin));
}
execFileSync(process.execPath, [path.join(root, 'scripts/gen-kp-pages.mjs'), '--out', out], { stdio: 'inherit' });
// 每次构建用产物内容标识缓存，数据更新后新旧缓存不会混用。
const { createHash } = await import('node:crypto');
const hash = createHash('sha256');
function fingerprint(dir) {
  for (const name of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) fingerprint(file);
    else { hash.update(path.relative(out, file)); hash.update(fs.readFileSync(file)); }
  }
}
fingerprint(out);
const sw = path.join(out, 'sw.js');
fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace('v44-selfhost', 'selfhost-' + hash.digest('hex').slice(0, 16)));
console.log(`静态网站已生成：${out}`);
