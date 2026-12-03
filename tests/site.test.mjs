import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = (path) => readFile(join(root, 'dist', path, 'index.html'), 'utf8');

function buildSite() {
  const astroCli = join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');
  const result = spawnSync(process.execPath, [astroCli, 'build'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
}

test('localized paths retain the configured deployment base', async () => {
  const { localizedPath } = await import('../src/lib/site.mjs');
  assert.equal(localizedPath('en', 'research', '/portfolio/'), '/portfolio/en/research/');
  assert.equal(localizedPath('ko', '', '/portfolio/'), '/portfolio/ko/');
});

test('static build produces the CV home and research redirect in both languages', async () => {
  buildSite();
  for (const lang of ['ko', 'en']) {
    for (const section of ['', 'research']) {
      const html = await page(join(lang, section));
      assert.match(html, new RegExp(`<html[^>]+lang="${lang}"`));
    }
  }
  assert.match(await page(''), /en\//);
});

test('home renders the whole CV without disclosures, with text links and preserved destinations', async () => {
  for (const [lang, other] of [['ko', 'en'], ['en', 'ko']]) {
    const html = await page(lang);
    const { document } = parseHTML(html);
    const cv = document.querySelector('[data-cv]');
    assert.ok(cv, 'The home must render the academic CV');
    assert.equal(cv.getAttribute('lang'), lang);
    assert.equal(cv.querySelectorAll('button, .disclosure, .disclosure-panel, [hidden]').length, 0, 'Every entry is shown without controls');
    assert.equal(cv.querySelectorAll('.button').length, 0, 'Links are text, not buttons');
    assert.deepEqual([...cv.querySelectorAll('.contact a')].map((link) => link.textContent), [lang === 'ko' ? '이메일' : 'Email', 'GitHub', 'CV']);
    assert.equal(cv.querySelectorAll('.materials a').length, 5);
    for (const id of ['research', 'publications', 'education', 'honors', 'service', 'skills']) {
      assert.ok(cv.querySelector(`#${id} > h2#${id}-title`), `${id} keeps its heading`);
    }
    assert.equal(cv.querySelectorAll('#research .project').length, 4);
    assert.equal(cv.querySelector('.position').getAttribute('href'), '#plrg');
    assert.ok(cv.querySelector('#plrg'));
    assert.equal(cv.querySelectorAll('#skills dt').length, 4);
    assert.equal(cv.querySelectorAll('#skills dd').length, 4);
    if (lang === 'ko') {
      assert.equal(cv.querySelector('#research-title').textContent, '연구 경력');
      assert.match(cv.textContent, /대한민국 정부가 이공계 우수 학부생에게 주는 장학금/);
      assert.match(cv.textContent, /KAIST가 우수 학생을 선발해 주는 장학금/);
      assert.match(cv.textContent, /동치임을 Rocq로 증명/);
    } else {
      assert.equal(cv.querySelector('#research-title').textContent, 'Research Experience');
      assert.match(cv.textContent, /Given by the Korean government to outstanding undergraduates/);
      assert.match(cv.textContent, /Given by KAIST to selected top students/);
      assert.match(cv.textContent, /prove each rewrite equivalent in Rocq/);
    }
    assert.equal(cv.querySelector('#plrg-title a').getAttribute('href'), 'https://plrg.kaist.ac.kr/');
    assert.equal(cv.querySelector('#ccnl-title a').getAttribute('href'), 'https://yulkanglab.org/');
    assert.match(html, new RegExp(`href="/${other}/"`));
    for (const section of ['cinema', 'writing']) {
      assert.doesNotMatch(html, new RegExp(`href="/${lang}/${section}/"`));
    }
    assert.match(html, /Jihong_Min_CV_2026_\.pdf/);
    for (const font of ['LinLibertine_R.otf', 'LinBiolinum_R.otf']) {
      assert.match(html, new RegExp(font.replace('.', '\\.')));
      assert.equal((await readFile(join(root, 'dist/fonts/libertine', font))).subarray(0, 4).toString(), 'OTTO');
    }
  }
});

test('legacy research addresses lead to the CV research section', async () => {
  for (const lang of ['ko', 'en']) {
    const html = await page(`${lang}/research`);
    assert.match(html, new RegExp(`url=/${lang}/#research`));
    assert.match(html, new RegExp(`href="/${lang}/#research"`));
  }
});

