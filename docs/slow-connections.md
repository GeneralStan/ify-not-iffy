# Slow and unstable connections

The Playground is built to look complete on any connection, and to carry on after a drop. Why: on 29 Nov 2026 a visitor in Nigeria saw frames that never loaded. Reproduced at 400 kbps with 4-second drops: pictures that failed stayed broken, and pieces waited on the nearly empty first frame of their animation.

## What happens

1. **A picture always comes first.** A 24px blurred preview ships inside the page (`BlurUp.astro`), then the finished still. The clip covers it only once it can play.
2. **Failures are retried** (`src/scripts/pictures.ts`): waits of 1, 2, 4, 8 and 15 seconds, and at once when the connection returns. A picture that failed stays out of sight, never a broken-image box. Stylesheets and scripts too (inline in `BaseLayout.astro`); if scripts still haven't come after 8 seconds, hidden content is shown anyway.
3. **Clips queue** (`src/scripts/clips.ts`): after the pictures, one at a time, nearest to the screen first. A clip is fetched whole, so it can't stall half way. A dropped download carries on from where it stopped.
4. **Openings give way.** If an opening hasn't arrived 0.7s after its frame is on screen (Sarge: 0.9s), it is skipped and the loop fades in over the finished still.
5. **Smaller files** (`playground-sims/motion/encode.sh`): AV1 where the device plays it smoothly, HEVC on Apple devices, else H.264. Phones get their own size.
6. **Slow mode:** data saver, 2G or under 150 kbps. Stills only, with a "Play animation" button on each piece.
7. **Kept on the device:** clips in the Cache API (`ify-clips-1`), everything else by `public/sw.js`. Addresses carry a hash of the file (`asset()` in `src/lib/media.ts`), so a changed file is always fetched fresh.

## When you change a clip

Render it, run `playground-sims/motion/encode.sh <name>` and, if its poster changed, `node playground-sims/motion/stills.mjs`, then build. Without them the old small files keep showing.

## Adding a piece

Use `EnterLoop`, `HoldVideo` or `SafeVideo` for clips (each shows a `Still` first), `BlurUp` + `asset()` for other pictures. Don't use `autoplay`, a `poster` attribute (it can't be retried) or `withBase()` for Playground media.

## Not covered

Case study pages get the picture retries, the script retries and the service worker, but their videos still load the old way (`StudyMedia.astro`).
