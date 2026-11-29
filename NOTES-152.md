# v1.5.2 — Offer creatives and Festive videos hidden; declutter and crisper text

Builds on v1.5.1 (4a70cba). versionName 1.5.2, versionCode 29, iOS buildNumber 29.

## Hidden features (code kept)
- Offer creatives (feature 4) and Festive videos (feature 7) are switched off with
  `FEATURES = { creatives: false, festive: false }` in `src/config/phases.ts`.
- No code was deleted. Screens, stores, components and assets are still there. Only the entry points are hidden:
  - The Home card has no Make offer video / Festive videos buttons and no festive nudges.
  - My creatives shows delivery videos only, under the title Delivery videos.
  - Profile / Branding links are relabelled.
  - The offer / festive promo alert switches are hidden.
  - Zippy tips follow the flags.
- Routes `OfferVideo`, `FestiveVideos`, `FestiveCustomise`, `FestivePlayer` and the offer player render `FeatureOff`
  (Back / Home), so old deep links never crash.
- Voice: offer / festive phrases, and server commands that target those screens, reply "coming soon" and do not
  navigate (`src/voice/hiddenFeatures.ts`, tests in `src/voice/__tests__/hiddenFeatures.test.ts`).
- **To re-enable:** set `creatives` and/or `festive` back to `true` in `FEATURES` (`src/config/phases.ts`) and rebuild.
  Nothing else is needed.

## Still live
- Delivery videos (feature 12) and Upgrade leads (feature 8) are not behind these flags.
- The Home Creatives card is now a Delivery videos card.

## Declutter and crisper text
- Filter chips: one chip row that scrolls sideways (MIF, Payouts, Leads, Alerts, Portfolio) instead of 2–3 wrapped
  rows. Chips are 44 dp tall. The date bar runs to the screen edges.
- InFlightRow / LeadRow: the amount sits on the name line and the pills sit on one line under the text, so vehicle /
  LAN and lead titles are no longer cut off.
- Home: one section header style (h3 + label link) for Today / MIF / Delivery videos / Leads / Loans / Actions /
  Payouts. Summary hero is 20 px. Separators are even. The ready banner is no longer repeated as a preview row.
- Overline token: 12 px / 0.6 tracking (was 11 px / 1.2).
- Cases: the extra Disbursed pill is gone and dates use a non-breaking space.
- Profile: one grouped list.
- Payouts: the disabled PDF button is now one quiet "coming soon" line.
- StatCard label wraps to 2 lines.
- Search: helper text no longer at 0.6 opacity.
- VideoActionBar: Download MP4 fits on one line.
- CreativePreview: real Inter weight files and whole-pixel sizes (no faux bold, no sub-pixel text).

## Known
- `matcher is fast` (p95 < 5 ms) is timing-sensitive and can fail on this machine under load.
- Same as v1.5.1: in delivery, the spoken "yes" inside the publish sheet still isn't supported. "post karo" still
  opens the sheet.
