'use strict';
/* Header document-tools contract for PKPilot0007 (HD2Markdown Editor).
   The old .io-bar row is gone; its buttons live in .header-actions:
   document tool group -> thin .header-div divider -> app tools (settings / help / theme / portal). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const js = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

const headerStart = html.indexOf('<div class="header-actions">');
const headerEnd = html.indexOf('</header>');
const headerBlock = html.slice(headerStart, headerEnd);

function tagFor(id) {
    const match = html.match(new RegExp(`<(?:button|input)[^>]*id="${id}"[^>]*>`));
    return match ? match[0] : '';
}

function nearestSvgAfter(id) {
    const start = html.indexOf(`id="${id}"`);
    const svgStart = html.indexOf('<svg', start);
    const svgEnd = html.indexOf('</svg>', svgStart);
    return html.slice(svgStart, svgEnd + 6);
}

test('.io-bar row is gone from markup, styles and script', () => {
    assert.doesNotMatch(html, /class="io-bar"/);
    assert.doesNotMatch(html, /io-group/);
    assert.doesNotMatch(css, /\.io-bar\b/);
    assert.doesNotMatch(css, /\.io-group\b/);
    assert.doesNotMatch(js, /\.io-bar\b/);
    /* doc-bar is now the first bar inside the editor, directly below the header */
    const editorStart = html.indexOf('<section class="editor-app"');
    const docBarStart = html.indexOf('<div class="doc-bar">');
    assert.ok(editorStart > 0 && docBarStart > editorStart);
    assert.ok(!html.slice(editorStart, docBarStart).includes('<div class="io-'));
});

test('all document tools moved into .header-actions in the agreed order', () => {
    const ids = ['btnOpenLocal', 'btnOpenLocalFolder', 'btnNewDoc', 'btnLoadDialog', 'btnPublish', 'btnDownloadMd', 'btnExportMenu', 'exportMenu'];
    for (const id of ids) {
        assert.ok(headerBlock.includes(`id="${id}"`), `${id} should live inside .header-actions`);
    }
    const order = ['btnOpenLocal', 'btnOpenLocalFolder', 'btnNewDoc', 'btnLoadDialog', 'btnPublish', 'btnDownloadMd', 'btnExportMenu', 'header-div', 'btnSettings', 'btnHelp', 'btnTheme', 'btnPortalMenu'];
    let last = -1;
    for (const key of order) {
        const marker = key === 'header-div' ? 'class="header-div"' : `id="${key}"`;
        const at = headerBlock.indexOf(marker);
        assert.ok(at > last, `${key} should come after the previous header item`);
        last = at;
    }
    assert.ok(headerBlock.includes('class="header-doc-tools"'));
});

test('IDs, hidden state, menu structure and hidden inputs are preserved', () => {
    assert.match(tagFor('btnOpenLocal'), /aria-label="파일 열기"/);
    assert.match(tagFor('btnOpenLocalFolder'), /aria-label="폴더 열기"/);
    assert.match(tagFor('btnNewDoc'), /\bhidden\b/);
    assert.match(tagFor('btnLoadDialog'), /aria-label="기존 글 불러오기"/);
    assert.match(tagFor('btnPublish'), /icon-btn-accent/);
    assert.match(tagFor('btnExportMenu'), /aria-controls="exportMenu"/);
    assert.match(tagFor('fileInput'), /\bhidden\b/);
    assert.match(tagFor('folderInput'), /\bhidden\b/);
    assert.match(tagFor('folderInput'), /webkitdirectory/);
    assert.ok(headerBlock.includes('id="fileInput"'));
    assert.ok(headerBlock.includes('id="folderInput"'));
    assert.match(html, /<ul class="menu" id="exportMenu" role="menu" aria-labelledby="btnExportMenu" hidden>/);
    for (const item of ['btnExportHtml', 'btnExportMd', 'btnExportZip', 'btnPrint', 'btnCopyMd', 'btnCopyHtml', 'stripMarkdownLinks']) {
        assert.ok(headerBlock.includes(`id="${item}"`), `${item} should stay in #exportMenu`);
    }
});

test('open icons share the same rounded 1.6 stroke vocabulary and have no down-arrow', () => {
    for (const id of ['btnOpenLocal', 'btnOpenLocalFolder']) {
        const svg = nearestSvgAfter(id);
        assert.match(svg, /stroke-width="1\.6"/, `${id} stroke width`);
        assert.match(svg, /stroke-linecap="round"/, `${id} linecap`);
        assert.match(svg, /stroke-linejoin="round"/, `${id} linejoin`);
        assert.doesNotMatch(svg, /M7\.9 11\.5/, `${id} must not carry the old down-arrow glyph`);
    }
});

test('export menu drops down right-aligned and the header row never wraps', () => {
    assert.match(css, /\.split-btn\s*\{[^}]*position:\s*relative/);
    assert.match(css, /\.menu\s*\{[^}]*right:\s*0;\s*left:\s*auto;/);
    assert.match(css, /\.header-actions\s*\{[^}]*display:\s*flex[^}]*flex:\s*none/);
    assert.match(css, /\.header-doc-tools\s*\{[^}]*display:\s*flex[^}]*flex:\s*none/);
    assert.doesNotMatch(css, /\.header-actions\s*\{[^}]*flex-wrap:\s*wrap/);
    assert.doesNotMatch(css, /\.header-doc-tools\s*\{[^}]*flex-wrap:\s*wrap/);
    assert.match(css, /\.header-actions\s+\.icon-btn\s*\{[^}]*width:\s*32px;\s*height:\s*32px/);
    assert.match(css, /\.header-div\s*\{[^}]*width:\s*1px/);
});

test('narrow screens compress the header instead of overflowing', () => {
    const mediaBlock = (query) => {
        const start = css.indexOf(`@media (${query})`);
        assert.ok(start >= 0, `missing @media (${query})`);
        let depth = 0;
        let i = css.indexOf('{', start);
        const open = i;
        for (; i < css.length; i += 1) {
            if (css[i] === '{') depth += 1;
            else if (css[i] === '}') { depth -= 1; if (depth === 0) break; }
        }
        return css.slice(open, i + 1);
    };
    assert.match(mediaBlock('max-width: 600px'), /\.brand-app,\s*\.brand-div\s*\{\s*display:\s*none/);
    assert.match(mediaBlock('max-width: 420px'), /\.header-inner\s*\{[^}]*padding-inline:\s*max\(8px/);
    assert.ok(mediaBlock('max-width: 380px').includes('.header-actions .icon-btn'));
    assert.match(mediaBlock('max-width: 340px'), /\.brand-name\s*\{\s*display:\s*none/);
    assert.match(css, /--header-h:\s*52px/);
});

test('index.html cache-busting queries point at this build', () => {
    assert.match(html, /style\.css\?v=20261222-header-tools/);
    assert.match(html, /app\.js\?v=20261222-header-tools/);
});
