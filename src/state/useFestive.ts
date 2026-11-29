/**
 * v1.5.0 Feature 7: the signed-in dealer's festive context in one hook (dealer master scope, local creatives and
 * suggestion states, the demo clock), so the calendar, Customise, the player and the Home card agree.
 */
import { useMemo } from 'react';
import { festiveDealerFor } from '../services/festive';
import { useApp } from './AppState';
import { festiveNow, useFestive, useFestiveDemoAt } from './festiveStore';

export function useFestiveContext() {
  const { session, profile } = useApp();
  const dealerId = session?.dealerId ?? 'anon';
  const mobile = session?.mobile;
  const dealer = useMemo(() => festiveDealerFor(mobile, session?.name, profile), [mobile, session?.name, profile]);
  const local = useFestive(dealerId, mobile);
  const demoAt = useFestiveDemoAt();
  const now = useMemo(() => (demoAt ? new Date(demoAt) : festiveNow()), [demoAt]);
  return { dealerId, mobile, dealer, local, now, demoAt };
}
