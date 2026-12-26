# Rotating Equipment Lab

Open `/lab/machinery` in the portfolio. The directory brings together 110 educational calculators in 16 groups. The four starting cases address questions raised in the feedback on [Rotating Insights](https://pixel-to-calculator-playbook.lovable.app/) by Sadiq Ibrahim Almogargesh. The public interface informed how the tools are organised. Equations, code, worked examples and illustrations have been implemented independently. The catalogue differs from the reference.

## Four checks to try

| Route fragment | Starting case | Change to test |
| --- | --- | --- |
| #clearance | 0.20 to 0.32 mm over 4,000 h gives 30 µm per 1,000 h. The projected upper limit is 6,000 h away at that rate. | Set as-found to 0.21 mm. The two error bounds can account for the difference and the projection disappears. |
| #seal | A 6 bar(a) chamber, 2.5 bar(a) vapour pressure, 9 bar(a) flush supply and 8 bar(a) barrier produce 0.5 bar of minimum headroom above the example requirements. | Select buffer Plan 52 without changing the support pressure. Its required pressure direction reverses. |
| #balance | Orthogonal 4 and 3 mm/s phase vectors give a 5 mm/s change and a 12.8 g correction at a 150 mm radius. | Halve the correction radius. The calculated mass doubles while the moment stays constant. |
| #belt | A 1.2 m span with a linear mass of 0.18 kg/m and a 24 Hz fundamental gives 597.1968 N. | Pin the example and change frequency to 30 Hz. The prediction crosses the illustrative upper limit. |

All operating cases and numerical limits are examples. The chamber review uses selected API 682 plan configurations and user-entered vendor differentials. It cannot certify compliance. The wear projection is a two-point extrapolation. It does not determine an overhaul interval. No tool authorises a change to equipment or a protection setting.

## Reproduction

Use Node 22.18+ or 24, then run `npm ci`, `npm test`, `npm run lint` and `npm run build`. The app uses the same TypeScript models in the browser and the numerical tests. The catalogue contains pure calculator definitions in `lib/machinery`. The shared evaluator checks required fields, units as labelled, numeric boundaries and admissible choices before each calculation. Relationships such as positive pump head margin are checked in the individual models. The trend samples the primary output as one input changes and leaves out invalid points.

The directory supports bookmarked URL fragments. Inputs, favourites and pinned comparisons are scoped to this page session. Local JSON case files contain calculator ID, version and visible numeric inputs. The matching calculator validates the file and recomputes results. CSV reports contain input and output values, notes, limitations, sources where applicable and the pinned baseline if present. No equipment history is sent to a server by the calculator.

## Verification

- Production build, ESLint, TypeScript and 74 tests, including a sweep, finite default results and local case validation for every calculator.
- Hosted browser checks of the four initial cases, example reset, blank data handling, single and dual seal arrangements, pinned comparisons, PID search and favourites. The CSV, JSON and SVG actions each triggered a download.
- The homepage link, calculator drawer and case changes were exercised in 390 px and 768 px frames as well as a desktop browser. These checks cover CSS layouts, not physical devices.
- The catalogue and tests demonstrate numerical behaviour under the stated assumptions. They do not constitute independent validation of vendor data or industrial qualification.
