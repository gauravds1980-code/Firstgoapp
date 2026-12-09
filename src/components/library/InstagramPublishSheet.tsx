import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '../Sheet';
import { InstagramMark } from '../InstagramMark';
import { DEMO_INSTAGRAM_ICON } from '../../config/demo';
import { Banner, Button, Field, ReadOnlyRow, Text } from '../ui';
import { ConsentCheckbox } from './ConsentCheckbox';
import { Timeline, type TimelineItem } from './Timeline';
import { DisclosureStrip } from './DisclosureStrip';
import { colors, space } from '../../theme/tokens';
import { buildCaption, CAPTION_MAX, fmtDay, type Creative, type CreativeDealer } from '../../services/creatives';

type Phase = 'compose' | 'posting' | 'posted' | 'failed';
const STEPS = ['Uploading', 'Processing', 'Publishing'];

/**
 * Design library §7 InstagramPublishSheet. Caption = editable part (headline, offer line, sub-text, hashtags) + locked
 * lines (brand line, dealer-offer line, bank text) that cannot be edited or removed. The acknowledgement "I am posting
 * this as my dealership, and I will honour this offer" is asked once per template version. States: Not connected,
 * Needs reconnect, Connected, Posting (three steps; not dismissable), Posted, Failed. DEMO: publishing is simulated, no
 * call to Meta.
 */
export function InstagramPublishSheet({ visible, creative, dealer, acked, onAck, onClose, onPosted, onShareInstead, onConnect, caption: captionOverride, reelLength }: {
  visible: boolean; creative: Creative; dealer: CreativeDealer; acked: boolean; onAck: () => void; onClose: () => void;
  onPosted: (url: string) => void; onShareInstead: () => void; onConnect: () => void;
  /** Feature 12: a caption built by the creative's own template (delivery), instead of buildCaption. */
  caption?: { editable: string; locked: string[] };
  /** v1.5.8-demo: the reel's real length ("0:58" for the pre-rendered Elisha video); default 0:20. */
  reelLength?: string;
}) {
  const cap = dealer.name ? (captionOverride ?? buildCaption(creative, dealer)) : null;
  const [caption, setCaption] = useState(cap?.editable ?? '');
  const [tick, setTick] = useState(acked);
  const [phase, setPhase] = useState<Phase>('compose');
  const [step, setStep] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => { if (visible) { setCaption(cap?.editable ?? ''); setTick(acked); setPhase('compose'); setStep(0); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [visible, creative.id]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const ig = dealer.instagram;
  const post = () => {
    if (!tick) return;
    if (!acked) onAck();
    setPhase('posting'); setStep(0);
    timers.current = [900, 1900, 2800].map((ms, i) => setTimeout(() => {
      if (i < 2) setStep(i + 1);
      else { setPhase('posted'); onPosted(`https://www.instagram.com/${ig.handle ?? ''}/`); }
    }, ms));
  };
  const items: TimelineItem[] = STEPS.map((t, i) => ({ key: t, title: t, state: phase === 'posted' || i < step ? 'done' : i === step ? 'current' : 'future' }));
  const lockedTotal = cap ? cap.locked.join('\n').length + 2 : 0;
  const kindWord = creative.format === 'video' ? `Reel · ${reelLength ?? '0:20'}` : 'Image post (JPEG)';

  let footer: React.ReactNode;
  if (!dealer.name) footer = <Button label="Post to Instagram" disabled onPress={() => undefined} />;
  else if (ig.state === 'none') footer = <><Button label="Connect Instagram" icon="instagram" onPress={onConnect} /><Button label="Share instead" variant="secondary" onPress={onShareInstead} /></>;
  else if (ig.state === 'reconnect') footer = <><Button label="Reconnect Instagram" icon="instagram" onPress={onConnect} /><Button label="Share instead" variant="secondary" onPress={onShareInstead} /></>;
  else if (phase === 'posting') footer = <Button label="Posting…" loading onPress={() => undefined} />;
  else if (phase === 'posted') footer = <Button label="Done" onPress={onClose} />;
  else if (phase === 'failed') footer = <><Button label="Try again" onPress={post} /><Button label="Share instead" variant="secondary" onPress={onShareInstead} /></>;
  else footer = <Button label="Post to Instagram" icon="instagram" onPress={post} disabled={!tick || !caption.trim()} />;

  return (
    <Sheet visible={visible} onClose={phase === 'posting' ? () => undefined : onClose} title="Post to Instagram" subtitle={`${creative.title} · ${kindWord}`} footer={footer} titleIcon={DEMO_INSTAGRAM_ICON ? <InstagramMark size={36} /> : undefined}>
      {!dealer.name ? <Banner tone="danger" icon="alert-circle" title="Dealer name missing" body="A caption without your dealership name cannot be posted. Contact IDFC to fix your profile." /> : null}
      <ReadOnlyRow label="Posting as" value={ig.handle ? `@${ig.handle}` : 'Not connected'} />
      <ReadOnlyRow label="Account" value={ig.state === 'connected' ? `Connected${ig.renewsOn ? ` · renews by ${fmtDay(ig.renewsOn)}` : ''}` : ig.state === 'reconnect' ? 'Needs reconnect' : 'Not connected'} />
      {ig.state === 'reconnect' ? <Banner tone="warning" icon="alert" title="Needs reconnect" body="Instagram asked you to sign in again. Your creative stays Ready; nothing is lost." /> : null}
      {ig.state === 'none' ? <Text variant="caption" color={colors.textSecondary}>Instagram's own login page opens in your browser. FIRSTgo never sees your password.</Text> : null}
      {phase === 'posting' || phase === 'posted' ? <Timeline items={items} /> : null}
      {phase === 'posted' ? <Banner tone="success" icon="check-circle" title="Posted" body={`Posted to @${ig.handle}. Demo: simulated, nothing was sent to Instagram.`} /> : null}
      {phase === 'compose' && cap ? (
        <View style={{ gap: space.sm }}>
          <Field label="Caption" multiline value={caption} onChangeText={(t) => setCaption(t.slice(0, CAPTION_MAX - lockedTotal))} hint={`${caption.length + lockedTotal}/${CAPTION_MAX} · headline, lines and hashtags are editable`} />
          <DisclosureStrip title="Added to every caption (locked)" dealerOffer={cap.locked.slice(0, -1).join('\n')} text={cap.locked[cap.locked.length - 1]!} />
          {!acked ? (
            <ConsentCheckbox checked={tick} onChange={setTick} label={`I am posting this as my dealership${creative.kind === 'offer' ? ', and I will honour this offer' : ''}.`}
              caption={`Asked once for template ${creative.templateId} v${creative.templateVersion}. Saved with a time stamp.`} />
          ) : <Text variant="caption" color={colors.textSecondary}>You confirmed you post this template as your dealership.</Text>}
          {ig.state === 'connected' ? <Banner tone="info" icon="gesture-tap" title="Tap Post to Instagram to post" body="Demo: publishing is simulated, with no call to Meta." /> : null}
        </View>
      ) : null}
    </Sheet>
  );
}
