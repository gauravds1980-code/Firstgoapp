/**
 * The three loan documents on the Docs step (invoice, insurance, asset delivery photo). Pure (no React Native):
 * unit-tested in Node (voice/__tests__/loanFlowNoVideo1513.test.ts).
 *
 * v1.5.13 (Gaurav: "let the make video functionality not come in loan on-boarding flow let it be separate from loan
 * onboarding"), demo AND full app: the asset delivery photo is a plain document upload like Invoice and Insurance (the
 * same mock `disbursal.uploadDisbursalDoc`). It never opens DeliveryPhoto / the live delivery camera / the video flow.
 * The row stays: it is a loan document ("Don't release the vehicle yet: upload invoice, insurance and delivery photo").
 */
import type { DisbursalDocType } from '../services/types';

export interface DisbursalDoc { key: DisbursalDocType; title: string; sub: string; icon: string }

export const DISBURSAL_DOCS: readonly DisbursalDoc[] = [
  { key: 'invoice', title: 'Invoice', sub: 'Vehicle tax invoice', icon: 'receipt-text-outline' },
  { key: 'insurance', title: 'Insurance', sub: 'Valid policy with IDFC FIRST hypothecation', icon: 'shield-check-outline' },
  { key: 'deliveryPhoto', title: 'Asset delivery photo', sub: 'Photo: customer with the vehicle', icon: 'image-outline' },
];

/** What tapping a document row does: every row (the delivery photo included) is a plain upload. */
export type DocAction = 'upload';
export const docAction = (_key: DisbursalDocType): DocAction => 'upload';
/** The row's trailing control: the upload tray icon + "Upload" (a11y "Tap to upload"), the same for all three. */
export const DOC_UPLOAD = { icon: 'tray-arrow-up', label: 'Upload', a11y: 'Tap to upload' } as const;
