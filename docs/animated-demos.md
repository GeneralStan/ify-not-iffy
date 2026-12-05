# Animated demos

The case studies' screen recordings (the Leta demos and hero preview, the Crunchr iPhone clip) are **animated images**, not `<video>`. iOS Low Power Mode blocks `<video>` autoplay (even muted, inline), but an image always animates. In front matter they are `kind: animation` with `avif`, `src` (the animated WebP), `width` and `height`; `StudyMedia.astro` renders `<picture>` with the AVIF first and the WebP as the `<img>`.

## Source

Use the higher-quality masters from commit `0034c20`, not the 1728×1080 Level 4.1 re-encodes on `main` (`36707ee`):

- Leta demos: 2048×1280, 30 fps, yuvj420p (full range)
- Leta preview: 1440×810, 30 fps, yuv420p
- Crunchr iPhone: 1080×1920, 25 fps, yuv420p — encode at 25 fps, do not exceed the source rate

Output sizes stay 1280×800 (demos), 1280×720 (preview), 720×1280 (Crunchr).

## Start trims

Three Leta clips used to open on the same Deliveries table landing frame. Everything before the start frame is cut; it is not looped back in. Timestamps are frame-accurate on the 30 fps masters (`t = n / 30`).

| Clip | Page placement | Start frame | Timestamp | Result duration |
| --- | --- | ---: | ---: | ---: |
| `demo-delays` | Delays → “Identifying delayed orders” | 229 | 7.633s | 23.167s |
| `demo-table-actions` | Faster workflows → first clip, “Acting from the table” | 72 | 2.400s | 59.033s |
| `demo-trips` | Faster workflows → second clip | 181 | 6.033s | 11.900s |

Start frames, visually confirmed:

- **demo-delays:** Dispatched tab (Unassigned 200, Dispatched 39, Finished 103). First row is order `gsw6g-hgsx9`, Kilimani Dispatch Hub → Yaya Centre, Collins Otieno, status Arrived. Cursor on the red Delayed icon; dark tooltip with a red Delayed tag: “Drop-off was not completed within the 5-minute target.”
- **demo-table-actions:** Unassigned tab (Unassigned 199, Dispatched 40). Dark tooltip `2dnb5-rb...xx0t0` above the second row’s order ID `2dnb5-rb185-1q4...`, with copy icons. Rows include Kelvin Mutiso, Douglas Maina, Ibrahim Farah, Joseph Baraza, Dennis Mwenda.
- **demo-trips:** Dispatched tab, Trip column. Cursor on `TRP-184` in the fifth row (order `b6tfy-36f03-9kfbt-cu40u`, driver Beatrice Muthoni, recipient George Wafula); dark “View Trip” tooltip, just before the Trip ID drawer opens.

Pass the start frame to ffmpeg as `trim=start_frame=N,setpts=PTS-STARTPTS` (do not use `-ss` before `-i`; that seek is keyframe-inaccurate).

## Re-encoding a clip

Needs `ffmpeg` (with libwebp) and `avifenc` (libavif-bin).

```sh
W=1280; FPS=30   # Crunchr's phone clip: W=720; FPS=25
# in_range=pc for the yuvj420p demo masters; in_range=tv for preview and Crunchr
RANGE=pc
# Optional trim, e.g. TRIM="trim=start_frame=229,setpts=PTS-STARTPTS,"
TRIM=""
VF="${TRIM}fps=$FPS,scale=$W:-2:flags=lanczos:in_color_matrix=bt709:in_range=$RANGE:out_color_matrix=bt709:out_range=tv,format=yuv420p"

# Animated AVIF (tried first)
ffmpeg -i clip.mp4 -vf "$VF" -f yuv4mpegpipe - \
  | avifenc --stdin -q 75 -s 6 --fps $FPS --cicp 1/13/1 -r l clip.avif

# Animated WebP (the fallback)
ffmpeg -i clip.mp4 -vf "$VF" -c:v libwebp_anim -lossless 0 -q:v 70 \
  -compression_level 6 -loop 0 -an -fps_mode passthrough clip.webp
```

`avifenc` with the aom codec asserts on `demo-create-order` at 30 fps (libaom `pass2_strategy`). That one clip is encoded with `--codec svt` at the same `-q 75 -s 6`.

Set `width` and `height` in the front matter to the output size (`ffprobe` it). Keep each AVIF under about 3 MB.

## 20 fps vs 30 fps sizes

Bytes at the previous 20 fps encode (Crunchr and broadcast WebP were ~15 fps to cap size) versus this 30 fps pass (Crunchr 25 fps, native). Same widths and q75 / q70.

| File | AVIF 20 fps | AVIF new | × | WebP 20 fps | WebP new | × |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| demo-delays | 941,194 | 808,654 | 0.86 | 2,238,364 | 2,342,284 | 1.05 |
| demo-notifications | 413,876 | 396,376 | 0.96 | 851,006 | 966,856 | 1.14 |
| demo-broadcast | 1,590,025 | 1,816,588 | 1.14 | 4,330,362 | 6,894,844 | 1.59 |
| demo-table-actions | 2,151,404 | 2,468,186 | 1.15 | 3,649,398 | 4,470,968 | 1.23 |
| demo-trips | 704,545 | 620,761 | 0.88 | 1,017,338 | 1,043,060 | 1.03 |
| demo-search-filter | 1,164,096 | 1,121,266 | 0.96 | 1,997,602 | 2,431,544 | 1.22 |
| demo-create-order | 824,471 | 1,443,446 | 1.75 | 1,025,426 | 1,068,068 | 1.04 |
| preview | 348,036 | 372,429 | 1.07 | 454,042 | 531,596 | 1.17 |
| crunchr-iphone | 2,414,239 | 2,643,323 | 1.09 | 5,607,110 | 10,289,512 | 1.83 |
| **Leta page (8 files)** | **8,137,647** | **9,047,706** | **1.11** | **15,563,538** | **19,749,220** | **1.27** |
| **All 9 files** | **10,551,886** | **11,691,029** | **1.11** | **21,170,648** | **30,038,732** | **1.42** |

Chrome and Safari pick AVIF, so the Leta case-study page weight is about **8.63 MB** of animations (was 7.76 MB). Two files ballooned past 1.6× at the same quality: `demo-create-order.avif` (SVT fallback after aom crashed) and `crunchr-iphone.webp` (25 fps q70 vs the old ~15 fps fallback). They were kept at quality rather than silently lowered. Options if those need to come down: 20 fps aom for create-order AVIF (~824 KB), or 15 fps / slightly lower q for the Crunchr WebP fallback (AVIF is only 2.6 MB). Broadcast WebP is 1.59× (6.89 MB), just under the line.
