# Animated demos

The case studies' screen recordings (the Leta demos and hero preview, the Crunchr iPhone clip) are **animated images**, not `<video>`. iOS Low Power Mode blocks `<video>` autoplay (even muted, inline), but an image always animates. In front matter they are `kind: animation` with `avif`, `src` (the animated WebP), `width` and `height`; `StudyMedia.astro` renders `<picture>` with the AVIF first and the WebP as the `<img>`.

## Re-encoding a clip

Needs `ffmpeg` (with libwebp) and `avifenc` (libavif-bin). The source is an MP4 at 1280+ wide.

```sh
W=1280; FPS=20   # Crunchr's phone clip: W=720
VF="fps=$FPS,scale=$W:-2:flags=lanczos:in_color_matrix=bt709:in_range=tv:out_color_matrix=bt709:out_range=tv,format=yuv420p"

# Animated AVIF (tried first)
ffmpeg -i clip.mp4 -vf "$VF" -f yuv4mpegpipe - \
  | avifenc --stdin -q 75 -s 6 --fps $FPS --cicp 1/13/1 -r l clip.avif

# Animated WebP (the fallback)
ffmpeg -i clip.mp4 -vf "$VF" -c:v libwebp_anim -lossless 0 -q:v 70 \
  -compression_level 6 -loop 0 -an -fps_mode passthrough clip.webp
```

Set `width` and `height` in the front matter to the output size (`ffprobe` it). Keep each AVIF under about 3 MB.
