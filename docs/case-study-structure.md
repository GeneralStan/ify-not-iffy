# Case Study Structure

Replaces "Portfolio Case Study Structure" (Oct 12, 2026) and the Nov 21 structure. Updated Nov 26, 2026 to the new playbook and to Figma "Inner Page" (4192:24706).

Every case study follows the same page order. A case study can have fewer themed sections or steps, but never skips or reorders the parts below.

## Readers

Write for two readers at once:

- **The scanner** (about 30 seconds) reads the title, the impact metrics, the Overview and the step titles. These must tell the whole story on their own.
- **The careful reader** checks the evidence, the options I rejected, and whether the reflection is honest.

## Page order

### 1. Header

- Hero image or short clip (a marked slot until supplied).
- Title: 15 words or fewer. It names the product, the user problem and the intent. Never just "[Product] Redesign".
- Meta row: Role · Platform · Tools · Timeline.
- Impact metrics, directly under the meta row: two to four measured results, each a large number with a one-line label that says what it is compared against (e.g. "3 weeks" / "to build the design system, against an estimated 3 months"). Measured results only: nothing projected, nothing estimated without saying so. These numbers appear only here.

### 2. Overview

- One short paragraph: what the product does and who uses it, what was going wrong, and what I did. No numbers that already appear in the impact metrics.
- Then one image.

### 3. Defining the problem

- Short intro: one or two sentences on why it mattered.
- "What we uncovered" (no visible subheading; the findings sit straight under "Defining the problem"): exactly three findings, each with an icon, a short title and two or three sentences. They must not overlap. Each names its source plainly (e.g. "Source: timed usability sessions").
- Problem statement card: one "How might we…" question, wide enough that every themed section answers part of it.
- Supporting research visuals with captions: journey maps, usability results, card sorts, surveys, field notes. Research visuals live here, never in a section of their own.

### 4. Themed sections (usually 2 or 3)

- A short title saying what the section achieved (e.g. "How I built it", "Completing daily tasks faster"). A shorter side-nav label is allowed ("Faster workflows").
- A run of numbered steps: 1.0, 1.1, 2.0, 2.1…
- Each step has:
  - Number and title: what was done and why, as a full phrase.
  - Principle label (optional, small, under the title): the heuristic or principle the step shows ("Visibility of system status", "Error prevention", "Recognition over recall", "Flexibility and efficiency of use", "Consistency and standards"). Named once; no separate heuristics section.
  - One paragraph, about 100 words, in this order: the problem and its evidence → the option I considered and why I dropped it → what I built → the result or feedback. No sub-headings.
  - Images: one full-width image or a pair, with optional captions. Before/after pairs preferred.
  - Optional pull quote beside the step it proves, at most one per case study.
- Each step is built around one main decision: **strategic** (what to build or not), **tactical** (how a screen or flow works) or **micro** (where a single element sits or what it says). Strategic decisions usually lead the first section; tactical ones fill the themed sections; micro decisions are supporting details inside a step, not steps of their own.

### 5. Results (always before Key takeaways)

- A status line: shipped, partly shipped, or not yet in production, said plainly, with any adoption.
- What people said: two or three quotes in quote marks, attributed by role and context, never by name (e.g. "Dispatcher, grocery client"). Without individual attribution, group them under their source ("From dispatchers and ops:"). Only word-for-word quotes go in quote marks; paraphrased feedback is plain text.
- Projected: at most one line, clearly marked as projected.
- Do not repeat the impact metrics. The heading can be renamed ("Feedback" in the Leta case study).

### 6. Key takeaways

- Two or three, each a title and one paragraph.
- Each ties a lesson to a real moment, says what didn't work, and says what I changed afterwards. A takeaway without the change is not finished.
- First person, plain and honest. No quotes and no metrics.

## Writing rules

- Plain, direct sentences. Short paragraphs. No jargon, no abbreviations, no marketing words.
- Every claim pairs an action with a result: measured, feedback, or projected and labelled as projected.
- Name every evidence source plainly. Never present stakeholder input as formal research.
- Mention AI only where it was used, and say what it executed and what I decided.
- Unshipped work is not a weakness: state its status plainly and back it with feedback and validation.
- Anonymise clients unless told otherwise ("a grocery client", "a restaurant chain").
- Each number appears once on the page.
- Anything missing is marked [TBD: what is needed], never guessed.

## Images

- Every section has at least one marked image slot that says what the picture should show.
- Visuals must match what was built or shipped; caption any frame that differs.
- Older explorations go inside the step they belong to, captioned "Earlier exploration", never in a gallery of their own.

## Layout rules

Figma "Inner Page" (4192:24706, Nov 26, 2026). They apply to every case study, in Figma and on the site.

- **Section rhythm:** every section is split from the next by a 720 divider with the same space above and below it: 80 on desktop, 56 on phones. The hero gets one too. Key takeaways ends with 120 below.
- **Header:** title, 720 divider, meta row, 720 divider, impact metrics card, all 24 apart.
- **Impact metrics** (Figma Impact 4202:25049): a 720 wide row of equal cards, 4 apart. Each card is Stone/50 with the 1px outline (#E3E3E3 at 40%), radius 8, 24 padding, an H3 value over a Body/Large label (Stone/900, 8 apart), centred. No rules between them. Phones: the cards stack, 4 apart.
- **Inside a section:** the title and each block are 56 apart. A step is a number over its title, 16 to the body, 24 to the images, all centred. Images are 24 apart, captions 8 below their image, pairs 20 apart.
- **Image boxes:** 1024 × 400 (a pair is two 502 × 400 boxes). Captions: Body/Caption (14/16, Stone/700), centred; Before/After labels Body/Default (16/24, Stone/900), centred, Stone/100, radius 8, 1px Alpha/Border/Outline (#E3E3E3 at 40%). Every corner radius on the page is 8.
- **Browser frames** (`src/components/BrowserFrame.astro`): every screenshot or recording that shows part or all of a page sits in a browser window drawn on the page (a top bar with the three window dots, 1px #E3E3E3 outline, Figma's two soft shadows). The screen keeps its own shape under the bar, so its sides are never cropped; the box crops the bottom. Sizes are in container units, so the window scales as one piece. Standalone components (the components image, notification panels, the compare, the Overview card, journey maps) get no frame.
  - **Drawer hero** (Figma 4192:24709): the window is 774 wide in the 1024 × 400 box, centred, 95 down.
  - **Work card** (Case Study Card 4094:775): 523 wide in the 572 × 400 box, 24 from each side, 94 down.
  - **Static screens**: each window sits at its screenshot's Figma rectangle (`frames` on the visual: x, y, w in px of the Figma box, `box` for a 502 × 400 pair).
  - **Phones** (below 768): framed screens sit in a 4:3 box; the window keeps desktop's share of side space and is cropped at the bottom. Whole-box Figma exports keep their own desktop shape (no empty bands).
- **Media reveal** (`src/scripts/media-reveal.ts`, `data-media-reveal`): the first time a box scrolls into view, what is inside it (window, screenshot, recording, component demo, playground preview) rises 24px and fades in over 900ms on the enter ease, all together, once per visit. Off with reduced motion.
- **Demo recordings** (`kind: animation` with `demo: true`): the whole browser window (944 wide, top bar over the clip) with 40 around it, so a 1024 × 700 box at every width. Recorded at 2× from the LETA playground with a visible cursor and no focus states, played back at 1.2×. They ship as **animated images**, not video, so they play on every phone (iOS Low Power Mode blocks `<video>` autoplay): an animated AVIF (`avif:`, tried first) with an animated WebP as `src:` (the fallback), both 1280 px wide at 20 fps, looping forever, with `width` / `height` in the front matter so the box is reserved before they load (`public/work/leta-design-system/demo-*.avif|webp`). They animate for everyone, reduced motion included. Scripts: `my-portfolio-materials/leta-demos/`; to re-encode a clip see `docs/animated-demos.md`.
- **Light/dark compare** (`kind: compare`, Figma 4257:35298): real `@leta-io/components` in both themes, split by a draggable divider (`src/components/LetaThemeCompare.tsx`, `src/components/ui/image-compare.tsx`). The 1024 × 400 scene scales with the box at every width.
- **Animated overlay** (`overlay` on an image): a looping animation laid over the exported box at its Figma position, in percentages of the 1024 × 400 box, so it lines up at every width. The Overview uses the Login page's order map.
- **Text width:** running text is 720 wide at most, centred. Captions follow their image.
- **Colour:** section titles Stone/950, step and takeaway titles Stone/900, running text and captions Stone/900, labels, step numbers and sources Stone/600.
- **Problem statement card:** Stone/50, radius 8, 40 padding, 300 tall, the How Might We line in H1 (653 wide) at the bottom. The illustration (200 square, top-right) is optional.
- **What we uncovered:** three findings in equal-height columns, 32 apart.
- **Results quote cards:** two columns 32 apart, each Stone/50 with the outline, radius 8, 32 padding, 208 tall, the quote in H3 Stone/900 (373 wide) centred vertically. Phones: one column, 24 padding.
- **Key takeaways:** each an H3 title over its 720 body, 16 apart, centred; takeaways 56 apart.

## Motion conventions

How new frames move, so each one can be built without asking. Values and engine: `.claude/skills/site-motion/SKILL.md`. Everything here is off with reduced motion, and every entrance plays once, when its box scrolls in.

### Phone layers

- A box of phone mockups is never one flat image. Export the box background with the phones hidden, and each phone as its own transparent PNG at 2x. List them under `phones` (x, y, w, h in px of the 1024 x 400 box; take them from the exported image, which Figma clips to the box and grows to whole pixels).
- The background stays put. Each phone comes in **from below** (18% of its height, 900ms, enter ease, fade ease for opacity), 90ms apart from left to right.
- **Exception, only where the owner says so:** `from: above` on the middle phone, so the box reads below, above, below. Today: the M-Pesa Overview and 3.1.
- Compare every box with its flat Figma export before shipping it.
- Anything that moves inside a phone is part of that phone's layer, so it travels with it: `overlay` (the broadcast pulse) and `dots`.

### Phone frames

- Under 768px every frame is the demo videos' shape (1024 x 700), never the desktop strip. What is inside is **enlarged and laid out again**, not shrunk: `full` on each phone layer, `mobile` on a board.
- Two phones: large, cropped at the bottom. Three: whole, across. Four, or two boards: two rows in a frame of twice the height.
- `stack: true` puts framed screens one above the other at their own width, 16 apart.
- Nothing inside may scroll the page while it is being dragged (the light/dark handle).

### Loading text

A heading ending in "..." on a searching or loading screen gets `dots`: the three dots load in one by one, hold, then clear (1.5s loop, 200ms apart).

### Other snippets and text

- Browser windows, recordings and whole exports (maps, flows) rise 24px into their box ("Rise and settle"), all together.
- Text reveals line by line with the site's scroll reveals.

### Finding icons (Defining the problem)

Each icon acts out its finding, once it is in view, on a loop with a rest. Lines draw with a mask-style reveal, and a slash is always drawn last. A line that has not started drawing is hidden (a round cap paints a dot otherwise).

| Icon | Motion |
| --- | --- |
| hand-tap | The hand taps; the lines around it pulse with the tap |
| credit-card-off | Outline, stripe, detail, then the slash draw in turn |
| sunset | The rays scale in and out; the half sun stays still |
| eye-off | Blinks once, then the slash |
| zap-off | Flickers twice, then the slash |
| phone-off | Rings, then the slash |

A new icon with no direction from the owner: ask with a short questionnaire first.

### Previous and Next

Previous slides in from the left, Next from the right, on every screen size. Both studies move together, so the sheet is never empty (560ms, the drawer's curve).

## On the site

- Layout: a drawer over Home on desktop, a bottom sheet on phones.
- Side navigation lists Overview, Defining the problem, each themed section (by its nav label or title), Results (by its heading) and Key takeaways.
- Content: one Markdown file per case study in `src/content/work/`; the shape is in `src/content.config.ts`.

## Case study tracker

| Case study | Status | Open items |
| --- | --- | --- |
| Leta design system to working prototype (flagship) | Drafting | Timeline. Metric labels that say what each is compared against. Finding sources. Step bodies (1.0 to 3.1), section 2 step titles, principle labels. Results status line and quote attribution. Second takeaway body |
| Leta M-Pesa Mini App | Needs context | Everything except the 69% time-to-first-value figure from the About page |
| Leta Driver App redesign | Needs context | Shipped. Numbers or driver quotes behind the impact claims. Update Figma frames to the per-order swipe |
| Crunchr | Needs context | Material not shared yet. Phone recording is in the repo |
| Dispatch Live Map | On hold | Resumes in 2027 |
