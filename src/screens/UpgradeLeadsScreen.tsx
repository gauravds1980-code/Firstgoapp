import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Share, View } from 'react-native';
import { RouteProp, useFocusEffect, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { Chip, ExampleTag } from '../components/business';
import { Card, EmptyState, PressableScale, Text } from '../components/ui';
import { useToast } from '../components/Toast';
import { ZippyAvoid } from '../components/assistant/zippyAvoid';
import { ConsentRequestSheet, LeadRow, LeadSheet, SearchBar, type LeadSheetRow } from '../components/library';
import { SHOW_DEV_UI } from '../config/devFlags';
import type { RootStackParamList } from '../navigation/types';
import { delay } from '../services/mock';
import {
  applyLeadFilter, consentOf, consentRequestBody, fmtDate, fmtRate, LeadFilter, leadFilterCounts, leadsFor, LEAD_FILTERS, maskLeadMobile, OFFER_LABEL,
  OFFER_PRODUCT, searchLeads, shareCaption, sortLeads, stateOf, viewOf, type UpgradeLead,
} from '../services/upgradeLeads';
import { useApp } from '../state/AppState';
import { recordLeadEvent, useLeadsLocal } from '../state/stores';
import { colors, space } from '../theme/tokens';
import { haptic } from '../utils/haptics';
import { inr } from '../utils/finance';
import { customerOptions } from '../voice/customerMatch';
import { setLeadsOpenId } from '../voice/leadsVoice';
import { useVoiceStep } from '../voice/useAutoAdvance';
import { useVoiceDraft, voiceDraft } from '../voice/voiceDraft';
import { clearVoiceOptions, setVoiceOptions } from '../voice/voiceOptions';

const ROUTE = 'UpgradeLeads';
const WALK_IN = 'Customer at your desk? Use Scan QR or Search mobile instead — they give consent with the OTP on their phone.';
const fmtWhen = (iso: string) => {
  const t = new Date(iso);
  const h = t.getHours() % 12 || 12;
  return `${fmtDate(t)}, ${h}:${String(t.getMinutes()).padStart(2, '0')} ${t.getHours() < 12 ? 'AM' : 'PM'}`;
};

/**
 * v1.5.0 Feature 8 — Pre-approved upgrade leads (spec 08-preapproved-upgrade-leads.md, approved 29 Nov 2026).
 * Existing IDFC customers pre-approved for a top-up or an upgrade. Contact only with the customer's consent on file:
 * locked leads show a generic label (no name, no mobile) and one CTA, Send consent request (IDFC sends the notice).
 * Ready leads: Share offer (caption carries rate + fees), Call (number never shown), Start loan (existing Scan QR /
 * Search mobile journey). Blocked leads appear only under the Blocked chip, with no CTA.
 */
export default function UpgradeLeadsScreen() {
  const nav = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'UpgradeLeads'>>();
  const { profile, session, setProduct } = useApp();
  const dealerId = session?.dealerId ?? 'anon';
  const dealer = { name: session?.name ?? 'your dealership', branch: profile?.branch };
  const leads = useMemo(() => leadsFor(session?.mobile, profile), [session?.mobile, profile]);
  const local = useLeadsLocal(dealerId);
  const [filter, setFilter] = useState<LeadFilter>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [mode, setMode] = useState<'detail' | 'request'>('detail');
  const toast = useToast(4500);

  const counts = useMemo(() => leadFilterCounts(leads, local), [leads, local]);
  const shown = useMemo(() => {
    const inFilter = applyLeadFilter(sortLeads(leads, local), filter, local);
    return query.trim() ? searchLeads(inFilter, query, local) : inFilter;
  }, [leads, local, filter, query]);
  const open = leads.find((l) => l.id === openId) ?? null;
  const openState = open ? stateOf(open, local) : null;

  // Route params: Home card / voice ("ready leads dikhao" → filter, "consent request bhejo" → id + request).
  useEffect(() => {
    if (!params) return;
    if (params.filter) { setFilter(params.filter); setQuery(''); }
    if (params.id && leads.some((l) => l.id === params.id)) {
      setOpenId(params.id);
      setMode(params.request ? 'request' : 'detail');
    } else if (params.filter) setOpenId(null);
  }, [params?.at, params?.filter, params?.id, params?.request]); // eslint-disable-line react-hooks/exhaustive-deps

  // Voice: the open lead ("consent request bhejo"), unlocked rows only as customer options ("open Rahul Sharma").
  const focused = useIsFocused();
  useEffect(() => { setLeadsOpenId(focused ? openId : null); }, [openId, focused]);
  useEffect(() => () => setLeadsOpenId(null), []);
  useFocusEffect(useCallback(() => {
    const unlocked = shown.filter((l) => viewOf(l, local).unlocked);
    const token = setVoiceOptions(customerOptions(unlocked, (l) => ({ lan: l.id, name: l.customer })), ROUTE);
    return () => clearVoiceOptions(token);
  }, [shown, local]));
  const draft = useVoiceDraft();
  useEffect(() => {
    if (!focused || !draft?.slots.customerLan) return;
    const want = voiceDraft.take('customerLan');
    const l = want ? leads.find((x) => x.id === want) : undefined;
    if (l && viewOf(l, local).unlocked) { haptic.select(); setMode('detail'); setOpenId(l.id); }
  }, [draft, focused, leads, local]);

  const openLead = (id: string) => { haptic.select(); setMode('detail'); setOpenId(id); };
  const closeSheet = () => { setOpenId(null); setMode('detail'); };

  const share = async () => {
    if (!open) return;
    try {
      const r = await Share.share({ message: shareCaption(open, dealer, local) });
      if (r.action !== Share.dismissedAction) { recordLeadEvent(dealerId, 'contacted', open.id); toast.show(`Offer shared with ${open.customer}`); }
    } catch {
      toast.show('Could not open the share sheet. Try again.', 'error');
    }
  };
  const call = async () => {
    if (!open) return;
    try {
      await Linking.openURL(`tel:${open.mobile}`);
      recordLeadEvent(dealerId, 'contacted', open.id);
    } catch {
      toast.show('Calling is not available on this device.', 'error');
    }
  };
  const startLoan = () => {
    if (!open) return;
    setProduct(OFFER_PRODUCT[open.offer]);
    closeSheet();
    nav.navigate('ScanQr');
  };
  const sendRequest = async () => {
    if (!open) return;
    await delay(700);
    recordLeadEvent(dealerId, 'requested', open.id);
    haptic.success();
    toast.show('Consent request sent. IDFC FIRST Bank will notify the customer.');
    setMode('detail');
  };

  // Voice "proceed" / "aage chaliye": request sheet → Send request; Ready sheet → Share offer; awaiting → open the request.
  const sheetOpen = !!open && focused;
  useVoiceStep(!focused ? null : sheetOpen && mode === 'request'
    ? { route: ROUTE, sheet: 'lead-consent', cta: { id: 'lead-send-request', label: 'Send request', press: () => { void sendRequest(); } } }
    : sheetOpen && (openState === 'ready' || openState === 'contacted')
      ? { route: ROUTE, sheet: 'lead', extra: { customer: { name: open!.customer, lan: open!.id } }, cta: { id: 'lead-share', label: 'Share offer', press: () => { void share(); } } }
      : sheetOpen && openState === 'awaiting' && !local.requested[open!.id]
        ? { route: ROUTE, sheet: 'lead', cta: { id: 'lead-request', label: 'Send consent request', press: () => setMode('request') } }
        : sheetOpen ? { route: ROUTE, sheet: 'lead' } : { route: ROUTE, extra: { filter } });

  return (
    <JourneyScreen title="Upgrade leads" titleInBody assistant="leads" showTerms={false} toast={toast.toast?.text} toastTone={toast.toast?.tone}>
      <View style={{ gap: space.xxs }}>
        <Text variant="h1">Upgrade leads</Text>
        <Text variant="body" color={colors.textSecondary}>Existing IDFC customers pre-approved for a top-up or an upgrade</Text>
        <ExampleTag />
      </View>

      <View style={{ gap: space.sm }}>
        <SearchBar value={query} onChange={setQuery} />
        <ZippyAvoid style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {LEAD_FILTERS.map((c) => (
            <Chip key={c.id} label={c.label} count={String(counts[c.id])} on={filter === c.id} onPress={() => { haptic.select(); setFilter(c.id); }} />
          ))}
        </ZippyAvoid>
      </View>

      <Card style={{ padding: 0 }}>
        {leads.length === 0 ? (
          <EmptyState icon="account-plus-outline" title="No upgrade leads right now." body="Customers pre-approved for a top-up or an upgrade near you appear here." />
        ) : shown.length === 0 ? (
          <EmptyState icon="filter-remove-outline" title={query.trim() ? `No lead matches “${query.trim()}”` : filter === 'blocked' ? 'No blocked leads' : 'Nothing in this filter'}
            body={query.trim() ? 'Search finds customers whose consent is on file, by name or mobile.' : 'Leads move here as their consent changes.'}
            action={{ label: 'Show all leads', icon: 'format-list-bulleted', onPress: () => { setQuery(''); setFilter('all'); } }} />
        ) : shown.map((l, i) => (
          <LeadRow key={l.id} row={viewOf(l, local)} onPress={() => openLead(l.id)} last={i === shown.length - 1} />
        ))}
      </Card>
      <Text variant="caption" color={colors.textSecondary}>You see a customer's name and mobile only after they agree to be contacted. Amounts and rates are indicative.</Text>

      {open && openState && (
        <LeadSheet visible={mode === 'detail'} onClose={closeSheet} title={viewOf(open, local).title} subtitle={OFFER_LABEL[open.offer]} state={openState}
          rows={sheetRows(open, viewOf(open, local).unlocked)}
          consentLine={(() => { const c = consentOf(open, local); return c ? `Consent on file, ${fmtDate(c.at)} · ref ${c.ref}` : undefined; })()}
          requestedLine={local.requested[open.id] ? `Consent request sent ${fmtWhen(local.requested[open.id]!)}. You will see the name once they agree.` : undefined}
          expiredOn={fmtDate(open.validTill)} walkIn={WALK_IN}
          onShare={() => { void share(); }} onCall={() => { void call(); }} onStartLoan={startLoan} onRequest={() => setMode('request')}>
          {SHOW_DEV_UI && openState === 'awaiting' && local.requested[open.id] ? (
            <DemoControl label="Demo: customer approved the request" onPress={() => { recordLeadEvent(dealerId, 'approved', open.id); haptic.success(); toast.show('Customer approved. The lead is Ready.'); }} />
          ) : null}
          {SHOW_DEV_UI && (openState === 'ready' || openState === 'contacted') ? (
            <DemoControl label="Demo: customer withdrew consent" onPress={() => { recordLeadEvent(dealerId, 'withdrawn', open.id); haptic.error(); toast.show('Consent withdrawn. Stop contacting this customer.', 'error'); }} />
          ) : null}
        </LeadSheet>
      )}
      <ConsentRequestSheet visible={!!open && mode === 'request'} onClose={() => setMode('detail')}
        subject={open ? `${viewOf(open, local).title} · ${open.locality}` : ''} body={consentRequestBody(dealer)} walkIn={WALK_IN} onSend={sendRequest} />
    </JourneyScreen>
  );
}

/** Sheet rows: unlocked = full offer terms + existing vehicle + masked mobile; locked = offer, amount, validity, locality. */
function sheetRows(l: UpgradeLead, unlocked: boolean): LeadSheetRow[] {
  const base: LeadSheetRow[] = [{ label: 'Offer', value: OFFER_LABEL[l.offer] }, { label: 'Pre-approved amount', value: inr(l.amount), strong: true }];
  if (!unlocked) {
    return [...base, ...(l.feedState === 'blocked' ? [] : [{ label: 'Valid till', value: fmtDate(l.validTill) }]), { label: 'Locality', value: l.locality }];
  }
  return [
    ...base,
    ...(l.tenure ? [{ label: 'Tenure', value: `${l.tenure} months` }] : []),
    ...(l.emi ? [{ label: 'Indicative EMI', value: inr(l.emi) }] : []),
    ...(l.rate ? [{ label: 'Indicative rate', value: fmtRate(l.rate), caption: 'Indicative. Final rate is on the offer letter. A message you share must include the rate and fees.' }] : []),
    { label: 'Valid till', value: fmtDate(l.validTill) },
    { label: 'Existing vehicle', value: l.existingVehicle },
    { label: 'Locality', value: l.locality },
    { label: 'Mobile', value: maskLeadMobile(l.mobile) },
  ];
}

function DemoControl({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text variant="caption" color={colors.textMuted}>{label}</Text>
    </PressableScale>
  );
}
