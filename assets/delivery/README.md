# Hero v5 delivery-ride template assets

Clean, compressed bases for the in-app Hero delivery video template (no baked dealer/customer/model text). Dynamic banner, ticker, opening line, phone and end-card photo are drawn in React Native.

| File | Role | Size (approx) |
|---|---|---|
| `hero-v5-ride-4x5.mp4` | Inner window ride, 964×696, 11.65 s, H.264 + AAC | 2.3 MB |
| `hero-v5-ride-9x16.mp4` | Inner window ride, 964×1310, 11.65 s | 3.9 MB |
| `hero-chrome-4x5.png` / `hero-chrome-9x16.png` | Full-frame chrome with a transparent video hole and variable text cleared | |
| `hero-v5-poster-4x5.jpg` / `hero-v5-poster-9x16.jpg` | Mid-ride poster (t=3.2 s), shown until playback starts | ~92 / 149 KB |
| `hero-logo.png` | Hero wordmark (transparent) | |
| `layout.json` | Pixel and fraction layout for overlays (window, ticker, dealer red, phone pill, opening bars) | |

Source masters: `/workspace/dealer-research/video-samples/05-delivery-ride-v5-4x5.mp4` and `-9x16.mp4` (Remotion DeliveryRideV5). Window crop uses Remotion `LAYOUT.win`. Opening-line and “DEMO DRAFT” badges were removed with ffmpeg `delogo`. End-card footage is not in the base; the app draws the end card (live delivery photo + “Congratulations {name}”) after 11.6 s.

Web copies of the same files live in `public/delivery/` (do not `require()` the MP4s on web). Native bundles the MP4s via `*.native.ts`.

The rear-view mirror shot is the original ride footage. Do not composite the customer photo into the mirror.
