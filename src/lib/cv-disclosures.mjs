export function initCvDisclosures(document, browser) {
  const root = document.querySelector('[data-cv]');
  if (!root) return;

  const disclosures = Array.from(root.querySelectorAll('.disclosure'))
    .map((button) => ({ button, panel: document.getElementById(button.getAttribute('aria-controls')) }))
    .filter(({ panel }) => panel && root.contains(panel));

  function setExpanded({ button, panel }, expanded) {
    button.setAttribute('aria-expanded', String(expanded));
    panel.hidden = !expanded;
  }

  for (const disclosure of disclosures) {
    setExpanded(disclosure, false);
    disclosure.button.addEventListener('click', () => {
      setExpanded(disclosure, disclosure.button.getAttribute('aria-expanded') !== 'true');
    });
    disclosure.button.hidden = false;
  }

  function destination(hash) {
    try {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      return target && root.contains(target) ? target : null;
    } catch {
      return null;
    }
  }

  function reveal(target, focusTarget) {
    for (const disclosure of disclosures) {
      if (disclosure.panel.contains(target) || target.contains(disclosure.panel)) {
        setExpanded(disclosure, true);
      }
    }
    browser.requestAnimationFrame(() => {
      target.scrollIntoView({ block: 'start' });
      if (focusTarget) target.querySelector('.disclosure')?.focus({ preventScroll: true });
    });
  }

  for (const link of root.querySelectorAll('a[href^="#"]')) {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
      const hash = link.getAttribute('href');
      const target = destination(hash);
      if (!target) return;
      event.preventDefault();
      if (browser.location.hash !== hash) browser.history.pushState(null, '', hash);
      reveal(target, true);
    });
  }

  function revealHash() {
    const target = destination(browser.location.hash);
    if (target) reveal(target, false);
  }
  browser.addEventListener('hashchange', revealHash);
  revealHash();
}
