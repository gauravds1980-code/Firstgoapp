# v1.5.1 — Features 8, 12 and 7 merged onto feature 4 (mock data)

Merges, in order: `feat-08` (Pre-approved upgrade leads), `feat-12` (Delivery celebration videos), `feat-07` (Festive
videos). All three branched from v1.4.9, before feature 4 (v1.5.0, offer creatives).

## Shared video suite = feature 4's components
- Features 12 and 7 each shipped their own minimal BrandLockup, DisclosureStrip, CreativeCard, MyCreativesList,
  VideoActionBar, InstagramPublishSheet, PrintExportSheet, HeroVehiclePair, MarketingTextField and VehiclePicker. Those
  copies were dropped; feature 4's full components are the only ones.
- Small optional props were added to feature 4's components for the other features: `VideoActionBar.busy`,
  `PrintExportSheet.sizeGate` / `checkLine` (delivery: live-photo 300 dpi gate; festive: its image gate),
  `InstagramPublishSheet.caption` (the delivery caption). `videoBlockedReason` / `BLOCKED_COPY` gained
  `BRAND_NOT_IN_STOCK` and `DEALER_NAME_MISSING` (delivery).
- Adapters: `services/deliveryLibrary.ts` (delivery creative → library `Creative`, `mergedCreatives`) and
  `services/festiveLibrary.ts` (festive models as catalogue models by official image, paper ids, lockup dealer,
  festive creative → library `Creative`). The feature stores stay the source of truth.
- Feature 12's template drawing is `DeliveryFrame` / `deliverySceneAt` (feature 4 owns `CreativeFrame` / `sceneAt`);
  its lockups are drawn with feature 4's BrandLockup. Feature 7's theme object is `festiveChrome`; its duplicate
  `creative` palette, status tones, brand-asset map and demo images were removed (feature 4's `vehicleImages.ts`).

## One creatives list
- My creatives and the Home Creatives card show offer (feature 4), festive (feature 7) and delivery (feature 12)
  creatives newest first. Feature 4's festive / delivery seed rows were placeholders and are not shown.
- `VideoPlayer` (`boom://videos/:id?`): a delivery id, no id, or "Ramesh ka video" renders the delivery player (consent
  gate + ledger); other ids render feature 4's player. Festive rows open `FestivePlayer`.
- Home: Creatives (with Ready for {festival} / next-festival rows and a Festive videos button), then Upgrade leads.
- Routes, deep links, short map, assistant contexts and voice (leads + delivery on-device parsers) all coexist.

## Known
- Delivery: the spoken "yes" inside the publish sheet was not carried over (feature 4's sheet posts on tap); "post karo"
  still opens it.
- `matcher is fast` (p95 < 5 ms) is timing-sensitive; it fails on this machine under load at the v1.5.0 base as well.
