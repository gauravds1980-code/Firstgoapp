# v1.5.0 — Feature 4: Offer creatives (mock data)

Spec: `/workspace/dealer-research/designs/04-offer-emi-videos.md`; components and tokens from `00-design-library.md` §1 and §7 only.

## What is built
- **Service** `src/services/creatives.ts` (pure, tested): brand scope per login (`authorisedBrands`), `heroModels` config and demo
  vehicle-image registry ("Image coming soon" where none), scheme feed, representative loan + EMI via `emi()`, per-vehicle
  disclosure / `DISC-G-1`, screening (MarketingTextField rules, `OTHER_BRAND`, "Hero Activa", model not shown, Devanagari digits),
  scripted prompt-to-template stand-in + output screening, offer-end caps, 10 starters (lucky draw hidden), badge validation,
  My creatives seeds, kill switch (`effectiveStatus`), Home summary, caption with locked lines, print resolution gate, job key.
- **State** `src/state/creativesStore.ts`: made creatives, posted patches, append-only ledger (viewed / rendered / posted /
  shared / downloaded), acknowledgements per template version, Instagram state, demo no-name switch, mock render queue.
- **Library** (`src/components/library/`): BrandLockup, DisclosureStrip, CreativeFrame (ST-RAW template drawing: 5 scenes + 4:5
  banner + safe zone), VisualPicker, MarketingTextField, PromptComposer, BrandPicker, HeroVehiclePair, VehiclePicker,
  TemplateGallery, OfferBadgeField, CreativeCard, MyCreativesList, VideoActionBar, InstagramPublishSheet, InstagramConnectRow,
  PrintExportSheet. Theme: `creative` palette (tokens.ts), `creativeTone` / `creativeFrameTone` / video status tones (aliases only).
- **Screens / routes**: OfferVideo (`boom://videos/offer`, 3 steps + making state, auto-advance to the player), MyCreatives
  (`boom://creatives`), VideoPlayer (`boom://videos/:id`), DealerBranding (`boom://profile/branding`). Home Creatives card
  (1111: "2 ready to post · 1 blocked"), Profile rows + Connected accounts (Instagram).

## Demo limits (honest)
- No server render: the "video" is the template drawn live on the phone, stepping through the 5 scenes over 20 s; no audio.
- Download, print files and Instagram publishing are simulated (toast + ledger row). Share uses React Native `Share` with the
  caption text (expo-sharing / expo-media-library / expo-web-browser need a new native build; not added).
- Prompt generation is a deterministic scripted stand-in for the server model (same JSON contract, never sees rates).
- Tata (3333) has no approved vehicle image → brand shows "Images coming soon" and Next is disabled (by the real-images rule).
- Demo OEM images are web-size: Honda / Maruti fail every print size, Hero passes A5 only (resolution gate working as designed).
- Not built in this pass: voice intents (server catalogue), used-vehicle stock path, Customise / slot swapper, push and the
  "new scheme video" promotional alert, logo upload.
