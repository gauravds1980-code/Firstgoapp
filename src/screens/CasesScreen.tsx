import React, { useMemo } from 'react';
import { View } from 'react-native';
import { JourneyScreen } from '../components/Screen';
import { ZippyAvoid } from '../components/assistant/zippyAvoid';
import { DateFilterBar, ExampleTag, inrShort, StatCard } from '../components/business';
import { Card, EmptyState, PressableScale, ROW_GLASS, RowList, Text, rowTile } from '../components/ui';
import { CaseDetailSheet, useCaseRows } from '../components/CaseDetailSheet';
import { IconWell } from '../components/phosphor';
import { useNavigation } from '@react-navigation/native';
import { PRODUCTS } from '../config/products';
import { casesFor, fmtDateShort } from '../services/business';
import { NB_HYPHEN } from '../navigation/types';
import { useApp } from '../state/AppState';
import { inRange, presetRange, useDateRange } from '../state/stores';
import { colors, space } from '../theme/tokens';
import { inr } from '../utils/finance';
import { DEMO_GLASS, DEMO_HIDE_SCAN_QR } from '../config/demo';

/** Cases done = loans disbursed in the selected range (example data). */
export default function CasesScreen() {
  const nav = useNavigation();
  const { profile, categories } = useApp();
  const [range, setRange] = useDateRange();
  const all = useMemo(() => casesFor(profile), [profile]);
  const cases = useMemo(() => all.filter((c) => inRange(c.disbursedOn, range)), [all, range]);
  // v1.4.5 S2.7: rows open the loan (tap or voice "open Rahul Sharma").
  const rows = useCaseRows('Cases', cases);
  const amt = cases.reduce((t, c) => t + c.amount, 0);
  // "12 Two Wheeler · 3 Car · 2 Commercial Vehicle" — only when the dealer has more than one product.
  const mix = categories.length > 1 ? categories.map((p) => `${cases.filter((c) => c.product === p).length} ${PRODUCTS[p].label}`).join(' · ') : undefined;
  return (
    <JourneyScreen title="Cases done" titleInBody assistant="cases" showTerms={false}>
      <View style={{ gap: space.xxs }}>
        <Text variant="h1">Cases done</Text>
        <Text variant="body" color={colors.textSecondary}>Loans disbursed through your dealership</Text>
        <ExampleTag />
      </View>
      <DateFilterBar />
      <ZippyAvoid style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <StatCard label="Cases disbursed" value={String(cases.length)} sub={cases.length ? mix : undefined} />
        <StatCard label="Amount disbursed" value={inrShort(amt)} sub={cases.length ? `avg ${inrShort(amt / cases.length)}` : undefined} />
      </ZippyAvoid>
      {/* v1.5.13-demo: RowList = each case its own glass tile (flag off: one card with dividers, as before). */}
      <RowList empty={cases.length === 0 && (
          <EmptyState icon="file-check-outline" title="No cases disbursed in this range"
            body={range.preset === 'thisMonth' ? 'Your first disbursal this month shows up here. Check last month, or start a new loan.' : 'Try a wider date range, or start a new loan.'}
            action={range.preset === 'thisMonth' ? { label: 'Show last month', icon: 'calendar-arrow-left', onPress: () => setRange(presetRange('lastMonth')) } : (DEMO_HIDE_SCAN_QR ? { label: 'Start a new loan', icon: 'cellphone-text', onPress: () => nav.navigate('SearchMobile', { stage: 'enter' }) } : { label: 'Start a new loan', icon: 'qrcode-scan', onPress: () => nav.navigate('ScanQr') })} />
        )}>
        {cases.map((c, i) => (
          <PressableScale key={c.lan} glass={ROW_GLASS} onPress={() => rows.openLan(c.lan)} accessibilityRole="button" accessibilityLabel={`${c.customer}, ${c.vehicle}, ${inr(c.amount)}. Open loan`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, ...rowTile(i === cases.length - 1) }}>
            {/* design-a: Phosphor fill glyph in the Cases (navy) well, white glyph ≥ 7.4:1. */}
            <IconWell name={c.product} bg={colors.tileNavy} glass={DEMO_GLASS.tiles} />
            {/* v1.3.0: vehicle on its own line; ID + short date (no year in the current year) on the next. */}
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text variant="bodyStrong">{c.customer}</Text>
              <Text variant="caption" color={colors.textSecondary}>{c.vehicle}</Text>
              <Text variant="caption" color={colors.textSecondary}>{c.lan.replace('-', NB_HYPHEN)} · Disbursed {fmtDateShort(c.disbursedOn).replace(' ', '\u00A0')}</Text>
            </View>
            {/* design-151: no "Disbursed" pill — every row on Cases done is disbursed; the pill only squeezed the date onto
                its own line ("Disbursed 24 / Nov"). */}
            <ZippyAvoid style={{ alignItems: 'flex-end', flexShrink: 0 }}>
              <Text variant="bodyStrong" style={{ fontVariant: ['tabular-nums'] }}>{inr(c.amount)}</Text>
            </ZippyAvoid>
          </PressableScale>
        ))}
      </RowList>
      <CaseDetailSheet c={rows.open} onClose={() => rows.openLan(null)} />
    </JourneyScreen>
  );
}
