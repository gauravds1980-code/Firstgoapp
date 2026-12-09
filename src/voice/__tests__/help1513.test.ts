/**
 * v1.5.13-demo — Help & tutorials shown in the demo (Gaurav: "Help section tile?"). Hidden since v1.5.6-demo (d3a830c,
 * DEMO_HIDE_HELP = demoHidden('help')). Pure Node: the gate (config/demo.ts demoHelp / DEMO_SHOWN), the routes, voice.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_HELP, DEMO_HIDDEN_ROUTES, DEMO_HIDE_ALERTS, DEMO_HIDE_BRANDING, DEMO_HIDE_COMING_SOON, DEMO_HIDE_CONNECTED_ACCOUNTS, DEMO_HIDE_CREATIVES,
  DEMO_HIDE_FESTIVE, DEMO_HIDE_HELP, DEMO_HIDE_HOME_EXTRAS, DEMO_HIDE_MONEY_IN_FLIGHT, DEMO_HIDE_QUICK_LIST, DEMO_HIDE_SUPPORT, DEMO_HIDE_UPGRADE_LEADS,
  DEMO_MODE, DEMO_NO_PROACTIVE_ZIPPY, demoBlockedFeature, demoGuardAction, demoHelp, demoHidden, isDemoHiddenRoute, proactiveNudge,
} from '../../config/demo';
import { COMMAND_CATALOG } from '../commandCatalog.generated';

const ON = true, OFF = false;

test('demo: Help & tutorials is shown (tile, Profile row, screen, Zippy buttons, voice)', () => {
  const h = demoHelp(ON);
  for (const k of ['homeTile', 'profileRow', 'screen', 'zippyAllTutorials', 'zippyHowTo', 'voice'] as const) assert.equal(h[k], true, k);
  assert.equal(demoHidden('help', ON), false);
  assert.equal(DEMO_HIDE_HELP, false);
  assert.equal(DEMO_HELP.homeTile, true);
  for (const r of ['Help', 'ShortsFeed']) {
    assert.equal(isDemoHiddenRoute(r, ON), false, r);
    assert.ok(!DEMO_HIDDEN_ROUTES.includes(r), r);
    const a = { type: 'NAVIGATE', payload: { name: r } };
    assert.equal(demoGuardAction(a, ON), a, r);
  }
});

test('demo: no proactive tutorial nudges and no nudge switch; the FAQs & support link stays hidden', () => {
  const h = demoHelp(ON);
  assert.equal(h.nudges, false);
  assert.equal(h.nudgeSetting, false);
  assert.equal(h.supportLink, false);
  assert.equal(DEMO_NO_PROACTIVE_ZIPPY, true);
  assert.equal(proactiveNudge({ route: 'Home' }, ON), null);
  assert.equal(isDemoHiddenRoute('HelpSupport', ON), true);
});

test('demo: voice OPEN_HELP (and a navigate to Help) is not blocked', () => {
  assert.equal(demoBlockedFeature({ intent: 'OPEN_HELP' }, 'Home', ON), null);
  assert.equal(demoBlockedFeature({ intent: 'NAV', action: { type: 'navigate', route: 'Help' } }, 'Home', ON), null);
  const a = (COMMAND_CATALOG.actions as Record<string, unknown>).OPEN_HELP as { type?: string; route?: string } | undefined;
  if (a) assert.equal(demoBlockedFeature({ intent: 'OPEN_HELP', action: a }, 'Home', ON), null);
});

test('demo: every other hidden feature stays hidden (narrow gate)', () => {
  for (const f of ['creatives', 'festive', 'upgradeLeads', 'crossSell', 'comingSoon', 'devPhase', 'moneyInFlight', 'alerts', 'support', 'branding', 'quickList', 'connectedAccounts', 'homeExtras', 'proactiveZippy'] as const) {
    assert.equal(demoHidden(f, ON), true, f);
  }
  for (const v of [DEMO_HIDE_ALERTS, DEMO_HIDE_SUPPORT, DEMO_HIDE_BRANDING, DEMO_HIDE_CREATIVES, DEMO_HIDE_FESTIVE, DEMO_HIDE_UPGRADE_LEADS, DEMO_HIDE_COMING_SOON,
    DEMO_HIDE_MONEY_IN_FLIGHT, DEMO_HIDE_QUICK_LIST, DEMO_HIDE_CONNECTED_ACCOUNTS, DEMO_HIDE_HOME_EXTRAS]) assert.equal(v, DEMO_MODE);
});

test('flag off (full app): everything as before (help, nudges, nudge switch and FAQs link all on)', () => {
  const h = demoHelp(OFF);
  for (const [k, v] of Object.entries(h)) assert.equal(v, true, k);
  assert.equal(isDemoHiddenRoute('Help', OFF), false);
  assert.equal(isDemoHiddenRoute('HelpSupport', OFF), false);
});
