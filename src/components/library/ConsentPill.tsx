import React from 'react';
import { Pill } from '../ui';
import { consentTone } from '../../theme/library';
import { CONSENT_LABEL, type ConsentState } from '../../services/upgradeLeads';

/** Design library (§9): a lead's consent state as a Pill (Ready / Awaiting consent / Contacted / …). Never truncated. */
export function ConsentPill({ state }: { state: ConsentState }) {
  return <Pill label={CONSENT_LABEL[state]} tone={consentTone[state]} />;
}
