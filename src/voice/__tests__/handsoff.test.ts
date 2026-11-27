/**
 * v1.4.5 S2.5–S2.7 hands-off screens: Asset "Confirm & start KYC" voice-confirm, TA drawdown amount + Continue +
 * voice-confirmed disburse (and TA repay Pay), SearchMobile / DealerLogin auto-send OTP, Cases / Portfolio rows.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveOnPhone } from '../optionResolver';
import { parseResponse } from '../sttClient';
import { autoToastText, planTarget, shouldAutoExecute, slotsForSelect, undoSlotsFor } from '../voiceLogic';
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

const DD = { screen: 'TaInf', fields: [{ id: 'ta-repay', kind: 'amount' as const, utilised: 450000 },
  { id: 'drawdown-amount', kind: 'amount' as const, label: 'Drawdown amount', min: 50000, max: 450000, step: 10000, value: 100000 }],
  context: { route: 'TaInf', sheet: 'disburse', step: 'amount' } };

test('TA drawdown amount: "2 lakh" / "disburse 2 lakh" fill at once with Undo and move on; over available → Set ₹4,50,000?', () => {
  for (const t of ['2 lakh', 'disburse 2 lakh', 'draw 200000', 'do lakh']) {
    const c = resolveOnPhone(t, DD)!;
    assert.equal(c.intent, 'SET_DRAWDOWN_AMOUNT', t);
    assert.equal(c.responseText, 'Drawdown amount set to ₹2,00,000.', t);
    assert.ok(shouldAutoExecute(c, false), t);
    const st = planTarget(c);
    assert.ok(st.kind === 'select');
    if (st.kind !== 'select') continue;
    assert.deepEqual(slotsForSelect(st), { drawdownAmount: 200000, drawdownAdvance: true });
    assert.deepEqual(undoSlotsFor(st), ['drawdown']);
    assert.equal(autoToastText(c, st), 'Drawdown ₹2,00,000');
  }
  const over = resolveOnPhone('5 lakh', DD)!;
  assert.equal(over.status, 'clarify');
  assert.equal(over.responseText, '₹5,00,000 is above your available ₹4,50,000. Set ₹4,50,000?');
  const under = resolveOnPhone('20000', DD)!;
  assert.equal(under.responseText, '₹20,000 is below the minimum of ₹50,000. Set ₹50,000?');
  assert.equal(resolveOnPhone('pay 80000', DD)?.intent, 'TA_REPAY', 'a repay is never a drawdown');
  assert.equal(resolveOnPhone('2 lakh', { ...DD, fields: [DD.fields[0]] }), null, 'no drawdown field: not a drawdown');
  const srv = parseResponse({ intent: 'SET_DRAWDOWN_AMOUNT', status: 'ok', confidenceBand: 'auto', autoExecute: true, autoReason: 'drawdown_amount', method: 'drawdown',
    action: { type: 'select', id: 'drawdown-amount', kind: 'amount', label: '₹2,00,000', value: '200000', advance: true } });
  const t2 = planTarget(srv);
  assert.ok(t2.kind === 'select' && slotsForSelect(t2).drawdownAmount === 200000);
});

test('TA drawdown steps: Continue by voice (plain, guarded), final disburse and repay Pay are spoken confirms', () => {
  let cont = 0; let paid = 0;
  const amountStep = (err?: string): VoiceStepSpec => ({ route: 'TaInf', sheet: 'disburse', step: 'amount',
    cta: { id: 'disburse-continue', label: 'Continue', destructive: false, enabled: !err, hint: err, press: () => { cont++; } } });
  const d = decideAdvance(resolveAdvance('continue', amountStep())!, amountStep());
  assert.equal(d.kind, 'press');
  if (d.kind === 'press') d.control.press();
  assert.equal(cont, 1);
  assert.deepEqual(decideAdvance(resolveAdvance('next', amountStep('Only ₹4,50,000 is available.'))!, amountStep('Only ₹4,50,000 is available.')),
    { kind: 'blocked', text: 'Only ₹4,50,000 is available.' });
  const confirmStep: VoiceStepSpec = { route: 'TaInf', sheet: 'disburse', step: 'confirm',
    cta: { id: 'disburse-confirm', label: 'Confirm · disburse ₹2,00,000', destructive: true, enabled: true, confirmPrompt: 'Disburse ₹2,00,000?', press: () => { paid++; } } };
  for (const t of ['disburse', 'proceed', 'confirm', 'aage badho']) {
    const x = decideAdvance(resolveAdvance(t, confirmStep)!, confirmStep);
    assert.equal(x.kind === 'confirm' && x.prompt, 'Disburse ₹2,00,000?', t);
  }
  const srv = parseResponse({ intent: 'ADVANCE', confidenceBand: 'confirm', autoExecute: false, autoReason: 'advance_destructive', method: 'advance',
    action: { type: 'advance', route: 'TaInf', sheet: 'disburse', step: 'confirm', cta: 'disburse-confirm', destructive: true }, responseText: 'Disburse ₹2,00,000?', voiceConfirm: true });
  assert.equal(decideAdvance(srv, confirmStep).kind, 'confirm');
  assert.equal(paid, 0, 'never disbursed without the spoken yes');
  const repay: VoiceStepSpec = { route: 'TaInf', sheet: 'repay',
    cta: { id: 'repay-pay', label: 'Pay ₹80,000', destructive: true, enabled: true, confirmPrompt: 'Pay ₹80,000 now?', press: () => { paid++; } } };
  for (const t of ['pay', 'haan', 'proceed']) assert.equal(decideAdvance(resolveAdvance(t, repay)!, repay).kind, 'confirm', t);
});
