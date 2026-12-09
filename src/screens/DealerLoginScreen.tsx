import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { AuthScaffold } from '../components/AuthScaffold';
import { Banner, Button, Field, Icon, Text } from '../components/ui';
import type { RootStackParamList } from '../navigation/types';
import { DEALER_MOBILE_REGEX, requestDealerOtp } from '../services/auth';
import { colors, space } from '../theme/tokens';
import { haptic } from '../utils/haptics';
import { reportValidationError } from '../tutorial/tutorialStore';
import { SHOW_DEV_UI } from '../config/devFlags';
import { useAutoAdvance, useVoiceStep } from '../voice/useAutoAdvance';
import { useVoiceDraft, voiceDraft } from '../voice/voiceDraft';
import { DEMO_MODE } from '../config/phases';
import { GlassSurface } from '../components/Glass';
import { OemBadge } from '../components/OemBadge';
import { dealerOemMark } from '../config/oemBrand';
import { DEMO_GLASS } from '../config/demo';
import { DEMO_DEALERS, demoDealerFor, type DemoDealer } from '../config/demoDealers';
import { PRODUCTS } from '../config/products';
import { PressableScale } from '../components/ui';
import { radius, touch } from '../theme/tokens';

export default function DealerLoginScreen() {
  const nav = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'DealerLogin'>>();
  const [mobile, setMobile] = useState(route.params?.mobile ?? '');
  // Only Get OTP marks the field touched (not blur), so dismissing a tip never flags an empty field.
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const valid = DEALER_MOBILE_REGEX.test(mobile);
  const fieldErr = touched && !valid ? (mobile.length < 10 ? 'Enter all 10 digits' : 'Mobile numbers start with 6, 7, 8 or 9') : undefined;

  const getOtp = async () => {
    setTouched(true); setErr(null);
    if (!valid) { haptic.error(); reportValidationError('DealerLogin'); return; }
    setLoading(true);
    const r = await requestDealerOtp(mobile);
    setLoading(false);
    if (!r.ok) { haptic.error(); setErr(r.message); autoSend.reset(); return; }
    nav.navigate('DealerOtp', { mobile, txnId: r.data.txnId, resendInSec: r.data.resendInSec });
  };

  // v1.4.5 S2.6 hands-off: a valid 10-digit number (typed or spoken) asks for the OTP 900 ms after the last edit; an
  // edit cancels the countdown; one request per number (a tap during the countdown sends once). Get OTP stays.
  const autoSend = useAutoAdvance(() => { void getOtpRef.current(); });
  const getOtpRef = useRef(getOtp);
  getOtpRef.current = getOtp;
  const tap = () => { if (valid && !loading) autoSend.press(); else void getOtp(); };
  const draft = useVoiceDraft();
  useEffect(() => {
    const m = draft?.slots.mobileNumber;
    if (!m || !DEALER_MOBILE_REGEX.test(m)) return;
    voiceDraft.take('mobileNumber'); voiceDraft.take('sendOtp');
    setMobile(m); setErr(null); autoSend.typed(true);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps
  useVoiceStep({ route: 'DealerLogin', cta: { id: 'get-otp', label: 'Get OTP', destructive: false, enabled: valid && !loading, hint: 'Say your 10-digit dealer mobile number first.', press: tap } });

  return (
    <AuthScaffold title="Dealer login" subtitle="Sign in with your IDFC FIRST registered dealer mobile number."
      footer={<>
        <Button label="Get OTP" iconRight="arrow-right" onPress={tap} loading={loading} accessibilityHint="Sends by itself once the 10-digit number is complete" />
        <Text variant="caption" color={colors.textSecondary} style={{ textAlign: 'center' }}>Terms and eligibility conditions apply.</Text>
      </>}>
      <Field
        label="Dealer mobile" prefix="+91" placeholder="10-digit registered mobile" keyboardType="number-pad" inputMode="numeric" maxLength={10}
        textContentType="telephoneNumber" autoComplete="tel" autoFocus={!DEMO_MODE}
        value={mobile} onChangeText={(t) => { const d = t.replace(/\D/g, ''); setMobile(d); setErr(null); autoSend.typed(DEALER_MOBILE_REGEX.test(d)); }} onSubmitEditing={tap}
        error={fieldErr} hint="We'll send a 6-digit OTP to this number."
        right={valid ? <Icon name="check-circle" size={22} color={colors.successBright} style={{ marginRight: space.md }} /> : undefined}
      />
      {err && <Banner tone="danger" title="Couldn't send OTP" body={err} />}
      {/* v1.5.7-demo: one tap fills a demo dealer's number (one product each); Get OTP then sends as usual. */}
      {DEMO_MODE && (
        <DemoDealerPicker selected={demoDealerFor(mobile)?.key} onPick={(d) => { setMobile(d.mobile); setErr(null); setTouched(false); autoSend.typed(true); }} />
      )}
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
        <Icon name="shield-lock-outline" size={20} color={colors.primary} />
        <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>
          For authorised dealer staff only. Your login is separate from your customers' details — never use a customer's number here.
        </Text>
      </View>
      {SHOW_DEV_UI && !DEMO_MODE && <Text variant="caption" color={colors.textMuted}>Demo: OTP 123456 · any other number Hero, TA · ends 1111 multi-brand, TA · 2222 Maruti sub-dealer, no TA/INF (apply) · 3333 Tata CV dealer, INF · 0000 not a dealer · 9999 network error</Text>}
    </AuthScaffold>
  );
}

/**
 * Demo build only: the four demo dealers as a 2x2 grid of tiles (product icon, product, dealership). Tapping one fills
 * that dealer's registered mobile; the normal OTP step then signs in as that dealer. Log out (More) to switch.
 */
function DemoDealerPicker({ selected, onPick }: { selected?: string; onPick: (d: DemoDealer) => void }) {
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text variant="label" color={colors.textSecondary}>DEMO DEALERS</Text>
        <Text variant="caption" color={colors.textMuted}>One product each · OTP 123456</Text>
      </View>
      {/* v1.5.8-demo: four dealers → a 2x2 grid (two tiles per row, nothing truncated). */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }} accessibilityRole="radiogroup" accessibilityLabel="Demo dealer">
        {DEMO_DEALERS.map((d) => {
          const on = selected === d.key;
          return (
            <PressableScale glass={on ? `soft:${colors.primaryTint}` : "frost"} glassKeepBorder={on} key={d.key} onPress={() => onPick(d)} accessibilityRole="radio" accessibilityState={{ selected: on }}
              accessibilityLabel={`${d.chip}: ${d.name}, ${d.branch}. New ${d.productNoun} loans only`}
              style={{ flexGrow: 1, flexBasis: '45%', minHeight: touch.min * 2, borderRadius: radius.lg, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : colors.border,
                backgroundColor: on ? colors.primaryTint : colors.surface, paddingHorizontal: space.xs, paddingVertical: space.sm, alignItems: 'center', gap: 4 }}>
              {DEMO_GLASS.tiles ? (
                // v1.5.11-demo: the product icon on the shared maroon glass disc (white icon, rim, sheen, soft shadow).
                <GlassSurface width={36} height={36} radius={18} shadow="card" sheen="soft" rimWidth={1.25} contentStyle={{ alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={PRODUCTS[d.product].icon} size={20} color={colors.onPrimary} />
                </GlassSurface>
              ) : (
              <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : colors.primarySoft }}>
                <Icon name={PRODUCTS[d.product].icon} size={20} color={on ? colors.onPrimary : colors.primary} />
              </View>
              )}
              <Text variant="label" color={on ? colors.primary : colors.text} numberOfLines={2} style={{ textAlign: 'center' }}>{d.chip.replace(' dealer', '')}</Text>
              <Text variant="caption" color={colors.textSecondary} numberOfLines={3} style={{ textAlign: 'center' }}>{d.name}</Text>
              {/* v1.5.11-demo: the dealer's OEM (logo or wordmark) on the glass badge. Multi-brand (1111) names no OEM: no badge. */}
              {DEMO_GLASS.oemBadge && dealerOemMark(d) ? <OemBadge oem={d.oem!} size="sm" style={{ alignSelf: 'center', marginTop: 2 }} /> : null}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
