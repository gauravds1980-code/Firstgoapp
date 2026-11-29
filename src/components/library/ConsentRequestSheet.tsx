import React from 'react';
import { Sheet } from '../Sheet';
import { Button, Text } from '../ui';
import { colors } from '../../theme/tokens';

/**
 * Design library (§9): confirms IDFC FIRST Bank will send the customer a consent notice. No customer PII beyond the
 * generic label already on the locked card. Gold "Send request", enabled at once; not destructive, so no Confirm.
 * Voice `proceed` / `aage chaliye` presses it (the screen registers the voice step).
 */
export function ConsentRequestSheet({ visible, onClose, subject, body, walkIn, onSend }: {
  visible: boolean; onClose: () => void; subject: string; body: string; walkIn?: string; onSend: () => Promise<void> | void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Send consent request" subtitle={subject}
      footer={<Button label="Send request" icon="send-outline" onPress={onSend} />}>
      <Text variant="body">{body}</Text>
      {walkIn ? <Text variant="caption" color={colors.textSecondary}>{walkIn}</Text> : null}
    </Sheet>
  );
}
