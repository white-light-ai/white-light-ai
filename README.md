# White Light AI

[Live site](https://whitelightai.vercel.app/) · [Brand guidance](BRAND.md) · [GitHub](https://github.com/white-light-ai)

White Light AI is an independent software project. The Astro site presents its purpose, an interactive landscape, three essays and two private forms for contributors and ideas. No product data, GitHub API access or location lookup is required.

## Run locally

The build was tested with Node.js 24.24.0 and npm. Install from the lockfile.

```sh
npm ci
npm run dev
```

Use the local address shown by Astro. The dev server and static preview show the two forms. Sending entries requires the Pages handler and its private storage binding. For a release check, run these commands.

```sh
npm test
npm run preview
```

The test builds the site and checks page structure, linked files, fragment destinations, canonical URLs and artwork references. It also checks the daylight cycle and runs form and receipt tests against an in-memory inbox. A production build alone takes `npm run build`. Generated files are disposable. Make changes in the source and rebuild.

## Editing guide

| Area | Where to start |
| --- | --- |
| Home and expanding photographs | `src/pages/index.astro` and `src/components/Hero.astro` |
| A three-minute day | `src/components/TimeDial.astro`, `src/scripts/time-dial.js` and `src/styles/time-dial.css` |
| About and Open source | `src/pages/about.astro` and `src/pages/open-source.astro` |
| Journal and individual essays | `src/pages/journal.astro`, `src/pages/[essay].astro` and `src/essays/*.md` |
| Navigation, metadata and colour pairings | `src/data/site.ts`, `src/components/Nav.astro` and `src/layouts/Page.astro` |
| Art, type and layout | `public/assets/`, `public/fonts/`, `src/styles/site.css` and `src/styles/edition.css` |
| Motion | `public/light.js`, `public/sky.js`, `public/hillside.js`, `public/swallows.js`, `public/weather.js`, `public/passage.js` and `src/components/Arrival.astro` |
| Glass pointer and selection | `src/scripts/cursor.js`, `src/scripts/cursor-zoom.js`, `src/scripts/glass.js`, `src/scripts/selection.js`, `src/scripts/text-hit.js` and `src/styles/cursors.css` |
| Applications and ideas | `src/components/Intake.astro`, `src/data/intake.js`, `src/scripts/intake.js` and `src/styles/intake.css` |
| Form delivery | `scripts/worker.mjs`, `scripts/package-pages.mjs` and `tests/check-inbox.mjs` |

Each Markdown essay supplies its own title, slug, cover, summary, word count and order. Add its transition colours to `src/data/site.ts` and update the route checks in `tests/check-output.mjs` when publishing new writing. Bookmarks and motion settings use local storage when available. The Journal view uses session storage.

## A day on the hillside

The landscape starts at the visitor’s local hour and loops through a full day every three minutes. The stops in `src/scripts/time-dial.js` define elapsed seconds, time of day in minutes, and the rate of change at each stop. Noon and midnight cross the centre at just under ten simulated minutes per second. Sunrise and sunset unfold more slowly. The curve wraps at 04:00, where both ends share the same colour and speed. The inverse curve maps local time and a visitor’s selection to the correct position.

Select the horizon control below the artwork to pause and open the timeline. Drag the time slider, use arrow keys or select Dawn, Noon, Dusk or Midnight. The round control inside the timeline resumes or pauses the loop. Back to now and Escape close the timeline and restart at the local hour. Hiding the tab or scrolling the hero out of view suspends animation and preserves the visitor’s choice. Reload and browser history read the playhead, pause state, dial visibility, walker position and landscape clock from this tab’s session storage. A new visit starts on local time. Blocking session storage falls back to local time.

Grab either disc and turn it clockwise or anticlockwise about the centre of the horizon. Each turn advances or reverses one full day. Noon and midnight are at the top of their respective arcs. Keep dragging past the horizon to bring the opposite light into view. The automatic loop holds a released position for 2.6 seconds before continuing. A paused sky stays paused. With the sky focused, use arrow keys for 15 minutes, Shift with an arrow for one hour, Home and End for the limits of the day, and Space or Enter to toggle.

The man in red follows the pointer’s horizontal position or a tap. When he reaches the spot he rests, then wanders. His pace varies around 74 steps per minute. The heel rolls into contact and the trailing boot pushes off from the toe. Shoulder and wrist motion lag behind the hips. Both photo crops have their own registration in `public/hillside.js`. Check foot placement when the hero photograph changes. The swallows share the sky renderer’s clock. They perch on the fan and navigation, lifting off on pointer entry or keyboard focus. Decorative layers do not handle clicks. Check landing positions after a font change and after rotating a phone.

The light direction controls the folds, glass edges, reflected colour on the grass and shading on the walker. The slider keeps its original SVG hit areas. The visible discs and two distant swallows sit behind the moving light and rain. Three closer birds pass in front, including the two that land on the header. `src/scripts/sky-depth.js` shares the six visible faces in `public/weather.js` and builds a highlight mask once per photograph. Check the red pane around 16:18 and 04:18 on desktop, or the amber pane around 16:45 and 04:45 on a phone. The bevel and white ribbon should remain continuous across the disc. The part outside the glass should keep its original colour. Hover, drag, rotate the device and check again with reduced motion. On the hero and footer, watch for gusts moving through different parts of the slope. Taller blades catch the wind and their tips trail the stems. Occasional seed heads release a seed even without input. Move slowly across the hill in both directions. On a phone, brush the exposed grass horizontally and verify that an upward swipe still scrolls. Blades should lean with the pointer, with their roots fixed. A fast pass sends a wider wave through neighbouring clumps and can lift a few seeds. Hold the pointer still. The grass should settle back into the wind without a stationary halo. Move the time dial through both horizons to check these relationships.

High clouds drift above the field. The first shower starts after 19 active seconds on a fresh visit and fades out at 38 seconds. The glass dries gradually through second 68. Two lighter showers follow in a 357-second cycle. The weather runs on landscape time, independent of the selected hour, and resumes on a refresh. It pauses offscreen and stays off with reduced motion. The weather is fictional and uses no location or network data.

`public/weather.js` projects runoff down each visible pane separately. Each facet in `public/sky.js` records a ribbon control point, the upper tip’s y and x, the lower tip’s x and y and the height where the previous pane occludes its left edge. The first pane has a separate left boundary in `faces()`. The small lenses use samples of the same-origin landscape. After replacing either photo, register its intrinsic width and check the tips, lower edges and the base of each plane at noon and midnight. Avoid drawing a layer over the header or text.

The hero blends from night to dawn between 04:45 and 06:15, returns to the original daytime light by 08:30, and moves through sunset from 16:00 to 20:00. These are artistic local hours. No location permission or time zone lookup is involved. With reduced motion or the site’s motion switch off, the hero follows the device clock once per minute. Visitors can still explore manually. Without JavaScript the original daytime photograph remains visible.

Adjust time ranges and channel curves in `src/scripts/daylight.js`. The clock runs inline in `Hero.astro` before the photograph loads. The sky, moon and horizon are positioned in `src/styles/daylight.css`. Keep the animated light surface outside the colour filter. In the footer, the day and dusk switch is independent of the hero clock.

The hero and footer have their own artwork and motion layers. Their animated regions are specific to those compositions. If the art changes, check the motion coordinates in `public/sky.js`. Keep the early transition cover and page colours in sync. Test the entry fold once on reload, Back and Forward, including a trip from a scrolled page. History navigation uses native document snapshots where supported. Cached documents also run the arrival effect when restored. Same-page anchors use the scroll animation. Reduced motion and the footer motion control turn off travel. The layout reserves space for a classic desktop scrollbar.

## Mobile navigation

“Have an idea?” opens the form directly and “Join” is the last link. Both remain visible when the mobile menu is closed. Keep the GitHub mark accessible by name. The phone menu opens from the left of the wordmark. On screens up to 680 px, the masthead stays in its original position while the navigation fades over the page. The button reserves space for both names so it stays the same width. The wallpaper and canvas pause behind the navigation. To change the artwork or spacing, edit `src/styles/mobile-nav.css`. Open, close, press Escape, follow a link, go back and rotate the viewport. Verify that the top row and page title keep the same coordinates throughout.

## Interaction checks

On a desktop mouse, the centre of the cursor follows the actual pointer. A glass lens eases into place and expands over controls. Compatible browsers sample a padded area behind the circle and the text bar. Three displacement maps bend the red, green and blue channels independently. Pass over the italic headline, the edge of an illustration, a button and a paragraph. Check the shift in colour from the rim through the centre. A soft blue shadow and white highlights preserve visibility when refraction is unavailable. Check lens diameters of 28 px at rest, 32 px over artwork and 34 px over controls. Repeat at 80%, 200% and 500% browser zoom. The lens compensates for page zoom and pinch while retaining the display scale. Over reading text, verify a single 7 × 34 px glass bar with no circular trail. Select paragraphs, journal reading text and form answers. Check that other headings, navigation, button labels and controls stay out of the highlight, even when dragging across them. Drag in either direction, extend with the keyboard, copy, scroll and deselect. The decorative overlay leaves browser ranges intact. A static ring covers the moment before the first movement. The cursor stays round beyond the last word of each line, over spaces and blank fields. Look for the blue arrow on links, the hand on buttons and a double arrow on the time slider. A click on the open page creates no ripple. Drag from a word in a paragraph or journal article. The 7 × 34 px bar becomes the glass contour and the optical edge travels with the selection. Reverse direction and cross several lines. The material should stay on the words, release the pointer on mouseup and leave a highlight with one reflection. A plain click on the hero artwork clears a lingering highlight. Text fields and very long ranges use browser selection. Reduced motion removes easing and the sweep. Touch uses direct gestures and forced-colour mode keeps the accessibility pointer.

Test a loop across midnight and the 04:00 wrap, then check pausing, scrubbing, keyboard controls and the return to local time. Repeat with reduced motion, the site motion switch and a portrait viewport. Try the spectrum photographs by keyboard and touch. Save an essay, switch to the saved list, read the article, visit Open source, then use Back to top.

## Reviewing submissions

In the Cloudflare dashboard open Workers KV and select `white-light-ai-inbox`. Filter by `join/` or `ideas/`, then open a value to read the answers and the UTC receipt time. The last part of the key begins with the visitor’s twelve-character reference in lowercase. Check this inbox directly. The site sends no email alerts.

- For applications, review the applicant’s own contribution, who benefited, the decision they made and how they hope to contribute here. A private example is valid. Checks on length, format and duplicate answers only screen out incomplete submissions. Acceptance requires human judgement.
- For ideas, look for a clear task, device and obstacle. Contact is optional. Keep these records private and remove entries when no longer needed. The deployment sets no automatic expiry.
- POST requests go to `/api/join` and `/api/ideas`. The server validates origin, type, size and fields, checks a honeypot and limits bursts on a best-effort basis at the edge. The receipt follows a successful KV write. There is no public read endpoint. No IP address goes in the submission record. This inbox is separate from public assets and is excluded from source archives.

## Deployment

Astro renders nine routes in `dist/` including the homepage, About, Journal, Open source, Join, Ideas and three essays. The forms need the Pages handler for delivery. The site origin is configured in `astro.config.mjs` and checked by `tests/check-output.mjs`.

The current Cloudflare Pages project uses two separate Workers KV bindings. Bind `SITE` to public artwork and fonts, and `INBOX` to `white-light-ai-inbox` for private submissions. Keep separate test storage for previews. To reproduce that packaging locally run `npm run build:pages`. It runs the build checks, then writes the module and manifests under `.pages/`. It performs no network deployment.

- `_worker.js` contains the generated pages, scripts, CSS, icon and request handler. The handler resolves clean URLs and earlier article links, redirects /lab to the homepage and sends /studio to /about.
- `kv.json` maps artwork and font paths to the SHA-256 keys of their raw bytes. For changed files, store those bytes under the corresponding new keys in the bound namespace before deploying the module. Keep older keys available for rollbacks.
- `files.json` records hashes and lengths for verification. Only the module needs to be uploaded in the Pages deployment using this setup.

The source package excludes generated output, local caches, installed dependencies and credentials. See [font notices](public/fonts/OFL.txt) and preserve the notices in the bundled Lenis and Motion files.

