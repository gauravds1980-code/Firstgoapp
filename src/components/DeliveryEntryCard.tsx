import React, { useCallback, useMemo } from 'react';
import { InstagramMark } from './InstagramMark';
import { DEMO_INSTAGRAM_ICON } from '../config/demo';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../state/AppState';
import { ensureDemoDeliveryConsent, getDelivery, useDelivery } from '../state/deliveryStore';
import { deliveryEntryRoute, deliveryExit, resolveDeliveryEntry, type DeliveryEntry } from '../services/deliveryEntry';
import { colors, fontScaleCap, radius, space, touch } from '../theme/tokens';
import { FrostSurface, GlassSurface } from './Glass';
import { Icon, PressableScale, Text } from './ui';
import { haptic } from '../utils/haptics';

/**
 * v1.5.12-demo: the dealer's door to the delivery Instagram video (Home card, Profile row, voice). `entry` is what the
 * card shows; `open()` records the demo consent when the target has none and opens the photo / creative / player step;
 * `makeNew()` always starts at the live photo for that customer (a fresh video), so presenters can show the whole flow.
 */
export function useDeliveryEntry() {
  const nav = useNavigation();
  const { session, journey } = useApp();
  const delivery = useDelivery(session);
  // The latest journey loan once it is disbursed (its pending video comes first).
  const journeyLoan = journey.marks?.disbursed ? journey.offer.loanApplicationNumber : undefined;
  const entry = useMemo(() => resolveDeliveryEntry(delivery, journeyLoan), [delivery, journeyLoan]);
  const open = useCallback(() => {
    const e = resolveDeliveryEntry(getDelivery(session), journeyLoan);
    if (!e) return;
    if (e.needsConsent) ensureDemoDeliveryConsent(session, e.loanId);
    const r = deliveryEntryRoute(e, Date.now());
    (nav.navigate as (route: string, params: unknown) => void)(r.route, r.params);
  }, [nav, session, journeyLoan]);
  const makeNew = useCallback(() => {
    const e = resolveDeliveryEntry(getDelivery(session), journeyLoan);
    if (!e) return;
    ensureDemoDeliveryConsent(session, e.loanId);
    nav.navigate('DeliveryPhoto', { loanId: e.loanId });
  }, [nav, session, journeyLoan]);
  return { entry, open, makeNew };
}

/**
 * v1.5.13: Back / Close out of the delivery video flow (DeliveryPhoto, DeliveryCreative, the player). The flow is
 * separate from loan onboarding: it goes back to where it was opened from (Home, Profile, My creatives) and never
 * lands on a loan step (Scan QR, Offer, Vehicle & EMI, KYC, Mandate, e-sign, Docs, Disbursal): then it goes Home.
 */
export function useDeliveryExit() {
  const nav = useNavigation();
  return useCallback(() => {
    const names = nav.getState()?.routes.map((r) => r.name) ?? [];
    if (deliveryExit(names) === 'back' && nav.canGoBack()) nav.goBack(); else nav.navigate('Home');
  }, [nav]);
}

/**
 * Prominent maroon glass card (the v1.5.11 `text` glass: white text ≥ 4.5:1 on the cream page): a frost disc with the
 * Instagram glyph, "Make a delivery video" + "Post the customer's delivery to Instagram". When the video is ready the
 * card says "{name}'s delivery video is ready" and opens the player; a small frost "Make a new one" pill starts a fresh
 * one at the live photo.
 */
export function DeliveryEntryCard({ entry, onOpen, onMakeNew }: { entry: DeliveryEntry | null; onOpen: () => void; onMakeNew: () => void }) {
  if (!entry) return null;
  return (
    <PressableScale onPress={() => { haptic.tap(); onOpen(); }} haptics={false} accessibilityRole="button"
      accessibilityLabel={`${entry.title}. ${entry.caption}`} style={{ borderRadius: radius.lg }}>
      <GlassSurface radius={radius.lg} strength="text" sheen="edge" shadow="card"
        contentStyle={{ paddingVertical: space.sm, paddingLeft: space.sm, paddingRight: space.sm, gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min }}>
          <FrostSurface radius={22} rim="dark" shadow="none" sheen style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            {!entry.ready && DEMO_INSTAGRAM_ICON ? <InstagramMark size={30} /> : <Icon name={entry.ready ? 'movie-check-outline' : 'instagram'} size={24} color={colors.primary} />}
          </FrostSurface>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="h3" color={colors.onPrimary} numberOfLines={2} maxFontSizeMultiplier={fontScaleCap.compact} style={{ fontFamily: 'Inter_700Bold' }}>{entry.title}</Text>
            <Text variant="caption" color="rgba(255,255,255,0.86)" numberOfLines={2} maxFontSizeMultiplier={fontScaleCap.compact}>{entry.caption}</Text>
          </View>
          <Icon name="chevron-right" size={24} color={colors.onPrimary} />
        </View>
        {entry.ready ? (
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <PressableScale onPress={onMakeNew} accessibilityRole="button" accessibilityLabel={`Make a new delivery video${entry.name ? ` for ${entry.name}` : ''}`}
              hitSlop={{ top: 6, bottom: 6 }} style={{ borderRadius: radius.pill }}>
              <FrostSurface radius={radius.pill} rim="dark" shadow="none" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.sm, paddingVertical: 6 }}>
                <Icon name="camera-outline" size={16} color={colors.primary} />
                <Text variant="label" color={colors.primary} maxFontSizeMultiplier={fontScaleCap.control}>Make a new one</Text>
              </FrostSurface>
            </PressableScale>
          </View>
        ) : null}
      </GlassSurface>
    </PressableScale>
  );
}
