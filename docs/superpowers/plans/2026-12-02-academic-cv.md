# Academic CV Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Publish the approved academic CV design with collapsed defaults and inline Skills.

**Architecture:** A dedicated Astro layout and CV component keep the approved document separate from legacy cinema/writing styling. A small browser module manages disclosures and in-page navigation. Keep static rendering and the current GitHub Pages workflow.

**Tech Stack:** Astro 6, vanilla JavaScript/CSS, Node 22.19+, Node's test runner, LinkeDOM for interaction tests.

**Spec:** `docs/superpowers/specs/2026-12-02-academic-cv-design.md`

## Global Constraints

- Preserve the latest CV content and links; use the exact CV font families.
- All disclosure panels start collapsed; Skills folds only as a whole section, with inline values and no category controls.
- Current position navigates within the page and reveals the PLRG content.
- Retain cinema/writing data and supporting components, but remove their routes and navigation and suspend scheduled Instagram synchronization at the user's request.
- Use the existing repository and publish to the already-authorized `origin/main`.

## Review Focus

- A link to hidden nested content opens ancestors and the intended destination without opening unrelated research.
- Repeating Current position with the same fragment still opens a previously closed destination.
- Malformed/unknown fragments and modified clicks preserve normal navigation behavior.
- All panels are readable without JavaScript and in print; Skills has only a section toggle.
- Production asset paths and legacy localized routes work with Astro's configured base.

### Task 1: Implement and verify the academic CV

**Files:**
- Create `src/layouts/AcademicLayout.astro`, `src/components/AcademicCV.astro`, `src/styles/cv.css`, `src/lib/cv-disclosures.mjs`.
- Modify `src/pages/[lang]/index.astro`, `src/pages/[lang]/research.astro`, `README.md`, `package.json`, `package-lock.json`.
- Update `public/Jihong_Min_CV_2026_.pdf`; add fonts and licenses in `public/fonts/libertine/`.
- Update `tests/site.test.mjs`; create `tests/cv-disclosures.test.mjs` using a minimal real DOM fixture.

**Interfaces:**
- `AcademicCV` takes `lang` (`ko` or `en`) and renders the CV in the selected language; the footer shows only the CV update date.
- `initCvDisclosures(document, window)` initializes `.disclosure` buttons and same-page anchors within `[data-cv]`.
- Each button names its panel with `aria-controls`; `aria-expanded` and `hidden` stay synchronized.

- [x] Write behavior tests for collapsed defaults, independent toggles, Current position, repeat/hash navigation, unknown fragments and modified clicks. Replace the obsolete business-card build assertion with the CV rendering contract.
- [x] Run the focused tests and observe expected failure before implementation.
- [x] Move the approved markup into the component, apply inline Skills, and make every disclosure initially closed. Add the interaction module and shared stylesheet, fonts, and PDF.
- [x] Integrate localized homes, research redirects, footer links and maintenance documentation.
- [x] Run the complete test suite with the workspace Node 22 executable. Expected: all tests pass and the static build succeeds.
- [x] Check built content, asset hashes, default states, and deployment-base behavior. Attempt preview-only visual verification if the browser service is available; record any limitation.
- [x] Obtain one independent final code review, address material findings, and commit the verified change.

### Task 2: Push and confirm publication

**Files:** No additional product changes expected.

- [ ] Check the remote branch, integrate any upstream changes without overwriting user work, and push the committed change to `origin/main`.
- [ ] Confirm remote HEAD matches the pushed commit; check the GitHub Pages deployment and live page when accessible.
- [ ] Report the site URL, commit and verification result, including any concrete remaining limitation.
