# Feature 8 — Pre-approved upgrade leads (mock data)

Spec: `dealer-research/designs/08-preapproved-upgrade-leads.md` (approved by Gaurav, 29 Nov 2026). Library: `00-design-library.md` §9.

- `src/services/upgradeLeads.ts` (pure, tested): per-login feed (1111 table from spec §f; Hero / 2222 / 3333 seeds),
  consent states (Ready / Awaiting / Contacted / Converted / Expired / Blocked), masking (`••••••1116`; locked leads have
  no name or mobile in any view), search limited to unlocked leads, chip counts (All excludes Blocked), Home hero,
  share caption (amount, tenure, EMI, rate, fee line, consent ref), Hinglish spoken lines.
- Library: `ConsentPill`, `LeadRow`, `LeadSheet`, `ConsentRequestSheet`; `consentTone` (Pill tones only), `leadWell` =
  `colors.tileTeal`, Phosphor `leads` (UserPlus). No new hex values.
- `UpgradeLeads` route (`boom://leads`): SearchBar, chips, rows, LeadSheet (Ready: Share offer / Call / Start loan →
  Scan QR; Awaiting: Send consent request), ConsentRequestSheet (no Confirm; voice `proceed` sends). Dev-only tester
  controls: "customer approved" (Awaiting, after a request) and "customer withdrew consent" (Ready).
- Home: `HomeSummaryCard` "Upgrade leads" after Money in flight (or after Today), Ready rows first.
- Voice (`src/voice/leadsVoice.ts`, phone-side like features 1–3): SHOW_UPGRADE_LEADS, SHOW_READY_LEADS,
  SEND_CONSENT_REQUEST, OPEN_LEAD. Locked or unknown names all get "Us lead ka naam consent ke baad hi dikhega."
- Not done here: `ConsentAtOtp` (still reserved; Start loan opens the existing Scan QR / Search mobile journey), the
  server catalogue (`commands.md`) and Piper reply clips, version bump (left for the merge).
