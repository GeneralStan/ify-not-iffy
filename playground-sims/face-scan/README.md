# Face scan (Playground piece)

The "Start face scan" onboarding screen, 24 fps, 4 s seamless loop. The site ships the screen alone (498 x 1082,
cropped from this render: x 231, y 74) and draws its own phone around it (`src/components/Device.astro`), so no Apple
artwork is shipped. `render.py` still bakes a bezel you supply into the clip; crop its output the same way.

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
