# Tutorial videos — PLACEHOLDERS

Every file in this folder is a **placeholder** (v1.3.0 prep): a ~4 s, 540x960, 30 fps H.264 (yuv420p,
`+faststart`) MP4 with a plain maroon background, the title text "<title> — placeholder" and a silent
AAC track, plus a 360x640 JPG thumbnail. They exist so the Help screen, the full-screen player and
Zippy's "drop a short" bubble can be built and tested before the real videos are ready.

## Replacing them

Replace the files **1:1 by filename** — no code changes needed:

| id | video | thumbnail | used on |
| --- | --- | --- | --- |
| full | full.mp4 | full.jpg | Help hero (full tutorial) |
| login | login.mp4 | login.jpg | DealerLogin, DealerOtp |
| scan-offer | scan-offer.mp4 | scan-offer.jpg | ScanQr, SearchMobile, Offer, OfferReveal |
| vehicle-emi | vehicle-emi.mp4 | vehicle-emi.jpg | Asset |
| ekyc | ekyc.mp4 | ekyc.jpg | FaceKyc |
| mandate | mandate.mp4 | mandate.jpg | Mandate |
| esign | esign.mp4 | esign.jpg | Esign |
| docs-disbursal | docs-disbursal.mp4 | docs-disbursal.jpg | Docs, Disbursal |
| payouts-utr | payouts-utr.mp4 | payouts-utr.jpg | Payouts |
| portfolio-cases-rc | portfolio-cases-rc.mp4 | portfolio-cases-rc.jpg | Portfolio, Cases, RcPendency, QuickList |
| tainf | tainf.mp4 | tainf.jpg | TaInf |
| zippy-voice | zippy-voice.mp4 | zippy-voice.jpg | Home, Profile |

Recommended format for the real files: portrait 1080x1920 (or 720x1280), H.264 High, yuv420p,
`-movflags +faststart`, AAC audio; thumbnails 360x640 JPG (portrait; the Help grid crops them to the
centre, so keep the title in the middle band).

Only one thing may need a code edit: if a real video's length differs from the planned length,
update its `durationSec` in `src/tutorial/shortMap.ts` (it drives the "0:18" badges and the
"Watch a 18s how-to" copy). The screen → short map lives there too.

The videos are bundled with the app (Metro asset, `mp4` is in Expo's default `assetExts`), so they
play offline. Keep each short small (a few MB) — they add to the app download size.
