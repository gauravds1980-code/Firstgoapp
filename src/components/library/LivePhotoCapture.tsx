import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, View } from 'react-native';
import { useIsFocused, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button, GlassBox, Icon, IconName, Pill, PillTone, PressableScale, Text } from '../ui';
import { HeaderDockSlot } from '../assistant/HeaderDockSlot';
import { useVoiceMicHidden } from '../../voice/VoiceMic';
import { creativeChrome, darkSurface } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';
import { DEMO_DELIVERY_ENTRY, DEMO_GLASS, demoCameraFallback } from '../../config/demo';
import { FrostSurface, GlassSurface } from '../Glass';
import { reportFooterHeight } from '../assistant/zippySection';

export interface CapturedPhoto { uri?: string; width: number; height: number; capturedAtMs: number }
export type CaptureVoice = { kind: 'shoot' | 'retake' | 'use'; at: number } | null;

/** Demo stand-in size when there is no camera (web / simulator): a 12 MP frame. */
const PLACEHOLDER = { width: 4000, height: 3000 };

/**
 * Design library §7 `LivePhotoCapture`: full-screen back camera on ink. Close (scrim disc), consent Pill, guidance, a
 * dashed guide with an inner gold "keep inside" frame (survives the 9:16, 4:5 and paper crops), the stamp strip (time,
 * place, accuracy on a scrim panel) and a 72 dp gold shutter. **No gallery, no import, no upload** — the shutter only.
 * After the shot: Retake (secondary) / Use photo (gold); pressing Use photo is the dealer's confirmation that everyone
 * in it is the customer or agreed. The creative copy is taken without EXIF (no location); the stamp is loan-file only.
 */
export function LivePhotoCapture({ consent, stampPlace, icon, onUse, onClose, voice, onPhase, mode = 'delivery', simulate }: {
  consent: { label: string; tone: PillTone }; stampPlace: string; icon: IconName;
  onUse: (p: CapturedPhoto) => void; onClose: () => void; voice?: CaptureVoice; onPhase?: (p: 'live' | 'review') => void;
  /**
   * v1.5.14: `doc` = the loan's own Docs "Asset delivery photo" (DocPhoto): photo only, the copy says nothing about
   * consent / video / banner, and the video flow's "Use demo photo" pill is not drawn. `delivery` = the video camera.
   */
  mode?: 'delivery' | 'doc';
  /** v1.5.14 demo (demoDocPhotoSimulate): a full-width "Simulate photo" Button, live view and camera-off card → the review. */
  simulate?: { label: string } | null;
}) {
  const doc = mode === 'doc';
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const routeName = useRoute().name;
  useVoiceMicHidden(false);
  const [perm, requestPerm] = useCameraPermissions();
  const [camErr, setCamErr] = useState<string | null>(null);
  const [shot, setShot] = useState<CapturedPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const cam = useRef<CameraView>(null);
  const asked = useRef(false);
  const web = Platform.OS === 'web';
  const granted = !!perm?.granted;
  const denied = !!perm && !granted && (perm.status === 'denied' || !perm.canAskAgain);
  // v1.5.9-demo: "Use demo photo" when the phone's camera is off / denied (demo build only) → the stand-in frame.
  const [noCam, setNoCam] = useState(false);
  const placeholder = web || !!camErr || noCam;
  const needsPermission = !web && !noCam && !!perm && !granted;

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (web || !perm || perm.granted || asked.current) return;
    if (perm.canAskAgain && perm.status === 'undetermined') { asked.current = true; void requestPerm(); }
  }, [web, perm, requestPerm]);

  const shoot = async () => {
    if (busy || shot || needsPermission) return;
    setBusy(true);
    const at = Date.now();
    try {
      if (!placeholder && cam.current) {
        const p = await cam.current.takePictureAsync({ quality: 1, exif: false });
        setShot({ uri: p.uri, width: p.width, height: p.height, capturedAtMs: at });
      } else setShot({ ...PLACEHOLDER, capturedAtMs: at });
    } catch {
      setShot({ ...PLACEHOLDER, capturedAtMs: at });
    } finally { setBusy(false); }
  };
  const retake = () => setShot(null);
  // v1.5.14 demo: the stand-in frame straight to the Retake / Use photo review (works with no camera / camera denied).
  const simulateShot = () => { if (busy) return; setNoCam(true); setShot({ ...PLACEHOLDER, capturedAtMs: Date.now() }); };
  const use = () => { if (shot) onUse(shot); };
  useEffect(() => { onPhase?.(shot ? 'review' : 'live'); }, [shot]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastVoice = useRef(0);
  useEffect(() => {
    if (!voice || voice.at === lastVoice.current) return;
    lastVoice.current = voice.at;
    if (voice.kind === 'shoot') void shoot(); else if (voice.kind === 'retake') retake(); else use();
  }, [voice]); // eslint-disable-line react-hooks/exhaustive-deps

  const stampTime = (() => {
    const d = new Date(shot?.capturedAtMs ?? now);
    const h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0');
    return `${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]} ${d.getFullYear()} · ${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
  })();

  return (
    <View style={{ flex: 1, backgroundColor: darkSurface.bg }}>
      {!web && granted && focused && !camErr && !shot && (
        <CameraView ref={cam} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} facing="back"
          onMountError={(e) => setCamErr(e.message || 'Camera could not start.')} accessibilityLabel="Back camera preview" />
      )}
      {shot?.uri ? <Image source={{ uri: shot.uri }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" accessibilityLabel="Photo just taken" /> : null}
      {(placeholder && !needsPermission) || (shot && !shot.uri) ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="account" size={110} color={creativeChrome.photoGlyph} />
          <Icon name={icon} size={150} color={creativeChrome.photoGlyph} style={{ marginTop: -40 }} />
        </View>
      ) : null}

      <View style={{ paddingTop: insets.top + space.xs, paddingHorizontal: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        {/* v1.5.13-demo: close disc and stamp panel on 'dark' glass (ink body ≥ 0.95 alpha: white stays ≥ 4.5:1 over any camera frame). */}
        <PressableScale glass="dark" onPress={onClose} accessibilityRole="button" accessibilityLabel="Close camera"
          style={{ width: touch.min, height: touch.min, borderRadius: touch.min / 2, backgroundColor: darkSurface.panel, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={26} color={darkSurface.fg} />
        </PressableScale>
        <View style={{ flex: 1, alignItems: 'flex-end' }}><Pill label={consent.label} tone={consent.tone} /></View>
        <HeaderDockSlot />
      </View>

      {needsPermission ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: space.lg }}>
          <GlassBox kind="frost" style={{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.lg, gap: space.sm, alignItems: 'center' }} accessibilityRole="alert">
            <Icon name="camera-off-outline" size={36} color={colors.primary} />
            <Text variant="h3" style={{ textAlign: 'center' }}>{denied ? 'Camera access is off' : 'Allow camera for the delivery photo'}</Text>
            <Text variant="body" color={colors.textSecondary} style={{ textAlign: 'center' }}>
              The delivery photo is taken live with the back camera. Until then the Documents row stays incomplete.
            </Text>
            {denied && <Button label="Open settings" icon="cog-outline" onPress={() => { Linking.openSettings().catch(() => {}); }} style={{ alignSelf: 'stretch' }} />}
            <Button label={denied ? 'Try again' : 'Allow camera'} variant={denied ? 'secondary' : 'primary'} icon="camera" onPress={() => { void requestPerm(); }} style={{ alignSelf: 'stretch' }} />
            {simulate ? (
              <Button label={simulate.label} icon="image-outline" variant="secondary" onPress={simulateShot} style={{ alignSelf: 'stretch' }}
                accessibilityHint="Uses a stand-in photo for the demo" />
            ) : demoCameraFallback() && !doc ? (
              DEMO_GLASS.controls ? <DemoPhotoPill onPress={() => setNoCam(true)} light /> : (
              <PressableScale onPress={() => setNoCam(true)} accessibilityRole="button" accessibilityLabel="Use demo photo"
                style={{ minHeight: touch.min, justifyContent: 'center', paddingHorizontal: space.md }}>
                <Text variant="caption" color={colors.textSecondary} style={{ textDecorationLine: 'underline' }}>Use demo photo</Text>
              </PressableScale>
              )
            ) : null}
          </GlassBox>
        </View>
      ) : !web && !perm ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={darkSurface.fg} accessibilityLabel="Checking camera permission" /></View>
      ) : (
        <>
          <View style={{ alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.sm, gap: 2 }}>
            <Text variant="h3" color={darkSurface.fg} style={{ textAlign: 'center' }}>{shot ? 'Check the photo' : 'Customer with the vehicle'}</Text>
            <Text variant="caption" color={darkSurface.fg} style={{ textAlign: 'center' }}>
              {doc ? (shot ? 'Retake if it is dark or blurred.' : 'Keep the customer and the vehicle inside the yellow frame.')
                : shot ? 'Retake if it is dark, blurred or someone did not agree.' : 'Keep both inside the yellow frame so video, banner and poster all fit.'}
            </Text>
          </View>
          <View style={{ flex: 1, padding: space.xl, justifyContent: 'center' }} pointerEvents="none">
            {!shot && (
              <View style={{ flex: 1, maxHeight: 420, borderWidth: 2, borderStyle: 'dashed', borderColor: darkSurface.guide, borderRadius: radius.lg, padding: space.lg }}>
                <View style={{ flex: 1, borderWidth: 2, borderStyle: 'dashed', borderColor: darkSurface.guideInner, borderRadius: radius.md }} />
              </View>
            )}
          </View>
          {/* v1.5.14 audit: the stamp + shutter / Retake / Use photo / Simulate block is this screen's sticky footer, so the
              voice mic (micDock) floats above it instead of covering "Use photo" / "Simulate photo". */}
          <View onLayout={(e) => reportFooterHeight(routeName, e.nativeEvent.layout.height)}>
          <GlassBox kind="dark" style={{ marginHorizontal: space.md, backgroundColor: darkSurface.panel, borderRadius: radius.md, padding: space.sm, flexDirection: 'row', gap: space.sm }}
            accessible accessibilityLabel={`${stampTime}. ${stampPlace}`}>
            <Icon name="map-marker" size={22} color={darkSurface.fg} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" color={darkSurface.fg}>{stampTime}</Text>
              <Text variant="caption" color={darkSurface.fg}>{stampPlace}</Text>
            </View>
          </GlassBox>
          <View style={{ paddingHorizontal: space.md, paddingTop: space.md, paddingBottom: Math.max(insets.bottom, space.md), gap: space.sm, alignItems: 'center' }}>
            {shot ? (
              <>
                <View style={{ flexDirection: 'row', gap: space.xs, alignSelf: 'stretch' }}>
                  <Button label="Retake" icon="camera-retake" variant="secondary" onPress={retake} style={{ flex: 1 }} />
                  <Button label="Use photo" icon="check" onPress={use} style={{ flex: 1 }} />
                </View>
                <Text variant="caption" color={darkSurface.fg} style={{ textAlign: 'center' }}>{doc ? 'The photo goes to the loan file as the asset delivery proof.' : 'By using this photo you confirm everyone in it is the customer or has agreed.'}</Text>
              </>
            ) : (
              <>
                {DEMO_GLASS.controls ? (
                  // v1.5.12-demo: the gold shutter as gold glass (same 72dp disc, white ring as the rim).
                  <PressableScale onPress={shoot} disabled={busy} accessibilityRole="button" accessibilityLabel="Take photo" style={{ borderRadius: touch.heroCta / 2 }}>
                    <GlassSurface width={touch.heroCta} height={touch.heroCta} radius={touch.heroCta / 2} tint={colors.cta} rimWidth={4} rimColor={darkSurface.shutterRing}
                      contentStyle={{ alignItems: 'center', justifyContent: 'center' }}>
                      {busy ? <ActivityIndicator color={colors.onCta} /> : null}
                    </GlassSurface>
                  </PressableScale>
                ) : (
                <PressableScale onPress={shoot} disabled={busy} accessibilityRole="button" accessibilityLabel="Take photo"
                  style={{ width: touch.heroCta, height: touch.heroCta, borderRadius: touch.heroCta / 2, backgroundColor: darkSurface.shutter, borderWidth: 4, borderColor: darkSurface.shutterRing, alignItems: 'center', justifyContent: 'center' }}>
                  {busy ? <ActivityIndicator color={colors.onCta} /> : null}
                </PressableScale>
                )}
                <Text variant="caption" color={darkSurface.fg}>{placeholder ? 'Camera preview not available here: a placeholder photo is used.' : 'Say “photo lo” or tap the button'}</Text>
                {/* v1.5.12-demo: presenters may not want to shoot: the stand-in photo is offered even when the camera works. */}
                {/* v1.5.14 demo: the document camera's "Simulate photo" (visible whether the camera works or not). */}
                {simulate ? <Button label={simulate.label} icon="image-outline" variant="secondary" onPress={simulateShot} style={{ alignSelf: 'stretch' }}
                  accessibilityHint="Uses a stand-in photo for the demo" /> : null}
                {DEMO_DELIVERY_ENTRY.demoPhoto && !doc ? <DemoPhotoPill onPress={() => { if (!busy) setShot({ ...PLACEHOLDER, capturedAtMs: Date.now() }); }} /> : null}
              </>
            )}
          </View>
          </View>
        </>
      )}
    </View>
  );
}

/** v1.5.12-demo "Use demo photo": a frost glass pill (on the ink camera or on the white permission card). */
function DemoPhotoPill({ onPress, light }: { onPress: () => void; light?: boolean }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel="Use demo photo" hitSlop={{ top: 4, bottom: 4 }}
      style={{ minHeight: touch.min, justifyContent: 'center', borderRadius: radius.pill }}>
      <FrostSurface radius={radius.pill} rim={light ? 'light' : 'dark'} shadow={light ? 'none' : 'card'} sheen
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, paddingVertical: space.xs }}>
        <Icon name="image-outline" size={18} color={colors.primary} />
        <Text variant="label" color={colors.primary}>Use demo photo</Text>
      </FrostSurface>
    </PressableScale>
  );
}
