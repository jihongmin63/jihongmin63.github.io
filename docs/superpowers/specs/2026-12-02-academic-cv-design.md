# Academic CV website

The user approved the final academic CV preview on December 2, 2026 and requested implementation, commit, and push to the existing GitHub Pages repository. This document records that approved design and the final corrections.

## Intent and content

Present Ji-hong Min's academic CV faithfully, without added promotional copy or tags. Use the December 2 PDF supplied by the user. Preserve its descriptions, scholarship details, research materials, dates, and links. Cinema and Writing are temporarily unpublished at the user's request; retain their source data for future use.

## Approved presentation

- White document with an outer border, Linux Libertine body and Linux Biolinum headings/dates from the CV.
- Introduction followed by a Current position link. Clicking anywhere on that link goes to PLRG within this page, opening its ancestors and research content.
- Dates beside titles in a separate column; title-to-role spacing must not grow with multi-line dates.
- Consistent section rules, indentation and heading weights. No vertical content rules or rule above Materials.
- Research institution names link to their existing websites; materials remain buttons. Advisor/Supervisor labels use the person's name without `Prof.`.
- A right-aligned plus/minus control on each section, CV entry and research project. All start collapsed on an ordinary visit. Explicit fragment navigation opens its target and necessary content.
- Skills has one control for the whole section and starts collapsed. Individual categories have no controls. Only labels are bold; each value follows its label inline with a gap, wrapping naturally only when necessary.
- All content remains available without JavaScript and when printed. Respect reduced motion and keyboard navigation.

## Approaches considered

The iterative previews compared a CV-first layout with a research explorer, then section-level, project-level and selective lab-level disclosure. The user chose the CV-first document and subsequently requested disclosure at all levels, with Skills as the exception. The final preview is `.superpowers/brainstorm/1837-1796197555/content/academic-refined-v5.html`, supplemented by the collapsed-default and inline-Skills requests above.

## Integration decisions

Reuse Astro and the existing `/ko/` and `/en/` entry points; redirect the root to English at `/en/` by default. Render the CV in Korean at `/ko/` and retain the approved English text at `/en/`, with matching language metadata. Keep personal names and official publication titles in their original form. Remove Cinema/Writing routes and footer links, and suspend scheduled Instagram synchronization. Use one fixed globe control at the top right of every page to switch languages while retaining the current page and fragment. Redirect legacy research routes to the corresponding home research fragment rather than keeping outdated research text. Update the PDF at its existing public URL. Do not introduce Sites hosting or change deployment credentials or the main deployment workflow.

## Validation

Cover collapsed initial state, independent nested controls, fragment navigation including repeated navigation, malformed/missing fragments, Skills folding only as a whole section, content preservation and public assets. Run the complete test suite and static build, review the final diff, push to `origin/main`, and check the resulting deployment when accessible.
