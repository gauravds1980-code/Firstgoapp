import React from 'react';
import { View } from 'react-native';
import { Sheet } from '../Sheet';
import { Banner, Button, ReadOnlyRow, Text } from '../ui';
import { ConsentPill } from './ConsentPill';
import { colors, space } from '../../theme/tokens';
import type { ConsentState } from '../../services/upgradeLeads';

export interface LeadSheetRow { label: string; value: string; strong?: boolean; caption?: string }

/**
 * Design library (§9): the sheet for one lead. Title = full name (unlocked) or the generic label (locked); offer as
 * ReadOnlyRows; a Banner for the consent state; ONE primary CTA in the footer.
 *  Ready / Contacted: gold "Share offer", outline "Call", text "Start loan" (existing Scan QR / Search mobile journey).
 *  Awaiting: gold "Send consent request" only (or a sent note once requested).
 *  Expired / Blocked: no CTA.
 * Mobile stays masked on every sheet; Call uses the number without showing it. `children` = extra lines (tester controls).
 */
export function LeadSheet({ visible, onClose, title, subtitle, state, rows, consentLine, requestedLine, expiredOn, walkIn, onShare, onCall, onStartLoan, onRequest, children }: {
  visible: boolean; onClose: () => void; title: string; subtitle?: string; state: ConsentState; rows: LeadSheetRow[];
  /** "Consent on file, 12 Nov 2026" (unlocked only). */
  consentLine?: string;
  /** "Consent request sent, 24 Nov 2026, 11:30 AM" (awaiting, after the dealer sent one). */
  requestedLine?: string;
  expiredOn?: string;
  /** Walk-in caption (Ready and Awaiting). */
  walkIn?: string;
  onShare: () => void; onCall: () => void; onStartLoan: () => void; onRequest: () => void;
  children?: React.ReactNode;
}) {
  const unlocked = state === 'ready' || state === 'contacted' || state === 'converted';
  const footer = unlocked && state !== 'converted' ? (
    <>
      <Button label="Share offer" icon="share-variant" onPress={onShare} />
      <Button label="Call" icon="phone-outline" variant="secondary" onPress={onCall} accessibilityHint="Calls the customer. The number is not shown." />
      <Button label="Start loan" variant="ghost" onPress={onStartLoan} accessibilityHint="Opens Scan QR to start this customer's loan" />
    </>
  ) : state === 'awaiting' && !requestedLine ? (
    <Button label="Send consent request" icon="send-outline" onPress={onRequest} />
  ) : undefined;
  return (
    <Sheet visible={visible} onClose={onClose} title={title} subtitle={subtitle} footer={footer}>
      <View style={{ flexDirection: 'row' }}><ConsentPill state={state} /></View>
      <View>
        {rows.map((r) => (
          <View key={r.label}>
            <ReadOnlyRow label={r.label} value={r.value} strong={r.strong} />
            {r.caption ? <Text variant="caption" color={colors.textSecondary} style={{ marginTop: -space.xxs, marginBottom: space.xs }}>{r.caption}</Text> : null}
          </View>
        ))}
      </View>
      {state === 'expired' ? (
        <Banner tone="warning" title={`This offer ended on ${expiredOn ?? ''}.`} body="Contact is off for an expired offer." />
      ) : state === 'blocked' ? (
        <Banner tone="warning" title="Do not contact this customer." body="Consent was withdrawn or the customer is on do-not-disturb. The app cannot delete a message you already sent." />
      ) : unlocked ? (
        <Banner tone="info" title="Consent on file. You can contact this customer about this offer." body={consentLine} />
      ) : (
        <Banner tone="warning" title="Consent is needed before this customer's name or mobile is shared with you." body={requestedLine} />
      )}
      {walkIn && (state === 'ready' || state === 'contacted' || state === 'awaiting') ? <Text variant="caption" color={colors.textSecondary}>{walkIn}</Text> : null}
      {children}
    </Sheet>
  );
}
