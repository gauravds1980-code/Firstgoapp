import React from 'react';
import { View } from 'react-native';
import { Sheet } from '../Sheet';
import { Banner, Button, Field, Icon, ReadOnlyRow, Text } from '../ui';
import { ConsentCheckbox } from './ConsentCheckbox';
import { Timeline, type TimelineItem } from './Timeline';
import { disclosureTone } from '../../theme/library';
import { colors, radius, space } from '../../theme/tokens';

export type PublishState = 'notConnected' | 'connected' | 'needsReconnect' | 'posting' | 'posted' | 'failed';

/**
 * Design library §7 `InstagramPublishSheet`: Posting as / Account rows, caption Field (editable opening and hashtags,
 * max 2,200), the locked lines (brand line, bank line: lock glyph, not editable), the one-time "I am posting this as my
 * dealership" tick, a "Say yes" Banner, gold Post + secondary Copy caption. States: Not connected (Connect / Share
 * instead), Needs reconnect, Posting (three steps, cannot be dragged away), Posted, Failed.
 */
export function InstagramPublishSheet({ visible, onClose, subtitle, handle, state, caption, onCaption, maxLength, lockedLines, ackNeeded, ack, onAck, onPost, onConnect, onCopy, onShareInstead, postingStep }: {
  visible: boolean; onClose: () => void; subtitle: string; handle?: string; state: PublishState; caption: string; onCaption: (v: string) => void; maxLength: number;
  lockedLines: string[]; ackNeeded: boolean; ack: boolean; onAck: (v: boolean) => void; onPost: () => void; onConnect: () => void; onCopy: () => void; onShareInstead: () => void;
  postingStep: number;
}) {
  const steps: TimelineItem[] = ['Uploading', 'Processing', 'Publishing'].map((t, i) => ({ key: t, title: t, state: i < postingStep ? 'done' : i === postingStep ? 'current' : 'future' }));
  const footer = state === 'notConnected' ? (
    <><Button label="Connect Instagram" icon="instagram" onPress={onConnect} /><Button label="Share instead" variant="secondary" onPress={onShareInstead} /></>
  ) : state === 'needsReconnect' ? (
    <><Button label="Reconnect Instagram" icon="instagram" onPress={onConnect} /><Button label="Share instead" variant="secondary" onPress={onShareInstead} /></>
  ) : state === 'posted' ? (
    <><Button label="View on Instagram" icon="open-in-new" onPress={onClose} /><Button label="Done" variant="secondary" onPress={onClose} /></>
  ) : state === 'failed' ? (
    <><Button label="Try again" icon="refresh" onPress={onPost} /><Button label="Share instead" variant="secondary" onPress={onShareInstead} /></>
  ) : (
    <><Button label="Post to Instagram" icon="instagram" onPress={onPost} loading={state === 'posting'} disabled={ackNeeded && !ack} />
      <Button label="Copy caption" icon="content-copy" variant="secondary" onPress={onCopy} disabled={state === 'posting'} /></>
  );
  return (
    <Sheet visible={visible} onClose={state === 'posting' ? () => {} : onClose} title="Post to Instagram" subtitle={subtitle} footer={footer}>
      <View>
        <ReadOnlyRow label="Posting as" value={handle ?? 'Not connected'} />
        <ReadOnlyRow label="Account" value={state === 'notConnected' ? 'Not connected' : state === 'needsReconnect' ? 'Needs reconnect' : 'Connected'} />
      </View>
      {state === 'needsReconnect' ? <Banner tone="warning" title="Instagram needs reconnecting" body="Meta's login opens in your browser. FIRSTgo never asks for your password." /> : null}
      {state === 'notConnected' ? <Banner tone="info" title="Connect your dealership's Instagram" body="Meta's login opens in your browser. FIRSTgo never asks for your password." /> : null}
      {state === 'posting' ? <Timeline items={steps} /> : null}
      {state === 'posted' ? <Banner tone="success" title="Posted to Instagram" body="Saved against the customer's consent." /> : null}
      {state === 'failed' ? <Banner tone="danger" title="Could not post" body="Instagram did not accept the upload. Try again or share instead." /> : null}
      {state === 'connected' || state === 'failed' ? (
        <>
          <Field label="Caption" value={caption} onChangeText={(t) => onCaption(t.slice(0, maxLength))} multiline maxLength={maxLength} hint={`${caption.length}/${maxLength}. You can edit the words and hashtags.`} />
          <View style={{ gap: space.xs, borderWidth: 1.5, borderColor: disclosureTone.border, borderRadius: radius.sm, padding: space.sm }} accessible accessibilityLabel={`Locked lines. ${lockedLines.join('. ')}`}>
            {lockedLines.map((l) => (
              <View key={l} style={{ flexDirection: 'row', gap: space.xs }}>
                <Icon name="lock" size={14} color={disclosureTone.lock} style={{ marginTop: 1 }} />
                <Text variant="caption" color={disclosureTone.text} style={{ flex: 1 }}>{l}</Text>
              </View>
            ))}
          </View>
          {ackNeeded ? <ConsentCheckbox checked={ack} onChange={onAck} label="I am posting this as my dealership." caption="Asked once per template version." /> : null}
          <Banner tone="info" title="Say “yes” to post, or tap the button." />
        </>
      ) : null}
      {state === 'connected' ? <Text variant="caption" color={colors.textSecondary}>Every post is saved against the customer's consent.</Text> : null}
    </Sheet>
  );
}
