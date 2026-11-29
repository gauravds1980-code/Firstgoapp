import type { Creative } from './creatives';
import type { FestiveCreative, FestiveDealer } from './festive';
import { festiveAsCreative } from './festiveLibrary';
import { creativeTitle, displayName, headline, TEMPLATE, type DeliveryCreative, type DeliveryState } from './deliveryCreatives';

/**
 * v1.5.0 Feature 12 × Feature 4: a delivery creative as a library `Creative` (kind `delivery`), so My creatives, the
 * Home Creatives card and the shared §7 components (CreativeCard, MyCreativesList, InstagramPublishSheet) show offer,
 * festive and delivery creatives in one list. The delivery store stays the source of truth (consent gate, ledger);
 * this is a read-only view. A video and a banner of one loan count as one Make job.
 */
export function deliveryAsCreative(s: DeliveryState, c: DeliveryCreative): Creative {
  const f = s.files[c.loanId];
  const level = c.status === 'blocked' ? 'initial' : c.nameLevel;
  const name = f ? displayName(f.applicant, level) : null;
  return {
    id: c.id,
    jobId: `DLV-${c.loanId}`,
    kind: 'delivery',
    format: c.format,
    title: creativeTitle(s, c),
    createdOn: (c.readyAt ?? c.createdAt).slice(0, 10),
    status: c.status,
    blockedReason: c.blocked,
    templateId: TEMPLATE.id,
    templateVersion: TEMPLATE.version,
    vehicles: [],
    showEmi: false,
    headline: f ? headline(name, f.vehicle) : '',
    offerLine: '',
    subText: '',
    visualId: 'VIS-NONE',
    voice: 'hinglish',
    dealerName: s.dealer.name,
    dealerPlace: s.dealer.place,
    customer: name ?? undefined,
    postedUrl: c.status === 'posted' && s.dealer.instagram.handle ? `https://www.instagram.com/${s.dealer.instagram.handle.replace(/^@/, '')}/` : undefined,
  };
}

/**
 * One creatives list, newest first: feature 4's offer creatives, feature 7's festive creatives (festive store) and
 * feature 12's delivery creatives (delivery store). Feature 4's own `festive` / `delivery` seed rows were placeholders
 * for those features and are dropped here.
 */
export function mergedCreatives(library: readonly Creative[], s: DeliveryState, festive?: { creatives: readonly FestiveCreative[]; dealer: FestiveDealer }): Creative[] {
  const rows = [
    ...library.filter((c) => c.kind === 'offer'),
    ...(festive ? festive.creatives.map((c) => festiveAsCreative(c, festive.dealer)) : []),
    ...s.creatives.map((c) => deliveryAsCreative(s, c)),
  ];
  return rows.map((c, i) => ({ c, i })).sort((a, b) => (b.c.createdOn < a.c.createdOn ? -1 : b.c.createdOn > a.c.createdOn ? 1 : a.i - b.i)).map((x) => x.c);
}

export const isDeliveryCreativeId = (s: DeliveryState, id: string | undefined): boolean => !!id && s.creatives.some((c) => c.id === id);
