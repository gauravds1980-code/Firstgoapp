# v1.5.3 — Hero v5 dynamic delivery template, post-disbursal video step, layout B player

Builds on v1.5.2 (f4a7343). versionName 1.5.3, versionCode 30, iOS buildNumber 30.

Local branch `hero-template-153` (not pushed with this build).

## Hero v5 delivery-video template
- For Hero vehicles only (make matching Hero / Hero MotoCorp), the delivery VIDEO uses the v5 ride template
  instead of the class-C photo card. Other brands, and Hero banners / posters, keep the existing DeliveryFrame.
- Multi-brand dealers are decided per vehicle (a Hero Splendor+ gets the ride; a Honda Activa stays on the card).
- The app bundles a compressed, clean ride clip (inner window only, no baked dealer or customer text; each base
  clip is under 6 MB) and draws the chrome plus dynamic lines in React Native:
  - Script: "Congratulations on your new {model}!"
  - Ticker: "{name} · CONGRATULATIONS ON YOUR NEW HERO {MODEL}" (name at the creative's name level, default first + initial)
  - Footer: dealer name, place, phone, and the Hero mark
  - Opening line (0.45–4.2 s) with the customer's first name and model
  - End card (11.6–14.5 s): a framed live delivery photo with "Congratulations {name}." only when consent is
    active and a photo is on file; otherwise the congratulations card alone. The photo is never composited into
    the rear-view mirror (the mirror is the original footage).
- Native plays the bundled MP4; web streams `/delivery/*.mp4` so the JS bundle stays small.

## Post-disbursal and asset-delivery flow
- After a successful disbursal, if the customer consented and no video has been made, the primary CTA is
  "Make delivery video" (to the live photo step, or to Check delivery creative if a photo is already on file).
  "Start next loan" is secondary. No make-video CTA when consent was declined or withdrawn.
- Home shows a nudge for disbursed / pending cases with active consent and no video yet.
- Opening DeliveryPhoto with a loan id now still creates the delivery file (the prefilled path).
- The "Demo: customer withdraws consent" button is removed from the player. Withdrawal logic remains for a
  real, bank-originated withdraw.

## DeliveryPlayer layout B
- The video fills most of the screen. Header: close, title, a green Consent chip (tap for date/time, name-shown
  rule, no loan details, and the post/share/download note), and the status pill.
- Thin play strip, then a 3-column bottom bar: Instagram (gold, still Post to Instagram), Share, Download.
  No footer caption and no three consent pills under the video.
- The dealer posting acknowledgement is asked once in a sheet, not as a checkbox on the main screen.
- The voice CTA remains "Post to Instagram". The mic sits above the action bar, not over the buttons.

## Polish (this release)
- A mid-ride poster is shown in the window until the first video frame is painted, so the window is never a
  black hole when the player opens.
- Long model names (HF Deluxe, Super Splendor, Splendor+ XTEC, Glamour Xtec) shrink and, on the script line,
  wrap to two lines so the text is not cut off. The ticker shrinks, and scrolls only if it still cannot fit.
- Zippy's floating orb is hidden on the delivery player so it does not cover the play strip, the action bar,
  or the mic. The voice mic is unchanged.

## Still as in v1.5.2
- Offer creatives and Festive videos stay hidden behind `FEATURES = { creatives: false, festive: false }`.
  To re-enable, set the flag(s) back to true in `src/config/phases.ts`.
- Delivery videos and Upgrade leads stay live.

## Known
- `matcher is fast` (p95 < 5 ms) is timing-sensitive and can fail on this machine under load.
- Same as v1.5.2: in delivery, the spoken "yes" inside the publish sheet still isn't supported. "post karo"
  still opens the sheet.
