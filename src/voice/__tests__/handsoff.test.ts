/**
 * v1.4.5 S2.5–S2.7 hands-off screens: Asset "Confirm & start KYC" voice-confirm, TA drawdown amount + Continue +
 * voice-confirmed disburse (and TA repay Pay), SearchMobile / DealerLogin auto-send OTP, Cases / Portfolio rows.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveOnPhone } from '../optionResolver';
import { parseResponse } from '../sttClient';
import { decideAdvance, resolveAdvance, type VoiceStepSpec } from '../voiceStep';

const asset = (blocked = false): VoiceStepSpec => ({ route: 'Asset', extra: { loanAmount: 100000 },
  cta: { id: 'confirm-kyc', label: 'Confirm & start KYC', destructive: true, enabled: !blocked, confirmPrompt: 'Confirm and start KYC?',
    hint: 'EMI ₹6,100 is above the ₹5,000 UPI AutoPay cap. Say 36 months, or lower the loan amount.', press: () => {} } });

test('Asset: proceed / confirm / start KYC / aage chaliye = spoken confirm "Confirm and start KYC?"; never automatic', () => {
  for (const t of ['proceed', 'confirm', 'start KYC', 'aage chaliye', 'go ahead', 'आगे चलिए']) {
    const c = resolveAdvance(t, asset())!;
    assert.equal(c.autoExecute, false, t);
    const d = decideAdvance(c, asset());
    assert.equal(d.kind, 'confirm', t);
    assert.equal(d.kind === 'confirm' && d.prompt, 'Confirm and start KYC?', t);
  }
  // A spoken yes after the server's question arrives as confirmed:true → press.
  const yes = parseResponse({ intent: 'ADVANCE', confidenceBand: 'auto', autoExecute: true, autoReason: 'advance_confirmed', method: 'advance', action: { type: 'advance', route: 'Asset', cta: 'confirm-kyc', destructive: true, confirmed: true } });
  assert.equal(decideAdvance(yes, asset()).kind, 'press');
});

test('Asset: blocked over the UPI cap → the reason, no press; a loan amount phrase is still SET_LOAN_AMOUNT', () => {
  const d = decideAdvance(resolveAdvance('proceed', asset(true))!, asset(true));
  assert.deepEqual(d, { kind: 'blocked', text: 'EMI ₹6,100 is above the ₹5,000 UPI AutoPay cap. Say 36 months, or lower the loan amount.' });
  assert.equal(resolveAdvance('loan amount 1 lakh', asset()), null);
  const c = resolveOnPhone('loan amount 1 lakh', { screen: 'Asset', fields: [{ id: 'loan-amount', kind: 'amount', min: 30000, max: 150000, step: 5000, value: 135000 }] })!;
  assert.equal(c.intent, 'SET_LOAN_AMOUNT');
});
