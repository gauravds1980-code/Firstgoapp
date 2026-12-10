import React from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { useApp } from '../state/AppState';
import DealerLoginScreen from '../screens/DealerLoginScreen';
import DealerOtpScreen from '../screens/DealerOtpScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LinkingOptions, NavigationContainer } from '@react-navigation/native';
import type { RootStackParamList } from './types';
import { colors } from '../theme/tokens';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import QuickListScreen from '../screens/QuickListScreen';
import ScanQrScreen from '../screens/ScanQrScreen';
import SearchMobileScreen from '../screens/SearchMobileScreen';
import OfferScreen from '../screens/OfferScreen';
import OfferRevealScreen from '../screens/OfferRevealScreen';
import AssetScreen from '../screens/AssetScreen';
import FaceKycScreen from '../screens/FaceKycScreen';
import MandateScreen from '../screens/MandateScreen';
import EsignScreen from '../screens/EsignScreen';
import DocsScreen from '../screens/DocsScreen';
import DisbursalScreen from '../screens/DisbursalScreen';
import PayoutsScreen from '../screens/PayoutsScreen';
import PortfolioScreen from '../screens/PortfolioScreen';
import CasesScreen from '../screens/CasesScreen';
import RcPendencyScreen from '../screens/RcPendencyScreen';
import TaInfScreen from '../screens/TaInfScreen';
import MoneyInFlightScreen from '../screens/MoneyInFlightScreen';
import UpgradeLeadsScreen from '../screens/UpgradeLeadsScreen';
import { leadsFor } from '../services/upgradeLeads';
import { getLeadsLocal } from '../state/stores';
import { setLeadsVoiceSource } from '../voice/leadsVoice';
import AlertsScreen from '../screens/AlertsScreen';
import FestiveVideosScreen from '../screens/FestiveVideosScreen';
import FestiveCustomiseScreen from '../screens/FestiveCustomiseScreen';
import FestivePlayerScreen from '../screens/FestivePlayerScreen';
import AlertSettingsScreen from '../screens/AlertSettingsScreen';
import OfferVideoScreen from '../screens/OfferVideoScreen';
import MyCreativesScreen from '../screens/MyCreativesScreen';
import VideoPlayerScreen from '../screens/VideoPlayerScreen';
import DealerBrandingScreen from '../screens/DealerBrandingScreen';
import DeliveryPhotoScreen from '../screens/DeliveryPhotoScreen';
import DocPhotoScreen from '../screens/DocPhotoScreen';
import DeliveryCreativeScreen from '../screens/DeliveryCreativeScreen';
import { setDeliveryVoiceSource } from '../voice/deliveryVoice';
import { inboxEvents, seedAlertsFor } from '../services/alerts';
import { getInboxState, invoicesNow } from '../state/stores';
import { setAlertsVoiceSource } from '../voice/alertsVoice';
import { setPayoutVoiceSource } from '../voice/payoutVoice';
import { statementInvoicesFor } from '../services/payoutStatement';
import { mifFilesFor, isMoneyInFlightEnabled } from '../services/moneyInFlight';
import { setMifVoiceContext } from '../voice/moneyVoice';
import { setStatusVoiceSource } from '../voice/statusVoice';
import { statusFilesFor } from '../services/loanStatus';
import HelpScreen from '../screens/HelpScreen';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import PrivacyTermsScreen from '../screens/PrivacyTermsScreen';
import ComingSoonScreen from '../screens/ComingSoonScreen';
import { navRef } from './navRef';
import { FEATURES } from '../config/phases';
import { DEMO_MODE, demoGuardAction, isDemoHiddenRoute } from '../config/demo';
import { demoSession } from '../config/demoDealers';
import { FeatureOff } from '../components/FeatureOff';
import { ZippyBubble } from '../components/assistant/ZippyBubble';
import { VoiceHost } from '../voice/VoiceHost';
import ShortsFeed from '../components/tutorial/ShortsFeed';
import { loadTutorialManifest } from '../tutorial/manifest';
import { configureVideoCache } from '../tutorial/useTutorialVideo';
import { reportActivity } from '../tutorial/tutorialStore';
import { useTutorialNudges } from '../tutorial/useTutorialNudges';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Scanner slides up from the bottom. On iOS a native `fullScreenModal` is presented above the RN
 * root, which would hide the global Zippy overlay (Android renders modals as regular stack
 * screens). So on iOS it's a card that slides up and dismisses with a swipe down — same look as Android.
 */
const SCAN_OPTIONS = Platform.OS === 'ios'
  ? { animation: 'slide_from_bottom', presentation: 'card', gestureDirection: 'vertical' } as const
  : { animation: 'slide_from_bottom', presentation: 'fullScreenModal' } as const;
export { navRef };

/** Deep links (also give each screen a URL on web, used for screenshots). */
const ALL_SCREEN_PATHS = {
      DealerLogin: 'login',
      DealerOtp: 'login/otp',
      Home: '',
      Profile: 'profile',
      HelpSupport: 'support',
      PrivacyTerms: 'privacy',
      ComingSoon: 'soon/:kind',
      QuickList: 'list/:kind',
      ScanQr: 'scan',
      SearchMobile: 'search/:stage?',
      Offer: 'offer',
      OfferReveal: 'offer-reveal',
      Asset: 'asset',
      FaceKyc: 'kyc',
      Mandate: 'mandate',
      Esign: 'esign',
      Docs: 'docs',
      Disbursal: 'disbursal',
      Payouts: 'payouts',
      Portfolio: 'portfolio',
      Cases: 'cases',
      RcPendency: 'rc',
      TaInf: 'ta-inf',
      MoneyInFlight: 'money',
      UpgradeLeads: 'leads',
      Alerts: 'alerts',
      AlertSettings: 'alerts/settings',
      OfferVideo: 'videos/offer',
      VideoPlayer: 'videos/:id?',
      MyCreatives: 'creatives',
      DealerBranding: 'profile/branding',
      // v1.5.0 Feature 12: the camera and the review step have no links (My creatives and the player are above).
      FestiveVideos: 'videos/festive',
      FestivePlayer: 'videos/festive/play/:creativeId',
      FestiveCustomise: 'videos/festive/:festivalId',
      Help: 'help',
      ShortsFeed: 'shorts/:startId?',
} as const;
/** v1.5.6-demo: hidden routes get no deep link (DEMO_MODE false → every path, as before). */
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['boom://'],
  config: {
    screens: Object.fromEntries(Object.entries(ALL_SCREEN_PATHS).filter(([name]) => !isDemoHiddenRoute(name))) as typeof ALL_SCREEN_PATHS,
  },
};

/**
 * v1.5.6-demo central guard: the stack's router rewrites any navigate / push / replace / reset to a hidden route into
 * Home (config/demo.ts demoGuardAction), whoever sends it (screens, navRef, voice, deep links). Not installed when
 * DEMO_MODE is false.
 */
type AnyRouter = { getStateForAction: (state: never, action: never, options: never) => unknown };
const demoRouter = DEMO_MODE
  ? (original: AnyRouter) => ({
    getStateForAction: (state: never, action: never, options: never) => original.getStateForAction(state, demoGuardAction(action as { type: string }) as never, options),
  })
  : undefined;
/** Hidden routes are not registered in the demo. */
const shown = (route: keyof RootStackParamList) => !isDemoHiddenRoute(route);

/**
 * Auth gate. One native stack whose screen set depends on the dealer session:
 *  - no session  -> Auth stack: DealerLogin -> DealerOtp
 *  - session     -> Main stack starting at Home
 * Because the screen sets are swapped (React Navigation's auth-flow pattern), signing in
 * unmounts the auth screens — Back can't return to OTP — and logging out unmounts the main
 * stack and lands on DealerLogin. No tab bar.
 */
export default function RootNavigator() {
  const { session, sessionRestored } = useApp();
  const [route, setRoute] = React.useState<string | undefined>();
  // v1.3.0: Zippy's "drop a short" detector follows every route change (and spots back navigations).
  const onNavState = useTutorialNudges();
  // Streaming tutorials: video disk cache (before any player exists) and the remote manifest.
  React.useEffect(() => { configureVideoCache(); void loadTutorialManifest(); }, []);
  // v1.4.6 Money in flight: voice answers read the signed-in dealer's gate + files (same mock source as the list).
  React.useEffect(() => {
    setMifVoiceContext({ enabled: isMoneyInFlightEnabled(session?.profile), files: session ? mifFilesFor(session.mobile, session.profile) : [], openLan: null });
  }, [session]);
  // v1.4.7 alerts: voice reads the signed-in dealer's shared inbox (seeds + read marks) at answer time.
  React.useEffect(() => {
    const seeds = session ? seedAlertsFor(session.mobile, session.profile) : [];
    const dealerId = session?.dealerId;
    setAlertsVoiceSource(() => {
      const inbox = getInboxState(dealerId);
      return { signedIn: !!session, events: inboxEvents(seeds, inbox), inbox };
    });
  }, [session]);
  // v1.4.8 payout statement: voice reads the signed-in dealer's statement (seed + their claims) at answer time.
  React.useEffect(() => {
    const seed = session ? statementInvoicesFor(session.mobile, session.profile) : [];
    const dealerId = session?.dealerId;
    setPayoutVoiceSource(() => ({ signedIn: !!session, invoices: invoicesNow(dealerId, seed) }));
  }, [session]);
  // v1.4.9 status checks: voice answers read the signed-in dealer's files (Money in flight + applications) and statement.
  React.useEffect(() => {
    const files = session ? statusFilesFor(session.mobile, session.profile) : [];
    const seed = session ? statementInvoicesFor(session.mobile, session.profile) : [];
    const dealerId = session?.dealerId;
    const mifEnabled = isMoneyInFlightEnabled(session?.profile);
    setStatusVoiceSource(() => ({ signedIn: !!session, mifEnabled, files, invoices: invoicesNow(dealerId, seed) }));
  }, [session]);
  // v1.5.0 upgrade leads: voice reads the signed-in dealer's lead feed + this session's consent overlay at answer time.
  React.useEffect(() => {
    const leads = session ? leadsFor(session.mobile, session.profile) : [];
    const dealerId = session?.dealerId;
    setLeadsVoiceSource(() => ({ signedIn: !!session, leads, local: getLeadsLocal(dealerId) }));
  }, [session]);
  // v1.5.0 Feature 12: delivery-creative phrases act only when signed in.
  React.useEffect(() => { setDeliveryVoiceSource(() => !!session); }, [session]);
  // v1.5.7-demo: the signed-in demo dealer's one product, for the voice product guard (null with the flag off).
  React.useEffect(() => { demoSession.set(session?.mobile); }, [session]);
  const sync = () => { setRoute(navRef.getCurrentRoute()?.name); onNavState(navRef.getRootState()); };
  if (!sessionRestored) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}><ActivityIndicator color={colors.primary} /></View>;
  }
  return (
    // Any touch anywhere restarts the nudge idle clock (capture phase, never claims the responder).
    <View style={{ flex: 1 }} onTouchStart={reportActivity} onStartShouldSetResponderCapture={() => { reportActivity(); return false; }}>
    <NavigationContainer linking={linking} ref={navRef} onReady={sync} onStateChange={sync}>
      <Stack.Navigator UNSTABLE_router={demoRouter as never} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        {!session ? (
          <Stack.Group key="auth" screenOptions={{ animationTypeForReplace: 'pop' }}>
            <Stack.Screen name="DealerLogin" component={DealerLoginScreen} />
            <Stack.Screen name="DealerOtp" component={DealerOtpScreen} />
          </Stack.Group>
        ) : (
          <Stack.Group key="main">
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            {shown('HelpSupport') && <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />}
            {shown('PrivacyTerms') && <Stack.Screen name="PrivacyTerms" component={PrivacyTermsScreen} />}
            {shown('ComingSoon') && <Stack.Screen name="ComingSoon" component={ComingSoonScreen} />}
            {shown('QuickList') && <Stack.Screen name="QuickList" component={QuickListScreen} />}
            {shown('ScanQr') && <Stack.Screen name="ScanQr" component={ScanQrScreen} options={SCAN_OPTIONS} />}
            <Stack.Screen name="SearchMobile" component={SearchMobileScreen} />
            <Stack.Screen name="Offer" component={OfferScreen} />
            <Stack.Screen name="OfferReveal" component={OfferRevealScreen} options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="Asset" component={AssetScreen} />
            <Stack.Screen name="FaceKyc" component={FaceKycScreen} />
            <Stack.Screen name="Mandate" component={MandateScreen} />
            <Stack.Screen name="Esign" component={EsignScreen} />
            <Stack.Screen name="Docs" component={DocsScreen} />
            <Stack.Screen name="Disbursal" component={DisbursalScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="Payouts" component={PayoutsScreen} />
            <Stack.Screen name="Portfolio" component={PortfolioScreen} />
            <Stack.Screen name="Cases" component={CasesScreen} />
            <Stack.Screen name="RcPendency" component={RcPendencyScreen} />
            {shown('TaInf') && <Stack.Screen name="TaInf" component={TaInfScreen} />}
            {shown('MoneyInFlight') && <Stack.Screen name="MoneyInFlight" component={MoneyInFlightScreen} />}
            {shown('UpgradeLeads') && <Stack.Screen name="UpgradeLeads" component={UpgradeLeadsScreen} />}
            {shown('Alerts') && <Stack.Screen name="Alerts" component={AlertsScreen} />}
            {shown('AlertSettings') && <Stack.Screen name="AlertSettings" component={AlertSettingsScreen} />}
            {/* 29 Nov 2026 FEATURES: a switched-off feature keeps its route (deep links resolve) but renders FeatureOff. */}
            {shown('OfferVideo') && <Stack.Screen name="OfferVideo" component={FEATURES.creatives ? OfferVideoScreen : FeatureOff} />}
            {shown('MyCreatives') && <Stack.Screen name="MyCreatives" component={MyCreativesScreen} />}
            {shown('VideoPlayer') && <Stack.Screen name="VideoPlayer" component={VideoPlayerScreen} options={{ animation: 'fade', contentStyle: { backgroundColor: colors.text } }} />}
            {shown('DealerBranding') && <Stack.Screen name="DealerBranding" component={DealerBrandingScreen} />}
            {/* v1.5.14: the Docs step's live "Asset delivery photo" (a loan step, photo only; never the video flow). */}
            <Stack.Screen name="DocPhoto" component={DocPhotoScreen} options={{ animation: 'slide_from_bottom', gestureEnabled: false, contentStyle: { backgroundColor: colors.text } }} />
            {shown('DeliveryPhoto') && <Stack.Screen name="DeliveryPhoto" component={DeliveryPhotoScreen} options={{ animation: 'slide_from_bottom', gestureEnabled: false, contentStyle: { backgroundColor: colors.text } }} />}
            {shown('DeliveryCreative') && <Stack.Screen name="DeliveryCreative" component={DeliveryCreativeScreen} />}
            {shown('FestiveVideos') && <Stack.Screen name="FestiveVideos" component={FEATURES.festive ? FestiveVideosScreen : FeatureOff} />}
            {shown('FestiveCustomise') && <Stack.Screen name="FestiveCustomise" component={FEATURES.festive ? FestiveCustomiseScreen : FeatureOff} />}
            {shown('FestivePlayer') && <Stack.Screen name="FestivePlayer" component={FEATURES.festive ? FestivePlayerScreen : FeatureOff} options={{ gestureEnabled: false }} />}
            {shown('Help') && <Stack.Screen name="Help" component={HelpScreen} />}
          </Stack.Group>
        )}
        {/* Reels-style shorts feed: available signed in or out (Zippy can offer the sign-in short). */}
        <Stack.Group key="shared">
          {shown('ShortsFeed') && <Stack.Screen name="ShortsFeed" component={ShortsFeed}
            options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false, contentStyle: { backgroundColor: '#000' } }} />}
        </Stack.Group>
      </Stack.Navigator>
      <ZippyBubble route={route} />
      {/* One voice session for the whole app, with its bottom-right mic (VoiceMic) and live transcript; independent of Zippy. */}
      <VoiceHost route={route} />
    </NavigationContainer>
    </View>
  );
}
