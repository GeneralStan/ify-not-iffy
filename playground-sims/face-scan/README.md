# Face scan (Playground piece)

The "Start face scan" onboarding screen in an iPhone 17 (Lavender) frame, baked into
`public/playground/face-scan.{mp4,webm}` + `face-scan-poster.webp` (960x1232, 24 fps, 4 s seamless loop,
background #F6F6F1 to match the Playground tile).

```sh
python3 render.py <screen.mp4> <Apple-iPhone-17-Lavender.png> <out-dir>
```

- `screen.mp4`: 804x1748 screen recording (1.5x the iPhone 17 screen, 1206x2622).
- The bezel PNG is **not committed**. It is Apple artwork.

## Attribution and licence

Device frame: **iPhone 17, Lavender**, portrait bezel from Apple Design Resources
(https://developer.apple.com/design/resources/ , "iPhone 17" product bezels,
https://devimages-cdn.apple.com/design/resources/download/Bezel-iPhone-17.dmg).
Screen slot: offset +72+69, 1206x2622. iPhone is a trademark of Apple Inc.
The artwork is used under the Apple Design Resources License (mock-ups of UI for Apple-platform
software). Only the rendered video is shipped. The bezel file itself is not redistributed here.
