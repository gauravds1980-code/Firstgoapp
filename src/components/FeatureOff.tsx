import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import { colors } from '../theme/tokens';

/**
 * 29 Nov 2026: stand-in for a screen whose feature is switched off (config/phases.ts FEATURES). A deep link or a stale
 * navigation lands here and goes straight back (or to Home on a cold start). Nothing of the feature is shown.
 */
export function FeatureOff() {
  const nav = useNavigation();
  useEffect(() => {
    if (nav.canGoBack()) nav.goBack();
    else nav.dispatch(StackActions.replace('Home'));
  }, [nav]);
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}><ActivityIndicator color={colors.primary} /></View>;
}
