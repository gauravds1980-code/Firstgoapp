import { FEATURES } from '../config/phases';
import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { ExampleTag } from '../components/business';
import { Banner, Button, Card, Pill, ReadOnlyRow, Text } from '../components/ui';
import { BrandLockup, InstagramConnectRow, PreferenceSwitch } from '../components/library';
import { SHOW_DEV_UI } from '../config/devFlags';
import { brandOptions, MISSING_NAME_MSG } from '../services/creatives';
import { useApp } from '../state/AppState';
import { setDemoNoName, setIgState, useCreativeDealer, useDemoNoName } from '../state/creativesStore';
import { colors, space } from '../theme/tokens';

/**
 * v1.5.0 Feature 4 — Profile → Dealership branding (boom://profile/branding): dealer name and place (read-only from the
 * dealer master, cannot be edited or removed), logo and its review status, authorised OEM brands (read-only), the
 * Instagram connected account. Logo upload is not in this demo (shown disabled). Tester-only switch: no dealer name.
 */
export default function DealerBrandingScreen() {
  const nav = useNavigation();
  const { session } = useApp();
  const dealerId = session?.dealerId ?? 'anon';
  const dealer = useCreativeDealer(session?.mobile, dealerId);
  const noName = useDemoNoName();
  return (
    <JourneyScreen title="Dealership branding" assistant="creatives" showTerms={false}>
      <View style={{ flexDirection: 'row' }}><ExampleTag /></View>
      {!dealer.name ? <Banner tone="danger" icon="alert-circle" title="Dealership name missing" body={MISSING_NAME_MSG} /> : null}
      <Card style={{ gap: space.sm }}>
        <Text variant="overline" color={colors.textSecondary}>ON EVERY CREATIVE</Text>
        <BrandLockup dealer={dealer} oem={null} variant="row" />
        {dealer.localName ? <ReadOnlyRow label="Local-script name" value={dealer.localName} /> : null}
        <ReadOnlyRow label="Phones" value={dealer.phones.join(', ') || '—'} />
        <Text variant="caption" color={colors.textMuted}>From the IDFC dealer master. It cannot be edited or removed here.</Text>
      </Card>
      <Card style={{ gap: space.sm }}>
        <Text variant="overline" color={colors.textSecondary}>LOGO</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Text variant="body" style={{ flex: 1 }}>{dealer.logo === 'approved' ? 'Approved logo in use' : dealer.logo === 'pending' ? 'Logo uploaded, waiting for IDFC review' : 'No logo uploaded'}</Text>
          <Pill label={dealer.logo === 'approved' ? 'Approved' : dealer.logo === 'pending' ? 'Pending review' : 'Monogram'} tone={dealer.logo === 'approved' ? 'success' : dealer.logo === 'pending' ? 'warning' : 'neutral'} />
        </View>
        <Text variant="caption" color={colors.textSecondary}>Until a logo is approved, your initials are used. Your name is shown either way.</Text>
        <Button label="Upload logo (coming soon)" variant="secondary" icon="upload" disabled onPress={() => undefined} />
      </Card>
      <Card style={{ gap: space.sm }}>
        <Text variant="overline" color={colors.textSecondary}>AUTHORISED BRANDS</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {brandOptions(dealer).map((b) => <Pill key={b.oemId} label={b.ready ? b.name : `${b.name} · ${b.reason}`} tone={b.ready ? 'brand' : 'neutral'} />)}
        </View>
        <Text variant="caption" color={colors.textSecondary}>Only these brands appear in your creatives. To change them, ask your relationship manager.</Text>
      </Card>
      <View style={{ gap: space.xs }}>
        <Text variant="overline" color={colors.textSecondary}>CONNECTED ACCOUNTS</Text>
        <InstagramConnectRow state={dealer.instagram.state} handle={dealer.instagram.handle} onChange={(s) => setIgState(dealerId, s)} />
        <Text variant="caption" color={colors.textSecondary}>Demo: connecting is simulated. In production Instagram's own login opens in your browser; FIRSTgo never sees your password.</Text>
      </View>
      <Button label={FEATURES.creatives ? 'My creatives' : 'Delivery videos'} variant="secondary" icon="filmstrip-box-multiple" onPress={() => nav.navigate('MyCreatives')} />
      {SHOW_DEV_UI ? (
        <Card style={{ borderStyle: 'dashed', borderColor: colors.borderStrong }}>
          <PreferenceSwitch title="Developer · profile with no dealer name" caption="Checks the mandatory-name rule: Next and Make are disabled." value={noName} onChange={setDemoNoName} />
        </Card>
      ) : null}
    </JourneyScreen>
  );
}
