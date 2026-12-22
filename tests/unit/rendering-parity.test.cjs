'use strict';
/* Static rendering-parity contract for PKPilot0007 (HD2Markdown Editor).
   Same four rendering rules PKPilot0008 settled on:
   1. checklist items stay block flow (li.task-item + 23px gutter, checkbox absolute; never flex)
   2. the PC width caps are released (.doc-inner / .markdown-body / .doc-summary / .help-lede)
   3. Korean text wraps with keep-all + break-word (.markdown-body / .doc-title / .doc-summary)
   4. inline code stays plain inline flow; only fenced blocks and .table-wrap scroll sideways
   plus the standalone HTML export template mirrors all of it with no 760px cap. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const styleCss = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const markdownit = require('../../js/vendor/markdown-it.min.js');

test('checklist items stay in block flow: li.task-item gutter + absolute checkbox, never flex', () => {
    assert.doesNotMatch(styleCss, /\.task-list\s+li\s*\{[^}]*display:\s*flex/);
    assert.doesNotMatch(styleCss, /\.task-list\s+input\[type="checkbox"\]\s*\{[^}]*margin:\s*7px/);
    assert.match(styleCss, /\.markdown-body\s+\.task-list\s+li\.task-item\s*\{[^}]*position:\s*relative[^}]*padding-left:\s*23px/);
    assert.match(styleCss, /\.markdown-body\s+\.task-list\s+li\.task-item\s*>\s*input\[type="checkbox"\][^{]*\{[^}]*position:\s*absolute[^}]*left:\s*0[^}]*top:\s*0\.48em[^}]*margin:\s*0/);
    /* loose lists wrap the checkbox in <p> */
    assert.match(styleCss, /\.markdown-body\s+\.task-list\s+li\.task-item\s*>\s*p\s*>\s*input\[type="checkbox"\]/);
    /* plain list items (outside .task-list) keep their normal marker flow */
    assert.doesNotMatch(styleCss, /\.markdown-body\s+li\s*\{[^}]*display:\s*flex/);
});

test('PC width caps are released everywhere while side padding and the 264px TOC stay', () => {
    assert.doesNotMatch(styleCss, /--measure:\s*960px/);
    assert.doesNotMatch(styleCss, /max-width:\s*64ch/);
    assert.match(styleCss, /\.doc-inner\s*\{[^}]*max-width:\s*none/);
    assert.match(styleCss, /\.markdown-body\s*\{[^}]*max-width:\s*none/);
    assert.match(styleCss, /\.doc-summary\s*\{[^}]*max-width:\s*none/);
    assert.match(styleCss, /\.help-lede\s*\{[^}]*max-width:\s*none/);
    assert.match(styleCss, /--toc-w:\s*264px/);
    assert.match(styleCss, /\.doc-inner\s*\{[^}]*padding:[^;]*clamp\(18px, 3vw, 44px\)/);
});

test('Korean wrapping is unified: keep-all + break-word on body, title and summary', () => {
    assert.match(styleCss, /\.markdown-body\s*\{[^}]*word-break:\s*keep-all[^}]*overflow-wrap:\s*break-word/);
    assert.match(styleCss, /\.doc-title\s*\{[^}]*word-break:\s*keep-all[^}]*overflow-wrap:\s*break-word/);
    assert.match(styleCss, /\.doc-summary\s*\{[^}]*word-break:\s*keep-all[^}]*overflow-wrap:\s*break-word/);
});

test('inline code is plain inline flow; only pre and .table-wrap scroll sideways', () => {
    assert.doesNotMatch(styleCss, /\.markdown-body\s+code\s*\{[^}]*white-space:\s*nowrap/);
    assert.doesNotMatch(styleCss, /\.markdown-body\s+code\s*\{[^}]*overflow-x:\s*auto/);
    assert.doesNotMatch(styleCss, /:not\(pre\)\s*>\s*code/);
    assert.doesNotMatch(styleCss, /\.markdown-body\s+code\s*\{[^}]*display:\s*inline-block/);
    assert.match(styleCss, /\.markdown-body\s+\.code-block\s*\{[^}]*overflow-x:\s*auto/);
    assert.match(styleCss, /\.markdown-body\s+\.table-wrap\s*\{[^}]*overflow-x:\s*auto/);
    /* tables keep their content width on narrow screens and fill wide screens */
    assert.match(styleCss, /\.markdown-body\s+table\s*\{[^}]*width:\s*max-content[^}]*min-width:\s*100%/);
});

test('standalone HTML export mirrors full width, keep-all wrapping and the task list gutter', () => {
    assert.doesNotMatch(appJs, /max-width:\s*760px/);
    assert.match(appJs, /main\{max-width:none;width:100%;margin:0\}/);
    assert.match(appJs, /footer\{[^}]*margin:56px 0 0;max-width:none;width:100%/);
    assert.match(appJs, /body\{[^}]*word-break:keep-all;overflow-wrap:break-word/);
    assert.match(appJs, /h1,h2,h3,h4\{[^}]*word-break:keep-all;overflow-wrap:break-word/);
    assert.match(appJs, /\.task-list li\.task-item\{position:relative;padding-left:23px\}/);
    assert.match(appJs, /\.task-list li\.task-item>input\[type=checkbox\],\.task-list li\.task-item>p>input\[type=checkbox\]\{position:absolute;left:0;top:\.48em/);
    assert.doesNotMatch(appJs, /:not\(pre\)>code/);
    assert.doesNotMatch(appJs, /code\{font-family:[^}]*white-space:nowrap/);
    assert.match(appJs, /pre code\{[^}]*white-space:pre\}/);
    assert.match(appJs, /table\{width:max-content;min-width:100%/);
});

test('index.html cache-busting queries point at this build', () => {
    assert.match(indexHtml, /style\.css\?v=20261222-fullwidth-tasklist-fix/);
    assert.match(indexHtml, /app\.js\?v=20261222-fullwidth-tasklist-fix/);
});

test('markdown-it still renders GFM tables and strikethrough used by the parity rules', () => {
    const md = markdownit({ html: true, linkify: true });
    const html = md.render('| a | b |\n| --- | --- |\n| `x` | y |\n\n~~old~~');
    assert.match(html, /<table>/);
    assert.match(html, /<code>x<\/code>/);
    assert.match(html, /<s>old<\/s>/);
});
