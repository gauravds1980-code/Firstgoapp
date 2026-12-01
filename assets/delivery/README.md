# Hero v5 delivery-ride template assets

Clean, compressed bases for the in-app Hero delivery video template (no baked dealer/customer/model text). Dynamic banner, ticker, opening line, phone and end-card photo are drawn in React Native.

| File | Role | Size (approx) |
|---|---|---|
| `hero-v5-ride-4x5.mp4` | Inner window ride, 964×696, 11.65 s, H.264 + AAC | 2.2 MB |
| `hero-v5-ride-9x16.mp4` | Inner window ride, 964×1310, 11.65 s | 3.6 MB |
| `hero-chrome-4x5.png` / `hero-chrome-9x16.png` | Full-frame chrome with a transparent video hole and variable text cleared | |
| `hero-v5-poster-4x5.jpg` / `hero-v5-poster-9x16.jpg` | Mid-ride poster (t=3.2 s), shown until playback starts | ~75 / 117 KB |
| `hero-logo.png` | Hero wordmark (transparent) | |
| `layout.json` | Pixel and fraction layout for overlays (window, ticker, dealer red, phone pill, opening bars) | |

Source masters: `/workspace/dealer-research/video-samples/05-delivery-ride-v5-4x5.mp4` and `-9x16.mp4` (Remotion DeliveryRideV5). Window crop uses Remotion `LAYOUT.win`. Opening-line and “DEMO DRAFT” badges were removed with ffmpeg `delogo`. End-card footage is not in the base; the app draws the end card (live delivery photo + “Congratulations {name}”) after 11.6 s.

Web copies of the same files live in `public/delivery/` (do not `require()` the MP4s on web). Native bundles the MP4s via `*.native.ts`.

photo-remove-154 (v1.5.4): the rear-view mirror shot is gone (its glass had a real person's face composited in). The ride is now
studio 0–2.7 s · along 2.7–5.3 s · showroom 5.3–8.75 s · billboard chase 8.75–11.6 s (9:16: 0–2.75 · 2.75–5.3 · 5.3–8.6 · 8.6–11.6 s).
The along and showroom shots use `v5-nf-along.mp4` / `v4-nf-sign*.mp4`: the rider's clear visor tinted to smoked glass
(OpenCV tracking, `video-samples/src/scripts/visor_tint.py`; no generation), so the Hero rider shows no face anywhere.
Poster frame: t = 3.2 s (along shot, smoked visor). Do not composite any photo into the ride; the only photo is the
customer's live delivery photo, drawn by the app on the end card when consent is active.
