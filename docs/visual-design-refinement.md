# Visual design refinement — December 2026

Implements the portfolio visual audit using the existing navy, burnt orange and warm-white identity.

## Changes

- Replaced the Experience poster with a short introduction and personal field photograph. The employment timeline now has clearer role, date and placement-duration hierarchy. Training certificates remain available in a secondary disclosure.
- Shared navy and orange colour tokens, a restrained heading scale, 12px card corners, 6px controls and 12px minimum secondary text across the site. Project cards share one component; pills are reserved for filters and project status.
- Three selected cases follow the homepage introduction. Compact discipline links come after the work. The project index starts with selected cases and keeps the full method explanation in a disclosure below the collection.
- The reliability landing page brings its case studies ahead of the longer supporting material. Its mobile header uses one full-width primary action and a row for CV/contact.
- Shortened the homepage introduction and controlled headline line breaks. Original academic photographs, demonstrations, report extracts and photo attributions remain available.
- Rounded the homepage preview's SVG coordinates to three decimal places to prevent insignificant server/browser floating-point differences from producing a hydration warning. Reliability calculations and data are unchanged.

## New illustrations

All six SVGs were authored as code for this portfolio. They are explanatory graphics, not employer records or independently verified results. Each includes an accessible description and visible source boundary.

| Asset | Purpose and boundary |
| --- | --- |
| `sap-life-data.svg` | Candidate-described SAP → F/S → item life data → Weibull MLE → decision workflow; no production rules, source notifications or fitted employer output. |
| `cbm-action-tracker.svg` | Illustrative tracker with fictional assets, findings and statuses. |
| `maintenance-coding-map.svg` | Invented example terms and mapping; not the employer taxonomy. |
| `life-cost-comparison.svg` | Conceptual survival and cost-rate curves; no numerical optimum or employer inputs. |
| `oem-evidence-review.svg` | Explanatory qualification workflow; no internal support criteria or approval claim. |
| `field-to-cad.svg` | Conceptual interface worksheet; no employer geometry or fabrication dimensions. |

The D11 and refinery photographs retain their existing source/licence credits and equipment-context labels. The downloadable CV is unchanged: SHA-256 `4c517d13695ce275db334f66d45ba8673e517875dca6d79b215a0e66c703ab9e`.

## Validation

- Production build and TypeScript generation: 42 pages.
- ESLint and all eight existing reliability tests pass, including the independent Python reproduction.
- Desktop and mobile review covers the homepage, experience, project index, reliability landing and case-study illustrations.
- All 37 checked page routes and 16 visual/CV assets return successfully; the CV hash is unchanged. All six new SVGs parse as valid XML, and all eight professional cases have distinct hero visuals.
- The homepage, experience, project index, reliability landing and SAP case have no horizontal overflow at 320, 768 and 1280px. The 390px homepage actions render as a 44px-high full-width primary button followed by matching CV/contact buttons.
- Mobile navigation opens and closes with Escape; featured-project filtering, training and method disclosures, and the interactive preview slider work. The preview changes from 5,250 to 5,500h and updates its readout.
