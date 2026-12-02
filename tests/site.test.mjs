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

test('home renders the CV with collapsed disclosures, inline Skills, and preserved destinations', async () => {
  for (const [lang, other] of [['ko', 'en'], ['en', 'ko']]) {
    const html = await page(lang);
    const { document } = parseHTML(html);
    const cv = document.querySelector('[data-cv]');
    assert.ok(cv, 'The home must render the academic CV');
    assert.equal(cv.getAttribute('lang'), lang);
    const controls = [...cv.querySelectorAll('.disclosure')];
    assert.equal(controls.length, 20);
    for (const control of controls) {
      assert.equal(control.hidden, true, 'An unenhanced page must not expose inert controls');
      assert.equal(control.getAttribute('aria-expanded'), 'false');
      assert.equal(document.getElementById(control.getAttribute('aria-controls')).hidden, true);
      assert.ok(document.getElementById(control.getAttribute('aria-labelledby')));
    }
    assert.equal(cv.querySelector('.position').getAttribute('href'), '#plrg');
    assert.equal(cv.querySelectorAll('#skills button').length, 1);
    assert.equal(cv.querySelector('#skills button').getAttribute('aria-controls'), 'skills-body');
    assert.equal(cv.querySelector('#skills-body button'), null);
    assert.equal(cv.querySelectorAll('#skills dt').length, 4);
    assert.equal(cv.querySelectorAll('#skills dd').length, 4);
    if (lang === 'ko') {
      assert.equal(cv.querySelector('#research-title').textContent, '연구 경력');
      assert.match(cv.textContent, /이공계 우수 학부생에게 수여하는 대한민국 정부 장학금/);
      assert.match(cv.textContent, /KAIST에서 선발한 우수 학생에게 수여하는 장학금/);
      assert.match(cv.textContent, /Rocq에서 동치성을 증명/);
    } else {
      assert.equal(cv.querySelector('#research-title').textContent, 'Research Experience');
      assert.match(cv.textContent, /Korean government scholarship for outstanding undergraduates/);
      assert.match(cv.textContent, /KAIST fellowship awarded to selected top students/);
      assert.match(cv.textContent, /prove equivalence in Rocq/);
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

