import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { ExampleTag } from '../components/business';
import { Banner, Card, EmptyState, Pill, PressableScale, Segmented, Text } from '../components/ui';
import { IconWell } from '../components/phosphor';
import { useToast } from '../components/Toast';
import { CreativeCard, FestiveReadyCard } from '../components/library';
import { SHOW_DEV_UI } from '../config/devFlags';
import {
  alreadyMade, autoPrepared, calendarView, dateCaption, dayLabel, effectiveStatus, festivalById, festivalsFor, festPill, heroModels, inDays, daysUntil,
  readyFestivals, STATE_NAME, SUGGESTION_PILL, VIDEO_STATUS_LABEL, type Festival,
} from '../services/festive';
import { useAlertPrefs } from '../state/stores';
import { moveSuggestion, setFestiveDemoAt, snoozeSuggestion } from '../state/festiveStore';
import { useFestiveContext } from '../state/useFestive';
import { creativeChrome, videoStatusTone } from '../theme/library';
import { colors, space, touch } from '../theme/tokens';
import { haptic } from '../utils/haptics';

const PREPARED_LABEL = { greeting: 'Greeting', offer: 'Festive offer', delivery: 'Assured delivery' } as const;
/** Dev-only demo dates: the real clock, and the spec's Ready-for-Ganpati scenario (14 Aug 2027, 8:00 AM IST). */
const DEMO_DATES = [{ value: 'today', label: 'Today', iso: null }, { value: 'ganpati', label: '14 Aug 2027', iso: '2027-08-14T08:00:00+05:30' }] as const;

/**
 * v1.5.0 Feature 7 — Festive videos calendar (spec 07-festive-videos.md (c), boom://videos/festive). Ready for
 * {festival} blocks at lead time, Coming up (applicable festivals in the next 60 days, soonest first), Later in the
 * year for the dealer's own state, Already made. Filtered by the dealer's state from the dealer master + national.
 */
export default function FestiveVideosScreen() {
  const nav = useNavigation();
  const { dealerId, mobile, dealer, local, now, demoAt } = useFestiveContext();
  const prefs = useAlertPrefs(dealerId);
  const { toast, show } = useToast();
  const [showDismissed, setShowDismissed] = useState(false);
  const view = useMemo(() => calendarView(dealer.stateCode, now, dealer.trades), [dealer.stateCode, dealer.trades, now]);
  const ready = useMemo(() => readyFestivals(dealer.stateCode, now, local.suggestions, dealer.trades), [dealer.stateCode, dealer.trades, now, local.suggestions]);
  const dismissed = useMemo(() => festivalsFor(dealer.stateCode, dealer.trades).filter((f) => effectiveStatus(f, local.suggestions[f.id], now) === 'dismissed'),
    [dealer.stateCode, dealer.trades, local.suggestions, now]);
  const made = useMemo(() => alreadyMade(local.creatives, now), [local.creatives, now]);
  const brand = dealer.brands[0];
  const open = (f: Festival) => nav.navigate('FestiveCustomise', { festivalId: f.id });
  const stateName = dealer.stateCode ? STATE_NAME[dealer.stateCode] ?? dealer.stateCode : undefined;

  const row = (f: Festival, i: number) => {
    const pill = festPill(f);
    return (
      <PressableScale key={f.id} onPress={() => open(f)} disabled={pill.disabled} dimDisabled={false} accessibilityRole="button"
        accessibilityState={{ disabled: pill.disabled }} accessibilityLabel={`${f.name}. ${dateCaption(f, now)}. ${pill.label}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min + 8, paddingVertical: space.xs, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
        <IconWell name={f.glyph} bg={creativeChrome.festWell} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" numberOfLines={1}>{f.name}</Text>
          <Text variant="caption" color={colors.textSecondary}>{dateCaption(f, now)}</Text>
          {f.regions !== 'ALL' ? <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{f.regionLabel}</Text> : null}
        </View>
        <Pill label={pill.label} tone={pill.tone} />
      </PressableScale>
    );
  };

  return (
    <JourneyScreen title="Festive videos" assistant="home" showTerms={false} toast={toast?.text} toastTone={toast?.tone}>
      <View style={{ gap: space.xxs }}>
        <Text variant="h2" accessibilityRole="header">Festive videos</Text>
        <Text variant="body" color={colors.textSecondary}>Greetings with your dealership name. Ready before the day.</Text>
      </View>
      <ExampleTag />
      {SHOW_DEV_UI ? (
        <View style={{ gap: space.xxs }}>
          <Text variant="overline" color={colors.textSecondary}>Demo date</Text>
          <Segmented options={DEMO_DATES.map((d) => ({ value: d.value, label: d.label }))} value={demoAt ? 'ganpati' : 'today'}
            onChange={(v) => setFestiveDemoAt(DEMO_DATES.find((d) => d.value === v)?.iso ?? null)} />
        </View>
      ) : null}
      {!prefs.promo.switches.festive ? (
        <Banner tone="info" title="Festival alerts are off." body={'Turn on "Festive campaigns" in Notification settings.'} />
      ) : null}

      {ready.map((f) => {
        const st = effectiveStatus(f, local.suggestions[f.id], now);
        const snoozed = local.suggestions[f.id]?.snoozedUntil;
        const n = daysUntil(f.date, now);
        return (
          <FestiveReadyCard key={f.id} festival={f.name} glyph={f.glyph} caption={`${dayLabel(f.date, now)} · ${inDays(n)}`}
            status={SUGGESTION_PILL[st]} items={autoPrepared(f).map((k) => ({ id: k, label: PREPARED_LABEL[k] }))}
            prefilled={`Pre-filled with your name${brand && heroModels(brand).length ? `, ${brand.name} models (${heroModels(brand).map((m) => m.name).join(' + ')})` : ''} and theme. Nothing is posted until you finalise.`}
            snoozedNote={snoozed && new Date(snoozed).getTime() > now.getTime() ? `Reminder snoozed until ${dayLabel(snoozed.slice(0, 10), now)}.` : undefined}
            onReview={() => open(f)} onOpenItem={(id) => nav.navigate('FestiveCustomise', { festivalId: f.id, offer: id !== 'greeting' })}
            onSnooze={() => { haptic.select(); snoozeSuggestion(dealerId, mobile, f.id, now); show('Snoozed for 3 days. No extra reminder is added.'); }}
            onDismiss={() => { moveSuggestion(dealerId, mobile, f.id, 'dismissed'); show(`${f.name} dismissed. No more reminders.`); }} />
        );
      })}
      {dismissed.length ? (
        <PressableScale onPress={() => setShowDismissed((v) => !v)} accessibilityRole="button" style={{ minHeight: touch.min, justifyContent: 'center' }}>
          <Text variant="label" color={creativeChrome.link}>{showDismissed ? 'Hide dismissed' : `Dismissed (${dismissed.length})`}</Text>
        </PressableScale>
      ) : null}
      {showDismissed ? dismissed.map((f) => (
        <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Text variant="body" style={{ flex: 1 }}>{f.name}</Text>
          <PressableScale onPress={() => moveSuggestion(dealerId, mobile, f.id, 'suggested')} accessibilityRole="button" accessibilityLabel={`Undo dismiss ${f.name}`}
            style={{ minHeight: touch.min, justifyContent: 'center' }}>
            <Text variant="label" color={creativeChrome.link}>Undo</Text>
          </PressableScale>
        </View>
      )) : null}

      <View style={{ gap: space.xs }}>
        <Text variant="overline" color={colors.textSecondary}>Coming up</Text>
        {view.comingUp.length ? <Card style={{ paddingVertical: space.xs }}>{view.comingUp.map(row)}</Card>
          : <Card><EmptyState icon="calendar-blank-outline" title="No festivals in the next 60 days." body="New festivals appear here as their date comes near." /></Card>}
      </View>

      {view.later.length ? (
        <View style={{ gap: space.xs }}>
          <Text variant="overline" color={colors.textSecondary}>Later{stateName ? ` · ${stateName}` : ''}</Text>
          <Card style={{ paddingVertical: space.xs }}>{view.later.map(row)}</Card>
        </View>
      ) : null}

      {made.length ? (
        <View style={{ gap: space.xs }}>
          <Text variant="overline" color={colors.textSecondary}>Already made</Text>
          <Card style={{ paddingVertical: 0 }}>
            {made.map((c, i) => {
              const f = festivalById(c.festivalId);
              return (
                <CreativeCard key={c.id} title={c.title} format={c.format} last={i === made.length - 1}
                  caption={`${f ? dayLabel(f.date, now) : ''} · ${c.offer ? 'Offer' : 'Greeting'}`}
                  status={{ label: VIDEO_STATUS_LABEL[c.status], tone: videoStatusTone[c.status] }}
                  onPress={() => nav.navigate('FestivePlayer', { creativeId: c.id })} />
              );
            })}
          </Card>
        </View>
      ) : null}

      <Text variant="caption" color={colors.textSecondary}>
        Dates are examples. IDFC Marketing owns the calendar.{stateName ? ` Showing national festivals and ${stateName}.` : ' Showing national festivals only (no state on your profile).'}
      </Text>
    </JourneyScreen>
  );
}
