/**
 * v1.5.9-demo: Share and Download for a delivery video in the Option B player, on a real phone.
 *
 * Until v1.5.8 both buttons only showed a toast ("Shared." / "Saved to your phone."), so nothing happened on the
 * phone. The project has no expo-sharing / expo-media-library (no new packages), so:
 *  - Share opens the phone's own share sheet (React Native Share) with the post caption; Instagram, WhatsApp etc. are
 *    offered by Android. Attaching the MP4 itself needs expo-sharing (a content:// grant) and is not in this build, so
 *    the toast says that. A browser without a share sheet (web export) falls back to a demo toast.
 *  - Download, for a pre-rendered video bundled in the app (the Elisha video, Honda dealer), copies the bundled MP4 out
 *    of the APK (expo-asset → cache) into the app's own documents folder (expo-file-system), byte for byte. Saving to
 *    the Gallery needs expo-media-library (not in this build), so the toast says where it went. Template videos (drawn
 *    live on the phone; the MP4 is a server render) and the web export: a clear demo toast.
 * Any failure degrades to a clear toast; nothing fails silently. The ledger row is written by the caller on `ok`.
 */
import { Platform, Share } from 'react-native';
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { ELISHA_VIDEO_ASSET } from './elishaVideoAsset';

export interface ExportResult { ok: boolean; text: string; tone?: 'error' }

export async function shareDeliveryVideo(caption: string): Promise<ExportResult> {
  try {
    const r = await Share.share({ message: caption });
    if (r.action === Share.dismissedAction) return { ok: false, text: 'Share closed. Nothing was shared.' };
    return { ok: true, text: 'Caption shared. Logged against consent. (Demo: the MP4 attach needs expo-sharing.)' };
  } catch {
    // Web export without navigator.share (or a share sheet that failed to open).
    return { ok: true, text: 'Demo: share simulated (no share sheet here). Logged against consent.' };
  }
}

export async function downloadDeliveryVideo(a: { loanId: string; prerendered: boolean }): Promise<ExportResult> {
  if (Platform.OS === 'web') return { ok: true, text: 'Demo: download simulated in the browser. Logged against consent.' };
  if (!a.prerendered || ELISHA_VIDEO_ASSET == null) {
    return { ok: true, text: 'Demo: download simulated (the MP4 is the server render). Logged against consent.' };
  }
  try {
    const asset = await Asset.fromModule(ELISHA_VIDEO_ASSET).downloadAsync();
    if (!asset.localUri) throw new Error('no local copy');
    const dst = new File(Paths.document, `FIRSTgo-delivery-${a.loanId.replace(/[^A-Za-z0-9-]/g, '')}.mp4`);
    await new File(asset.localUri).copy(dst, { overwrite: true });
    return { ok: true, text: 'Video saved in FIRSTgo’s files. Logged against consent. (Demo: Gallery needs expo-media-library.)' };
  } catch {
    return { ok: false, text: 'Demo: could not copy the video on this phone. Use Share or Instagram instead.', tone: 'error' };
  }
}
