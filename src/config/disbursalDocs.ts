/**
 * The three loan documents on the Docs step (invoice, insurance, asset delivery photo). Pure (no React Native):
 * unit-tested in Node (voice/__tests__/docPhoto1514.test.ts, loanFlowNoVideo1513.test.ts).
 *
 * v1.5.13 (Gaurav: "let the make video functionality not come in loan on-boarding flow let it be separate from loan
 * onboarding"): the asset delivery photo stopped opening DeliveryPhoto / the delivery video flow.
 * v1.5.14 (Gaurav, 10 Dec: "restore the live camera capture ... photo only"), demo AND full app: the asset delivery photo
 * is a LIVE camera photo again, on the loan's own document camera (route `DocPhoto`, LivePhotoCapture in `doc` mode):
 * back camera, guide frame, stamp strip, shutter, Retake / Use photo. Photo only: no video, no consent, never
 * DeliveryCreative / VideoPlayer. Use photo marks the row done and goes back to Docs. Invoice and Insurance stay plain
 * mock uploads (`disbursal.uploadDisbursalDoc`).
 */
import type { DisbursalDocType } from '../services/types';

export interface DisbursalDoc { key: DisbursalDocType; title: string; sub: string; icon: string }

export const DISBURSAL_DOCS: readonly DisbursalDoc[] = [
  { key: 'invoice', title: 'Invoice', sub: 'Vehicle tax invoice', icon: 'receipt-text-outline' },
  { key: 'insurance', title: 'Insurance', sub: 'Valid policy with IDFC FIRST hypothecation', icon: 'shield-check-outline' },
  { key: 'deliveryPhoto', title: 'Asset delivery photo', sub: 'Live photo: customer with the vehicle', icon: 'camera-outline' },
];

/** What tapping a document row does: Invoice / Insurance upload; the delivery photo opens the document camera. */
export type DocAction = 'upload' | 'camera';
export const docAction = (key: DisbursalDocType): DocAction => (key === 'deliveryPhoto' ? 'camera' : 'upload');
/** The route the delivery photo row (and the voice "photo lo" / "take delivery photo" on Docs) opens. A loan step. */
export const DOC_PHOTO_ROUTE = 'DocPhoto' as const;
/** The row's trailing control: the upload tray icon + "Upload" (a11y "Tap to upload"). */
export const DOC_UPLOAD = { icon: 'tray-arrow-up', label: 'Upload', a11y: 'Tap to upload' } as const;
/** The delivery photo row's trailing control (as before v1.5.13): camera icon + "Take photo". */
export const DOC_TAKE = { icon: 'camera', label: 'Take photo', a11y: 'Tap to take the live photo' } as const;
export const docControl = (key: DisbursalDocType) => (docAction(key) === 'camera' ? DOC_TAKE : DOC_UPLOAD);
/** The neutral label the document camera shows where the video camera shows its consent pill (no consent concepts). */
export const DOC_PHOTO_LABEL = 'Loan document photo';
