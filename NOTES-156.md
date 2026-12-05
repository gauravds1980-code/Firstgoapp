# v1.5.6-demo — senior-management DEMO MODE

Gaurav: "keep only journey and 4 tiles for dealer". This build shows only the loan journey and the 4 dealer Home tiles;
everything else is hidden. Base: photo-remove-154 (v1.5.4). versionName `1.5.6-demo`, versionCode 33, iOS build 33.

## The flag (one switch)

`src/config/phases.ts`

```ts
/** Senior-management demo build: only loan journey + 4 dealer Home tiles. Set false for the full app. */
export const DEMO_MODE = true;
```

Everything reads it through `src/config/demo.ts`:

- named booleans `DEMO_HIDE_TAINF`, `DEMO_HIDE_DELIVERY`, `DEMO_HIDE_MONEY_IN_FLIGHT`, `DEMO_HIDE_ALERTS`, `DEMO_HIDE_HELP`,
  `DEMO_HIDE_SCAN_QR`, `DEMO_HIDE_QUICK_LIST`, `DEMO_HIDE_UPGRADE_LEADS`, `DEMO_HIDE_COMING_SOON`, `DEMO_HIDE_DEV_PHASE`,
  `DEMO_HIDE_SUPPORT`, `DEMO_HIDE_BRANDING`, `DEMO_HIDE_CONNECTED_ACCOUNTS`, `DEMO_HIDE_HOME_EXTRAS`, … (`demoHidden(feature)`);
- `isDemoHiddenRoute(route)` + `DEMO_HIDDEN_ROUTES`;
- `demoGuardAction(action)` — the central navigation guard;
- `demoBlockedFeature(cmd, screen)` / `demoRewriteCommand` / `demoVisibleCandidates` — the voice rules;
- `DEMO_UNAVAILABLE_REPLY = "That isn't available in this demo."`.

Every helper takes the flag as its last parameter (default `DEMO_MODE`), so both states are unit-tested
(`src/voice/__tests__/demoMode.test.ts`, part of `npm run test:voice`). Hidden code is kept in the repo, flag-gated.

**Turn it off:** set `DEMO_MODE = false` in `src/config/phases.ts` (and put the version back). Every screen, route,
nudge and voice intent then behaves exactly as in v1.5.4: no route is unregistered, the router guard is not installed,
no voice command is blocked or rewritten, the web `?say=` hook is not installed. Checked: `tsc` passes and all
pre-existing voice tests pass with the flag off (the only failure is the deliberate "committed build is the demo build"
guard).

## Kept (works end to end)

- Dealer login + OTP.
- Home: header (bank lockup, Zippy dock, profile avatar), dealer name, the New loan hero with **Search by mobile**, and
  **Actions** = exactly the 2x2 tiles **Payouts, Portfolio, Cases done, RC pendency** (and their screens).
- Journey: Search by mobile → offer / offer reveal → asset (vehicle & EMI) → face KYC → UPI mandate → e-sign → docs →
  disbursal success.
- Voice / Zippy on for the journey and the 4 tile screens (payout statement, status questions, RC, journey steps,
  "what can I say", explain screen). Confirmations unchanged: payments / final submit need a spoken yes, destructive
  actions need Confirm.
- More (Profile): dealer card, dealer profile, settlement account, "Let Zippy act without asking", Talking to Zippy
  (talk mode, language, phone recognizer, spoken replies), Log out.

## Hidden in the demo (not rendered / not registered)

| # | What | Where |
|---|------|-------|
| 1 | 5th Home tile (Trade Advance / Inventory Funding / Get working capital) and TaInf route | `HomeScreen.tsx` tiles, `RootNavigator.tsx` |
| 2 | Delivery video flow: "Make delivery video" CTA + delivery card on Disbursal; DeliveryPhoto / DeliveryCreative / VideoPlayer / MyCreatives routes; pending-delivery-video nudge + delivery videos card on Home; photo/video consent at the customer OTP | `DisbursalScreen.tsx`, `HomeScreen.tsx`, `SearchMobileScreen.tsx`, `RootNavigator.tsx` |
| 3 | Festive videos, My creatives, offer videos, creative cards on Home | `HomeScreen.tsx`, `ProfileScreen.tsx`, `RootNavigator.tsx` |
| 4 | Upgrade leads card + route; cross-sell slot (was already never rendered in v1.5.4 — nothing left to show) | `HomeScreen.tsx`, `RootNavigator.tsx` |
| 5 | Coming-soon screens and labels: ComingSoon route ("Manage staff logins"), "Send self-serve link · Coming soon", the greyed "Fingerprint · Coming soon" KYC card + its FAQ | `ProfileScreen.tsx`, `SearchMobileScreen.tsx`, `FaceKycScreen.tsx`, `sectionHelp.ts`, `AssistantSheet.tsx` |
| 6 | Developer · rollout phase switch (+ the voice-server route line and Voice speed stats) | `ProfileScreen.tsx`, `VoiceSettingsPanel.tsx` |
| 7 | Money in flight: Home card, Zippy nudges, route, "Open money in flight" from a voice status answer, all MIF voice intents | `HomeScreen.tsx`, `StatusVoiceLayer.tsx`, `RootNavigator.tsx`, voice guard |
| 8 | Alerts: bell, unread-alert nudge, Alerts + AlertSettings routes, Notification settings row, alert voice intents | `HomeScreen.tsx`, `ProfileScreen.tsx`, `RootNavigator.tsx` |
| 9 | Help & tutorials (Home row, More row, Help + ShortsFeed routes, tutorial nudges, "Watch a how-to" / "All tutorials" in Zippy's sheet, Tutorial nudges switch), FAQs & support, Privacy & terms, Dealership branding, Scan QR (FAB, hero hint, "Scan Customer QR instead", empty-state buttons → Search by mobile), Quick list ("View all" on Loans, "View all applications" → **View cases done**) | `HomeScreen.tsx`, `ProfileScreen.tsx`, `AssistantSheet.tsx`, `tutorialStore.ts`, `SearchMobileScreen.tsx`, `CasesScreen.tsx`, `PayoutsScreen.tsx`, `DisbursalScreen.tsx` |
| 10 | Home extras that are not one of the 4 tiles: Today strip, Loans preview, the second Payouts block; Instagram "Connected accounts" in More | `HomeScreen.tsx`, `ProfileScreen.tsx` |

Docs step: the "Asset delivery photo" document stays (it is a journey requirement before releasing the vehicle) but is a
plain **Upload** like invoice and insurance, so it never opens the hidden delivery camera.

Home layout: with the FAB, the bottom fade, Today, Loans and Payouts gone, Home is header → dealer → New loan hero →
Actions 2x2, which fits above the fold on a 390x844 phone. The hero hint under Search by mobile reads
"Customer OTP consent · offer in seconds" (was "or tap Scan QR below"); Zippy's Home tip and FAQ point at Search by mobile.

## Navigation guard

- Hidden routes are **not registered** in the stack and have **no deep link** (`RootNavigator.tsx`).
- `UNSTABLE_router` on the stack runs `demoGuardAction`: any NAVIGATE / PUSH / REPLACE / POP_TO / JUMP_TO to a hidden
  route becomes a navigate to **Home**; a RESET holding a hidden route resets to Home. This catches screens,
  `navRef.navigate`, voice and state-driven redirects alike. Deep link `/money` on web lands on Home.

## Voice

One rule, consistently: a command for a hidden feature gets the short spoken + visible reply
**"That isn't available in this demo."** and stays on the current screen (no navigation).

- `useVoiceCommand.deliver` checks every command (server, Whisper, the phone's own parsers for money in flight,
  alerts, leads, delivery, coming-soon features, and the local catalogue matcher) with `demoBlockedFeature` before any
  other handling. Blocked: TA / INF (`OPEN_TA_INF`, `TA_REPAY`, `ENHANCE_TA_LIMIT`, drawdown), all MIF intents, alerts
  intents, leads intents, `DELIVERY_CREATIVE`, `FEATURE_COMING_SOON`, `OPEN_HELP`, `SCAN_QR` / `START_QR_JOURNEY`, and any
  navigate to a hidden route. Kept on its screen: `RAISE_QUERY` on Payouts (= the payout query).
- "photo lo" on Docs becomes the catalogue's `TAKE_DELIVERY_PHOTO` (Docs, still needs Confirm) and uploads the doc.
- `applyCommand.planCommand` / `canNavigate` never target a hidden route (Confirm card shows the same reply).
- Did-you-mean chips (`VoicePreviewSheet`) and Whisper's "Did you mean …?" / toast alternative never offer a hidden
  feature. "What can I say" examples were already journey-only; tips / FAQs no longer mention Scan QR, Loans on Home or
  fingerprint "coming soon".
- Web only, demo only: `/?say=<command>` types one command into the real voice router after sign-in (used for the
  screenshot; the web build has no microphone).

## Alerts decision

**Hidden entirely, bell included.** The Alerts inbox is not part of the loan journey or the 4 tiles; its rows deep-link
into Money in flight and payout lines (Money in flight is hidden), and the bell's unread badge would invite a tap that
leads nowhere useful in a demo. Removing the bell also removes the unread-alert Zippy nudge, Notification settings and
the alert voice intents, so there is no half-feature left.

## Screenshots (web static export, 390x844, DEMO on)

`/workspace/demo-mode-156/`: `01-home.png`, `02-more.png`, `03-disbursal-success.png`, `04-voice-hidden-route.png`
(typed "open money in flight" through the real voice router via `?say=`; Zippy replies "That isn't available in this
demo." and Home stays).
