import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { initCvDisclosures } from '../src/lib/cv-disclosures.mjs';

function fixture(hash = '') {
  const { document, window } = parseHTML(`<!doctype html><html><body><main data-cv>
    <a class="position" href="#plrg">Current position: PLRG</a>
    <a id="external" href="https://plrg.kaist.ac.kr/">PLRG website</a>
    <section id="research">
      <button class="disclosure" aria-controls="research-body" aria-expanded="true">Research</button>
      <div id="research-body">
        <article id="plrg">
          <button class="disclosure" aria-controls="plrg-body" aria-expanded="true">PLRG</button>
          <div id="plrg-body">
            <p>Undergraduate Researcher</p>
            <article id="predicate"><button class="disclosure" aria-controls="predicate-body" aria-expanded="true">Predicate</button><div id="predicate-body">Rocq and QuickChick</div></article>
            <article id="survey"><button class="disclosure" aria-controls="survey-body" aria-expanded="true">Survey</button><div id="survey-body">Formal language specifications</div></article>
          </div>
        </article>
        <article id="ccnl"><button class="disclosure" aria-controls="ccnl-body" aria-expanded="true">CCNL</button><div id="ccnl-body">Loss-averse exploration</div></article>
      </div>
    </section>
    <section id="skills"><button class="disclosure" aria-controls="skills-body" aria-expanded="true">Skills</button><div id="skills-body"><dl><div><dt>Programming</dt><dd>Python, OCaml, C</dd></div></dl></div></section>
  </main></body></html>`);
  const observations = { scroll: null, focus: null, history: [] };
  const listeners = new Map();
  const browser = {
    location: { hash },
    history: { pushState(_state, _title, next) { browser.location.hash = next; observations.history.push(next); } },
    addEventListener(name, callback) { listeners.set(name, callback); },
    requestAnimationFrame(callback) { callback(); },
  };
  for (const element of document.querySelectorAll('[id]')) {
    element.scrollIntoView = () => { observations.scroll = element.id; };
  }
  for (const element of document.querySelectorAll('button')) {
    element.hidden = true;
    element.focus = () => { observations.focus = element.getAttribute('aria-controls'); };
  }
  const click = (element, properties = {}) => {
    const event = new window.Event('click', { bubbles: true, cancelable: true });
    Object.assign(event, { button: 0, ...properties });
    element.dispatchEvent(event);
    return event;
  };
  const panel = (id) => document.getElementById(`${id}-body`);
  const toggle = (id) => document.querySelector(`[aria-controls="${id}-body"]`);
  initCvDisclosures(document, browser);
  return { document, browser, observations, listeners, click, panel, toggle };
}

test('an ordinary visit closes every disclosure, with Skills controlled as one group', () => {
  const { document, panel, toggle, click } = fixture();
  for (const id of ['research', 'plrg', 'predicate', 'survey', 'ccnl', 'skills']) {
    assert.equal(panel(id).hidden, true);
    assert.equal(toggle(id).getAttribute('aria-expanded'), 'false');
    assert.equal(toggle(id).hidden, false, 'Working controls become visible after initialization');
  }
  click(toggle('skills'));
  assert.equal(panel('skills').hidden, false);
  assert.equal(panel('skills').querySelector('button'), null);
  assert.match(document.querySelector('#skills').textContent, /Python, OCaml, C/);
});

test('each control toggles its own panel and retains nested selection when the parent closes', () => {
  const { click, panel, toggle } = fixture();
  click(toggle('research'));
  click(toggle('plrg'));
  click(toggle('predicate'));
  assert.equal(panel('predicate').hidden, false);
  assert.equal(toggle('predicate').getAttribute('aria-expanded'), 'true');
  assert.equal(panel('survey').hidden, true);
  click(toggle('plrg'));
  assert.equal(panel('plrg').hidden, true);
  assert.equal(panel('predicate').hidden, false);
  click(toggle('plrg'));
  assert.equal(panel('plrg').hidden, false);
});

test('Current position reveals the target and its ancestors, including a repeat click at the same hash', () => {
  const { document, browser, click, panel, toggle, observations } = fixture();
  const link = document.querySelector('.position');
  assert.equal(click(link).defaultPrevented, true);
  for (const id of ['research', 'plrg', 'predicate', 'survey']) assert.equal(panel(id).hidden, false);
  assert.equal(panel('ccnl').hidden, true);
  assert.equal(browser.location.hash, '#plrg');
  assert.equal(observations.scroll, 'plrg');
  assert.equal(observations.focus, 'plrg-body');
  click(toggle('research'));
  click(toggle('plrg'));
  click(link);
  assert.equal(panel('research').hidden, false);
  assert.equal(panel('plrg').hidden, false);
  assert.deepEqual(observations.history, ['#plrg']);
});

test('a direct project fragment opens only its path and hash changes reveal a new destination', () => {
  const { browser, panel, observations, listeners } = fixture('#predicate');
  for (const id of ['research', 'plrg', 'predicate']) assert.equal(panel(id).hidden, false);
  assert.equal(panel('survey').hidden, true);
  assert.equal(panel('ccnl').hidden, true);
  assert.equal(observations.scroll, 'predicate');
  browser.location.hash = '#ccnl';
  listeners.get('hashchange')();
  assert.equal(panel('ccnl').hidden, false);
  assert.equal(observations.scroll, 'ccnl');
});

test('unknown or malformed fragments are harmless and modified links keep browser behavior', () => {
  for (const hash of ['#missing', '#%E0%A4%A']) {
    const { panel, observations } = fixture(hash);
    assert.equal(panel('research').hidden, true);
    assert.equal(observations.scroll, null);
  }
  const { document, browser, click, panel } = fixture();
  assert.equal(click(document.querySelector('.position'), { ctrlKey: true }).defaultPrevented, false);
  assert.equal(click(document.querySelector('.position'), { button: 1 }).defaultPrevented, false);
  assert.equal(click(document.querySelector('#external')).defaultPrevented, false);
  assert.equal(browser.location.hash, '');
  assert.equal(panel('research').hidden, true);
});
