# Slow and unstable connections

The Playground is built to look complete on any connection, and to carry on after a drop. Why: on 29 Nov 2026 a visitor in Nigeria saw frames that never loaded. Reproduced at 400 kbps with 4-second drops: pictures that failed stayed broken, and pieces waited on the nearly empty first frame of their animation.

## What happens

1. **A picture always comes first.** A 24px blurred preview ships inside the page (`BlurUp.astro`), then the finished still. The clip covers it only once it can play.
2. **Failures are retried** (`src/scripts/pictures.ts`): waits of 1, 2, 4, 8 and 15 seconds, and at once when the connection returns. A picture that failed stays out of sight, never a broken-image box. Stylesheets and scripts too (inline in `BaseLayout.astro`); if scripts still haven't come after 8 seconds, hidden content is shown anyway.
3. **Clips queue** (`src/scripts/clips.ts`): after the pictures, nearest to the screen first, one to three at a time depending on the speed (up to eight when the server is far away). A clip is fetched whole, so it can't stall half way. A dropped download carries on from where it stopped.
4. **Openings give way.** If an opening hasn't arrived 0.7s after its frame is on screen (Sarge: 0.9s), it is skipped and the loop fades in over the finished still. Each Sarge card moves as soon as its own loop arrives. A hold (the drop-off PIN) counts from when its still is in view, so a late clip doesn't wait again.
5. **Smaller files** (`playground-sims/motion/encode.sh`): AV1 where the device plays it smoothly, HEVC on Apple devices, else H.264. Phones get their own size, and so do computers under 2.5 Mbps. A clip already on the device is used whatever the speed is today.
6. **Slow mode:** data saver, 2G or under 150 kbps. Stills only, with a "Play animation" button on each piece.
7. **Kept on the device:** clips in the Cache API (`ify-clips-1`), everything else by `public/sw.js`. Addresses carry a hash of the file (`asset()` in `src/lib/media.ts`), so a changed file is always fetched fresh.

8. **Storage is optional.** If it fails, or doesn't answer in 1.5s, everything comes from the network.

9. **Far-away servers** (`wait()`, `isFar()`, `spare()` in `src/scripts/connection.ts`). When every answer takes over half a second, waiting costs more than downloading. So: as many clips are asked for as the line could carry during one wait, up to three screens ahead; a request isn't dropped only to be made again; clips don't wait for pictures; and openings that would come too late are skipped at once.
10. **Scripts are named up front** (`scripts/preload-modules.mjs`, run after the build): each page lists the scripts its scripts import, which saves one whole wait before the first clip. The first piece's picture loads at once.

Speed is measured across all the clips arriving together, and only while bytes are coming, so a far-away server or a shared line doesn't look slow.

## Test every speed

400 kbps with drops, and also 1.5, 3, 6 and 12 Mbps, at 1440 and 393. The first version was tested only at the two ends: at 1.5 Mbps 8 of 11 pieces on a desktop never moved. Count the pieces that never move while someone scrolls at a normal pace.

Test waits too: 1, 1.5, 2.5 and 4 seconds an answer, and 1.5 Mbps with 1.5 seconds, the hardest. Use an HTTP/2 server for those. The live site is HTTP/2; an HTTP/1.1 test server allows six requests at a time and makes long waits look far worse than they are.

## When you change a clip

Render it, run `playground-sims/motion/encode.sh <name>` and, if its poster changed, `node playground-sims/motion/stills.mjs`, then build. Without them the old small files keep showing.

## Adding a piece

Use `EnterLoop`, `HoldVideo` or `SafeVideo` for clips (each shows a `Still` first), `BlurUp` + `asset()` for other pictures. Don't use `autoplay`, a `poster` attribute (it can't be retried) or `withBase()` for Playground media.

## Not covered

Case study pages get the picture retries, the script retries and the service worker. Their demo clips are animated images (`StudyMedia.astro`, `docs/animated-demos.md`), so they load like any picture.
