import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = (path) => readFile(join(root, 'dist', path, 'index.html'), 'utf8');
const moviesPath = join(root, 'src/data/movies.json');
const postsPath = join(root, 'src/data/instagram.json');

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
  assert.equal(localizedPath('en', 'cinema', '/portfolio/'), '/portfolio/en/cinema/');
  assert.equal(localizedPath('ko', '', '/portfolio/'), '/portfolio/ko/');
});

test('static build produces the home and all three pages in both languages', async () => {
  buildSite();
  for (const lang of ['ko', 'en']) {
    for (const section of ['', 'research', 'cinema', 'writing']) {
      const html = await page(join(lang, section));
      assert.match(html, new RegExp(`<html[^>]+lang="${lang}"`));
    }
  }
  assert.match(await page(''), /ko\//);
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
      assert.match(html, new RegExp(`href="/${lang}/${section}/"`));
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

test('cinema reflects the current movie snapshot', async () => {
  const html = await page('ko/cinema');
  const movies = JSON.parse(await readFile(moviesPath, 'utf8'));
  assert.match(html, /영화 감상 기록/);
  if (movies.length) assert.ok(html.includes(movies[0].url));
  assert.equal((html.match(/class="movie-review"/g) || []).length, movies.filter((movie) => movie.review && !movie.spoiler).length);
  assert.equal((html.match(/class="spoiler-review"/g) || []).length, movies.filter((movie) => movie.review && movie.spoiler).length);
});

test('cinema pairs the two Eunmak films with their official video links', async () => {
  for (const lang of ['ko', 'en']) {
    const html = await page(`${lang}/cinema`);
    const cards = html.match(/<article class="created-film">[\s\S]*?<\/article>/g) || [];
    assert.equal(cards.length, 2);
    assert.match(cards[0], /메트로놈/);
    assert.match(cards[0], /https:\/\/www\.youtube\.com\/watch\?v=wpWjzY6xfGA/);
    assert.match(cards[1], /나무/);
    assert.match(cards[1], /https:\/\/www\.youtube\.com\/watch\?v=CAeSAm9Yvjo/);
    assert.match(html, /은막/);
  }
});

test('writing page reflects the current Instagram snapshot', async () => {
  const html = await page('ko/writing');
  const posts = JSON.parse(await readFile(postsPath, 'utf8'));
  assert.match(html, /https:\/\/www\.instagram\.com\/themenostalgia\//);
  if (posts.length) {
    assert.ok(html.includes(posts[0].permalink));
    assert.equal((html.match(/class="post-card"/g) || []).length, Math.min(12, posts.length));
  } else {
    assert.equal((html.match(/class="post-card"/g) || []).length, 0);
  }
});

test('empty and populated content snapshots render without changing the checked-in data', async () => {
  const originalMovies = await readFile(moviesPath, 'utf8');
  const originalPosts = await readFile(postsPath, 'utf8');
  try {
    await writeFile(moviesPath, '[]\n');
    await writeFile(postsPath, '[]\n');
    buildSite();
    assert.match(await page('ko/writing'), /Instagram/);
    assert.match(await page('ko/cinema'), /영화/);

    await writeFile(moviesPath, JSON.stringify([{ id: 'fixture', url: 'https://pedia.watcha.com/ko-KR/contents/fixture', title: 'Fixture film', year: 2026, rating: 4, review: 'A <turn> & more', spoiler: true, watchedAt: null }]));
    await writeFile(postsPath, JSON.stringify([{ id: 'fixture', caption: 'Fixture post', mediaType: 'IMAGE', timestamp: '2026-10-21T00:00:00+0000', permalink: 'https://www.instagram.com/p/fixture/', previewUrl: null }]));
    buildSite();
    const cinema = await page('ko/cinema');
    assert.match(cinema, /<details class="spoiler-review">/);
    assert.match(cinema, /A &lt;turn&gt; &amp; more/);
    const writing = await page('ko/writing');
    assert.match(writing, /https:\/\/www\.instagram\.com\/p\/fixture\//);
    assert.match(writing, /Fixture post/);
  } finally {
    await writeFile(moviesPath, originalMovies);
    await writeFile(postsPath, originalPosts);
    buildSite();
  }
});
