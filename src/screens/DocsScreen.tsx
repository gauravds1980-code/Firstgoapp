import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { useZippyMood } from '../components/assistant/zippyStore';
import { useSectionTracker, useZippyPending } from '../components/assistant/zippySection';
import { ZippyAvoid } from '../components/assistant/zippyAvoid';
import { Banner, Button, GlassBox, Icon, IconName, Pill, PressableScale, Text } from '../components/ui';
import { softKind } from '../theme/glass';
import { PRODUCTS } from '../config/products';
import { disbursal } from '../services';
import type { DisbursalDocType } from '../services/types';
import { useApp } from '../state/AppState';
import { colors, fontScaleCap, radius, space } from '../theme/tokens';
import { charges } from '../utils/finance';
import { haptic } from '../utils/haptics';
import { reportValidationError } from '../tutorial/tutorialStore';
import { useVoiceDraft, voiceDraft } from '../voice/voiceDraft';
import { DISBURSAL_DOCS, DOC_PHOTO_ROUTE, docAction, docControl } from '../config/disbursalDocs';

// v1.5.14: Invoice / Insurance are mock uploads; the asset delivery photo opens the loan's own live document camera
// (DocPhoto, photo only), never the delivery video flow (config/disbursalDocs.ts).
const DOCS = DISBURSAL_DOCS;

/** Fixed width of the trailing Upload / Retry / Uploading / Take photo control (fits "Take photo" with its icon). */
const DOC_ACTION_W = 112;

export default function DocsScreen() {
  const nav = useNavigation();
  const { journey, product, update, session } = useApp();
  const [busy, setBusy] = useState<DisbursalDocType | null>(null);
  const [disbursing, setDisbursing] = useState(false);
  const [failed, setFailed] = useState<Partial<Record<DisbursalDocType, string>>>({});
  const allUp = DOCS.every((d) => journey.docs[d.key]);
  const doneCount = DOCS.filter((d) => journey.docs[d.key]).length;
  useZippyMood(busy || disbursing ? 'thinking' : null); // otherwise the route default ('happy' — loan approved)
  const sec = useSectionTracker<DisbursalDocType>('invoice');
  useZippyPending(DOCS.filter((d) => !journey.docs[d.key]).map((d) => ({
    id: d.key, label: `${d.title} not uploaded`, detail: failed[d.key] ?? d.sub, actionLabel: docAction(d.key) === 'camera' ? 'Take the delivery photo' : `Upload ${d.title.toLowerCase()}`, onAction: () => { if (!busy) upload(d.key); },
  })));

  // The server's TAKE_DELIVERY_PHOTO (and the phone's own "photo lo" / "take delivery photo" on Docs) lands here with
  // filter 'delivery_photo': v1.5.14 opens the document camera (DocPhoto), never the delivery video flow.
  const draft = useVoiceDraft();
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused || draft?.filter !== 'delivery_photo') return;
    voiceDraft.consume();
    if (!journey.docs.deliveryPhoto) void upload('deliveryPhoto');
  }, [draft, focused]); // eslint-disable-line react-hooks/exhaustive-deps

  const upload = async (k: DisbursalDocType) => {
    if (busy) return; // one upload at a time (double-tap safe)
    if (docAction(k) === 'camera') { nav.navigate(DOC_PHOTO_ROUTE); return; } // v1.5.14: live document photo
    setBusy(k); setFailed((f) => ({ ...f, [k]: undefined }));
    const r = await disbursal.uploadDisbursalDoc(k);
    setBusy(null);
    if (!r.ok) { haptic.error(); reportValidationError('Docs'); setFailed((f) => ({ ...f, [k]: r.message })); return; }
    if (r.ok) {
      haptic.success();
      const docs = { ...journey.docs, [k]: true };
      update({ docs });
      if (DOCS.every((d) => docs[d.key])) proceed(); // all 3 in → disburse automatically
    }
  };
  async function proceed() {
    setDisbursing(true);
    const r = await disbursal.requestDisbursal(journey.offer.loanApplicationNumber, charges(product, journey.loan).net,
      `${session?.name ?? 'Dealer'} · IDFC FIRST ••4321`, Math.round((Date.now() - journey.startedAt) / 1000));
    setDisbursing(false);
    if (r.ok) { update({ disbursal: r.data }); nav.navigate('Disbursal'); }
  }

  return (
    <JourneyScreen step="docs" assistant="docs" onScroll={sec.onScroll} footer={<Button label={disbursing ? 'Requesting disbursal…' : allUp ? 'Request disbursal' : `Upload ${3 - doneCount} more to disburse`} icon="bank-transfer" onPress={proceed} loading={disbursing} disabled={!allUp} />}>
      <View style={{ alignItems: 'center', gap: space.xs }}>
        {/* v1.5.13-demo: soft green glass disc. */}
        <GlassBox kind={softKind(colors.successSoft)} style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check-decagram" size={48} color={colors.success} />
        </GlassBox>
        <Text variant="h1" style={{ textAlign: 'center' }}>Loan Approved!</Text>
        <Text variant="body" color={colors.textSecondary} style={{ textAlign: 'center' }}>Upload the 3 documents below to release the vehicle and trigger disbursal.</Text>
      </View>

      {allUp ? (
        <Banner tone="success" icon={PRODUCTS[product].icon} title="Vehicle can be released" body="All documents received. You may hand over the vehicle to the customer." />
      ) : (
        <Banner tone="warning" icon="lock-outline" title="Don't release the vehicle yet" body={`Upload invoice, insurance and delivery photo first (${doneCount}/3 done).`} />
      )}

      <View style={{ gap: space.sm }} onLayout={sec.group('docs')}>
        {DOCS.map((d) => {
          const done = journey.docs[d.key];
          const fail = failed[d.key];
          const ctl = docControl(d.key);
          return (
            <View key={d.key} onLayout={sec.at(d.key, 'docs')} style={{ gap: space.xxs }}>
            <PressableScale glass="frost" glassKeepBorder onPress={() => (!done || docAction(d.key) === 'camera') && upload(d.key)} disabled={busy !== null && busy !== d.key}
              accessibilityRole="button" accessibilityLabel={`${d.title}. ${done ? (docAction(d.key) === 'camera' ? 'Photo taken. Tap to retake' : 'Uploaded') : ctl.a11y}`}
              style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: done ? colors.successBright : fail ? colors.danger : colors.border }}>
              <GlassBox kind={softKind(done ? colors.successSoft : colors.primaryTint)} style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: done ? colors.successSoft : colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={d.icon as IconName} size={24} color={done ? colors.success : colors.primary} />
              </GlassBox>
              {/* v1.2.9: text column shrinks and wraps (title + pill wrap too); the trailing control has a fixed width, so the
                  Required pill never runs into Upload at 360dp or at 1.3× font scale. */}
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.xs, rowGap: 2 }}>
                  <Text variant="bodyStrong" style={{ flexShrink: 1 }}>{d.title}</Text>
                  {!done && <ZippyAvoid><Pill label="Required" tone={fail ? 'danger' : 'warning'} /></ZippyAvoid>}
                </View>
                <Text variant="caption" color={colors.textSecondary}>{d.sub}</Text>
              </View>
              {/* The Upload / Retry column is an avoid-rect: floating Zippy never rests on it. */}
              <ZippyAvoid style={{ width: DOC_ACTION_W, flexShrink: 0, alignItems: 'flex-end', justifyContent: 'center' }}>
                {done && docAction(d.key) === 'camera' ? (
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Icon name="check-circle" size={26} color={colors.successBright} />
                    <Text variant="caption" color={colors.primary} numberOfLines={1} maxFontSizeMultiplier={fontScaleCap.control}>Retake</Text>
                  </View>
                ) : done ? <Icon name="check-circle" size={26} color={colors.successBright} />
                  : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Icon name={busy === d.key ? 'loading' : ctl.icon as IconName} size={22} color={colors.primary} />
                      <Text variant="label" color={colors.primary} numberOfLines={1} maxFontSizeMultiplier={fontScaleCap.control} style={{ flexShrink: 1 }}>{busy === d.key ? 'Uploading' : fail ? 'Retry' : ctl.label}</Text>
                    </View>}
              </ZippyAvoid>
            </PressableScale>
            {fail ? <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">{fail} Tap to retry.</Text> : null}
            </View>
          );
        })}
      </View>
    </JourneyScreen>
  );
}
