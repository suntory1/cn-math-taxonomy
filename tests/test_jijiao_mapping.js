#!/usr/bin/env node
/* 冀教目录来源、版本边界和目标池的回归检查；不访问外网。 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const E = require('../diagnose/engine.js');
const Ed = require('../assets/edition.js');
const read = file => JSON.parse(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'));
const topics = read('data/topics.json');
const before = JSON.stringify(topics);
const graph = E.buildGraph(topics, []);
const mapping = read('data/mappings/jijiao-math.json');
const sources = read('docs/jijiao-primary-math-sources.json');
const P = Ed.buildPlacement(mapping);

(async () => {
  assert.equal(mapping.version, 'jijiao');
  assert.equal(mapping.stage, 'primary');
  assert.equal(mapping.status, 'draft', '未经逐课审核必须保持草稿');
  const books = new Map(sources.books.map(b => [b.grade + '-' + b.term, b]));
  assert.equal(books.size, 12);
  assert.equal(sources.books.filter(b => b.revised_2022).length, 9);
  assert.deepEqual(sources.books.filter(b => !b.revised_2022).map(b => b.key), ['g4t2', 'g5t2', 'g6t2']);
  for (let g = 1; g <= 6; g++) for (let t = 1; t <= 2; t++) {
    const b = books.get(g + '-' + t);
    assert.ok(b && b.toc_pages.length, '每册都须有目录原图依据');
    assert.equal(new URL(b.page_url).hostname, 'basic.smartedu.cn');
    assert.equal(new URL(b.page_url).searchParams.get('contentId'), b.id);
    for (const page of b.toc_pages) {
      assert.match(page.sha256, /^[a-f0-9]{64}$/);
      assert.match(page.url, /ykt\.cbern\.com\.cn\//);
    }
    const ids = Ed.gradeTargets(graph, P, '一二三四五六'[g - 1] + (t === 1 ? '上' : '下')).ids;
    assert.ok(ids.length, '十二册均有可用目标');
    assert.ok(ids.every(id => mapping.entries[id].grade === g && mapping.entries[id].term === t));
  }
  for (const [id, entry] of Object.entries(mapping.entries)) {
    const topic = graph.byId[id];
    assert.ok(topic && !topic.external && topic.id.startsWith('cnm_p'), id + ' 必须是正式小学数学点');
    const b = books.get(entry.grade + '-' + entry.term);
    const item = b.matched_directory_items.find(i => i.unit === entry.unit && (!entry.chapter || i.chapter === entry.chapter));
    assert.ok(item, id + ' 的册章须来自对应册目录');
    assert.ok(entry.note.includes('印页 ' + item.page + ' 起'), id + ' 须保留目录印页');
    assert.match(entry.note, /目录级概念关联.*未逐课审核/);
    if (!b.revised_2022) assert.match(entry.note, /^旧版（教育部审定2013），新版未核/);
  }
  const primary = topics.filter(t => !t.external && t.id.startsWith('cnm_p'));
  assert.equal(primary.length, 297);
  assert.equal(P.count, 230);
  const uncovered = primary.filter(t => !Ed.isCovered(P, t.id));
  assert.equal(uncovered.length, 67);
  const allMapped = Array.from({length: 6}, (_, i) => Ed.gradeTargets(graph, P, '一二三四五六'[i] + '年级').ids).flat();
  assert.equal(new Set(allMapped).size, P.count);
  assert.ok(uncovered.every(t => !allMapped.includes(t.id)));
  assert.equal(Ed.placementOf(P, 'cnm_p078').volume, '四上', '周长不照搬人教三上');
  assert.match(Ed.placementOf(P, 'cnm_p199').unit, /百分数/);
  assert.equal(Ed.placementOf(P, 'cnm_p199').volume, '六上');
  assert.ok(Ed.gradeTargets(graph, P, '六年级').ids.length > 0);
  const H = Ed.buildPlacement(read('data/mappings/hujiao-math.json'));
  assert.equal(Ed.gradeTargets(graph, H, '六年级').ids.length, 0);
  assert.match(Ed.gradeTargets(graph, H, '六年级').reason, /预备年级/);
  assert.match(Ed.beyondPrimaryNote(P), /冀教版/);
  assert.ok(!Ed.beyondPrimaryNote(P).includes('沪教'));
  const urls = [];
  const loaded = await Ed.load({version:'jijiao', subject:'math', stage:'primary', base:'../', fetch: async url => {
    urls.push(url); return {ok:true, json:async () => mapping};
  }});
  assert.deepEqual(urls, ['../data/mappings/jijiao-math.json']);
  assert.equal(loaded.version, 'jijiao');
  assert.equal(JSON.stringify(topics), before, '映射投影不能写回人教知识点');
  console.log('PASS: 冀教12册来源、旧版标识、230条目录依据、67个未覆盖点、六年级边界及独立加载');
})().catch(e => { console.error(e); process.exitCode = 1; });
