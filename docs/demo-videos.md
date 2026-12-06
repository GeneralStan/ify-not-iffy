# Demo videos

Every demo on the site (the seven LETA playground demos, the LETA preview, and the Crunchr phone clip) is a real video at its native frame rate. There is no animated-image (AVIF/WebP) fallback: it stuttered and played in slow motion on iPhone because animated AVIF decodes on the CPU.

## Playback

- Normal: the clip autoplays muted, inline and looped, and plays only while it is on screen (`src/scripts/lazy-video.ts`, one IntersectionObserver per scroller or viewport).
- Reduced motion (`prefers-reduced-motion: reduce`), or a phone that blocks autoplay (Low Power Mode: `play()` rejects with `NotAllowedError`): no autoplay. The poster shows with a play button over the clip (frosted Neutral/950 circle, Neutral/0 icon, `src/styles/lazy-video.css`). A tap plays; a tap on the playing clip pauses it and brings the button back. Clips inside a card link still open the study on tap.

## Encoding

Masters: commit `0034c20` (2048 × 1280 yuvj420p). Encode with:

```
ffmpeg -i master.mp4 -vf "trim=start_frame=N,setpts=PTS-STARTPTS,scale=1728:1080:in_range=pc" \
  -r 30 -c:v libx264 -preset slow -crf 23 -profile:v high -level:v 4.1 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -movflags +faststart -an out.mp4
```

H.264 High, level 4.1, yuv420p, `faststart` (moov before mdat), no audio. Posters are the first frame of each MP4 (JPG, 1280 × 800; preview 1280 × 720; Crunchr WebP).

| Clip | Start (re-cut) | Frames at 30 fps | Size |
| --- | --- | --- | ---: |
| demo-delays | 7.633 s (frame 229) | 695 | 1.46 MB |
| demo-table-actions | 2.400 s (frame 72) | 1771 | 3.72 MB |
| demo-trips | 6.033 s (frame 181) | 357 | 0.74 MB |
| demo-broadcast | original start | | 3.47 MB |
| demo-notifications | original start | | 0.84 MB |
| demo-search-filter | original start | | 2.01 MB |
| demo-create-order | original start | | 1.29 MB |
| preview (1440 × 810, High 4.0) | original start | | 0.41 MB |
| crunchr-iphone (720 × 1280, High 4.0, 25 fps) | original start | 1070 | 3.12 MB |

Crunchr is 720 × 1280 at level 4.0 because the earlier 1080 × 1920 file was level 5.0, which iPhones may refuse to hardware-decode.
