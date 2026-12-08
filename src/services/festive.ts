/**
 * v1.5.0 Feature 7 — Festive videos (spec /workspace/dealer-research/designs/07-festive-videos.md). Pure logic, mock
 * data: the Marketing-owned festival calendar (pan-India 2027 + the 2026 tail), region filtering by the dealer's
 * state, "in N days", the T-21 / T-14 unlock, the Ready-for-{festival} suggestion states, the nudge schedule (max two,
 * T-7 reminder, Feature 2 quiet hours, one new festival nudge per dealer per day), the dealer's brand scope and hero
 * models, the 90-character message screening, the locked bank text (general line DISC-G-1 or per-model rate) and the
 * caption. No React Native imports, so Node tests load it.
 *
 * Dates are examples, to be confirmed by IDFC Marketing; `lunar: true` marks a lunar / moon-sighted date.
 */
import type { DealerProfile } from './dealer';
import { DEMO_MODE } from '../config/phases';
import { HONDA_DEMO_DEALER_IDENTITY, isHondaDemoMobile } from '../config/demoDealers';
import { DEFAULT_QUIET, istDayKey, istInstant, pushReleaseAt, type QuietHours } from './alerts';
import { emi, inr } from '../utils/finance';

/* ---------------- Languages ---------------- */

export type FestLang = 'en' | 'hi' | 'mr' | 'ta' | 'ml' | 'te' | 'kn' | 'bn' | 'as' | 'gu' | 'pa';
export const LANG_LABEL: Record<FestLang, string> = {
  en: 'English', hi: 'Hindi', mr: 'Marathi', ta: 'Tamil', ml: 'Malayalam', te: 'Telugu', kn: 'Kannada', bn: 'Bengali', as: 'Assamese', gu: 'Gujarati', pa: 'Punjabi',
};
/** Languages the local Piper stack can speak today (one English Indian voice). Others are on-screen text only. */
export const VOICE_LANGS: readonly FestLang[] = ['en'];
export type VoiceChoice = FestLang | 'none';
export const voiceAvailable = (l: VoiceChoice): boolean => l === 'none' || VOICE_LANGS.includes(l);

/* ---------------- Calendar ---------------- */

/** Festival glyph ids, mapped to Phosphor glyphs in components/phosphor.tsx (`fest*`). */
export type FestGlyph = 'festStar' | 'festSparkle' | 'festSun' | 'festFlag' | 'festLotus' | 'festMoon' | 'festDiya' | 'festFlower' | 'festConfetti';
/** Background slot ids (library §7 "Modular slots"). `BG-MAROON` only for the ceremonial Gudi Padwa greeting. */
export type BgId = 'BG-CREAM' | 'BG-YELLOW' | 'BG-DUSK' | 'BG-MAROON';
export const BG_LABEL: Record<BgId, string> = { 'BG-CREAM': 'Cream', 'BG-YELLOW': 'Yellow', 'BG-DUSK': 'Dusk', 'BG-MAROON': 'Maroon' };
export type StyleId = 'ST-RAW' | 'ST-POLISHED';
export const STYLE_LABEL: Record<StyleId, string> = { 'ST-RAW': 'Dealer post', 'ST-POLISHED': 'Polished' };

export interface Festival {
  /** `XMAS-2026` */
  id: string;
  name: string;
  /** Main day, IST calendar date. */
  date: string;
  /** Other days of the festival, shown as a caption ("Visarjan Tue 14 Sep"). */
  dateNote?: string;
  lunar: boolean;
  /** T-21 for big buying festivals, T-14 for civic / greeting-led / short-window days. */
  leadDays: 21 | 14;
  /** `ALL` (national) or the states (dealer master state codes) it applies to. */
  regions: 'ALL' | readonly string[];
  /** Region caption for the calendar ("Maharashtra, Goa"). */
  regionLabel: string;
  /** Languages with an approved script for this festival (on-screen greeting). */
  languages: readonly FestLang[];
  /** `approved` = a class A greeting template is live; `draft` = preset only, shown as Coming soon. */
  status: 'approved' | 'draft';
  /** Marketing flag (not a religious claim): what is auto-prepared at lead time. */
  buying: 'yes' | 'some' | 'no';
  glyph: FestGlyph;
  /** Approved greeting line per language (the template's headline; dealer cannot edit it). */
  greeting: Partial<Record<FestLang, string>>;
  /** Caption opener + hashtag ("Wishing you a very Merry Christmas" · "#MerryChristmas"). */
  wish: string;
  hashtag: string;
  /** Modular presets (library §7). */
  presetGreet: string;
  presetOffer: string;
  backgrounds: readonly BgId[];
  /** Only shown to dealers with these trades (Vishwakarma Puja for CV dealers). */
  trades?: readonly ('cv')[];
}

const GREET_TPL = 'FST-G v3';
const OFFER_TPL = 'FST-O v2';
export const templateIdFor = (offer: boolean): string => (offer ? OFFER_TPL : GREET_TPL);

const RAW_BG: readonly BgId[] = ['BG-CREAM', 'BG-YELLOW', 'BG-DUSK'];
type FestSeed = Omit<Festival, 'presetGreet' | 'presetOffer' | 'backgrounds'> & { preset: string; backgrounds?: readonly BgId[] };
const f = (s: FestSeed): Festival => {
  const { preset, backgrounds, ...rest } = s;
  return { ...rest, presetGreet: `FST-${preset}-GREET`, presetOffer: `FST-${preset}-OFFER`, backgrounds: backgrounds ?? RAW_BG };
};

/** The demo calendar (spec (d), "Pan-India festive calendar", dates checked 28 Nov 2026). Sorted by date. */
export const FESTIVALS: readonly Festival[] = [
  f({ id: 'DIWALI-2026', name: 'Diwali', date: '2026-11-08', lunar: true, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['en', 'hi', 'mr'], status: 'approved', buying: 'yes', glyph: 'festDiya',
    greeting: { en: 'Happy Diwali', hi: 'शुभ दीपावली', mr: 'दिवाळीच्या हार्दिक शुभेच्छा' }, wish: 'Wishing you a very Happy Diwali', hashtag: '#HappyDiwali', preset: 'DIWALI' }),
  f({ id: 'XMAS-2026', name: 'Christmas', date: '2026-12-25', lunar: false, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['en', 'hi', 'mr'], status: 'approved', buying: 'no', glyph: 'festStar',
    greeting: { en: 'Merry Christmas', hi: 'क्रिसमस की शुभकामनाएं', mr: 'नाताळच्या हार्दिक शुभेच्छा' }, wish: 'Wishing you a very Merry Christmas', hashtag: '#MerryChristmas', preset: 'CHRISTMAS' }),
  f({ id: 'NY-2027', name: 'New Year', date: '2027-01-01', lunar: false, leadDays: 14, regions: 'ALL', regionLabel: 'National', languages: ['en', 'hi', 'mr'], status: 'approved', buying: 'no', glyph: 'festSparkle',
    greeting: { en: 'Happy New Year 2027', hi: 'नववर्ष की शुभकामनाएं', mr: 'नववर्षाच्या हार्दिक शुभेच्छा' }, wish: 'Wishing you a Happy New Year', hashtag: '#HappyNewYear', preset: 'NEW_YEAR' }),
  f({ id: 'LOHRI-2027', name: 'Lohri', date: '2027-01-14', lunar: false, leadDays: 14, regions: ['PB', 'HR', 'DL', 'HP'], regionLabel: 'Punjab, Haryana, Delhi, Himachal', languages: ['pa'], status: 'draft', buying: 'some', glyph: 'festDiya',
    greeting: { pa: 'ਲੋਹੜੀ ਦੀਆਂ ਲੱਖ ਲੱਖ ਵਧਾਈਆਂ' }, wish: 'Wishing you a Happy Lohri', hashtag: '#HappyLohri', preset: 'LOHRI_MAKAR_SANKRANTI' }),
  f({ id: 'SANKRANTI-2027', name: 'Makar Sankranti', date: '2027-01-15', dateNote: 'Central list shows 14 Jan', lunar: false, leadDays: 14, regions: ['MH', 'GJ', 'KA', 'RJ', 'UP'], regionLabel: 'Maharashtra, Gujarat, Karnataka, Rajasthan, UP', languages: ['mr', 'hi'], status: 'approved', buying: 'some', glyph: 'festSun',
    greeting: { mr: 'तिळगूळ घ्या, गोड गोड बोला', hi: 'मकर संक्रांति की शुभकामनाएं' }, wish: 'Wishing you a Happy Makar Sankranti', hashtag: '#MakarSankranti', preset: 'LOHRI_MAKAR_SANKRANTI' }),
  f({ id: 'PONGAL-2027', name: 'Pongal', date: '2027-01-15', dateNote: 'Bhogi Thu 14 Jan · Mattu Pongal Sat 16 Jan', lunar: false, leadDays: 14, regions: ['TN', 'PY'], regionLabel: 'Tamil Nadu, Puducherry', languages: ['ta'], status: 'approved', buying: 'some', glyph: 'festSun',
    greeting: { ta: 'இனிய பொங்கல் நல்வாழ்த்துகள்' }, wish: 'Wishing you a Happy Pongal', hashtag: '#HappyPongal', preset: 'PONGAL' }),
  f({ id: 'RDAY-2027', name: 'Republic Day', date: '2027-01-26', lunar: false, leadDays: 14, regions: 'ALL', regionLabel: 'National', languages: ['en', 'hi'], status: 'approved', buying: 'no', glyph: 'festFlag',
    greeting: { en: 'Happy Republic Day', hi: 'गणतंत्र दिवस की शुभकामनाएं' }, wish: 'Wishing you a Happy Republic Day', hashtag: '#RepublicDay', preset: 'REPUBLIC_DAY' }),
  f({ id: 'EID-2027', name: 'Eid al-Fitr', date: '2027-03-10', dateNote: 'Bakrid ~Mon 17 May', lunar: true, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['hi'], status: 'draft', buying: 'some', glyph: 'festMoon',
    greeting: { hi: 'ईद मुबारक' }, wish: 'Eid Mubarak', hashtag: '#EidMubarak', preset: 'EID' }),
  f({ id: 'HOLI-2027', name: 'Holi', date: '2027-03-22', lunar: true, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['en', 'hi'], status: 'draft', buying: 'some', glyph: 'festConfetti',
    greeting: { en: 'Happy Holi', hi: 'होली की हार्दिक शुभकामनाएं' }, wish: 'Wishing you a colourful Holi', hashtag: '#HappyHoli', preset: 'HOLI' }),
  f({ id: 'UGADI-2027', name: 'Ugadi', date: '2027-04-07', lunar: true, leadDays: 21, regions: ['KA', 'AP', 'TS'], regionLabel: 'Karnataka, Andhra Pradesh, Telangana', languages: ['te', 'kn'], status: 'draft', buying: 'yes', glyph: 'festFlower',
    greeting: { te: 'ఉగాది శుభాకాంక్షలు', kn: 'ಯುಗಾದಿ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು' }, wish: 'Wishing you a Happy Ugadi', hashtag: '#HappyUgadi', preset: 'UGADI' }),
  f({ id: 'GUDI-2027', name: 'Gudi Padwa', date: '2027-04-07', lunar: true, leadDays: 21, regions: ['MH', 'GA'], regionLabel: 'Maharashtra, Goa', languages: ['mr', 'en'], status: 'approved', buying: 'yes', glyph: 'festFlower',
    greeting: { mr: 'गुढीपाडव्याच्या हार्दिक शुभेच्छा', en: 'Happy Gudi Padwa' }, wish: 'Wishing you a Happy Gudi Padwa', hashtag: '#GudiPadwa', preset: 'GUDI_PADWA',
    backgrounds: ['BG-CREAM', 'BG-YELLOW', 'BG-DUSK', 'BG-MAROON'] }),
  f({ id: 'BAISAKHI-2027', name: 'Baisakhi', date: '2027-04-14', lunar: false, leadDays: 14, regions: ['PB', 'HR', 'DL', 'HP'], regionLabel: 'Punjab, Haryana, Delhi, Himachal', languages: ['pa'], status: 'draft', buying: 'some', glyph: 'festSun',
    greeting: { pa: 'ਵਿਸਾਖੀ ਦੀਆਂ ਲੱਖ ਲੱਖ ਵਧਾਈਆਂ' }, wish: 'Wishing you a Happy Baisakhi', hashtag: '#HappyBaisakhi', preset: 'BAISAKHI' }),
  f({ id: 'BIHU-2027', name: 'Bihu', date: '2027-04-15', dateNote: 'Goru Bihu Wed 14 Apr', lunar: false, leadDays: 14, regions: ['AS'], regionLabel: 'Assam', languages: ['as'], status: 'draft', buying: 'some', glyph: 'festFlower',
    greeting: { as: 'বহাগ বিহুৰ শুভেচ্ছা' }, wish: 'Wishing you a Happy Bihu', hashtag: '#HappyBihu', preset: 'BIHU' }),
  f({ id: 'AKSHAYA-2027', name: 'Akshaya Tritiya', date: '2027-05-09', lunar: true, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['hi'], status: 'draft', buying: 'yes', glyph: 'festLotus',
    greeting: { hi: 'अक्षय तृतीया की हार्दिक शुभकामनाएं' }, wish: 'Wishing you a Happy Akshaya Tritiya', hashtag: '#AkshayaTritiya', preset: 'AKSHAYA_TRITIYA' }),
  f({ id: 'INDEP-2027', name: 'Independence Day', date: '2027-08-15', lunar: false, leadDays: 14, regions: 'ALL', regionLabel: 'National', languages: ['en', 'hi'], status: 'draft', buying: 'no', glyph: 'festFlag',
    greeting: { en: 'Happy Independence Day', hi: 'स्वतंत्रता दिवस की शुभकामनाएं' }, wish: 'Wishing you a Happy Independence Day', hashtag: '#IndependenceDay', preset: 'INDEPENDENCE_DAY' }),
  f({ id: 'RAKHI-2027', name: 'Raksha Bandhan', date: '2027-08-17', lunar: true, leadDays: 14, regions: ['UP', 'RJ', 'MP', 'GJ', 'MH', 'DL', 'HR'], regionLabel: 'North and West India', languages: ['hi'], status: 'draft', buying: 'no', glyph: 'festFlower',
    greeting: { hi: 'रक्षाबंधन की हार्दिक शुभकामनाएं' }, wish: 'Wishing you a Happy Raksha Bandhan', hashtag: '#RakshaBandhan', preset: 'RAKSHA_BANDHAN' }),
  f({ id: 'GANPATI-2027', name: 'Ganpati', date: '2027-09-04', dateNote: 'Visarjan Tue 14 Sep', lunar: true, leadDays: 21, regions: ['MH', 'GA', 'KA', 'TS', 'AP', 'GJ'], regionLabel: 'Maharashtra, Goa, Karnataka, Telangana, AP, Gujarat', languages: ['mr', 'en'], status: 'approved', buying: 'yes', glyph: 'festFlower',
    greeting: { mr: 'गणपती बाप्पा मोरया', en: 'Happy Ganesh Chaturthi' }, wish: 'Ganpati Bappa Morya. Wishing you a Happy Ganesh Chaturthi', hashtag: '#GanpatiBappaMorya', preset: 'GANESH_CHATURTHI' }),
  f({ id: 'ONAM-2027', name: 'Onam', date: '2027-09-12', dateNote: 'Atham Fri 3 Sep', lunar: true, leadDays: 21, regions: ['KL'], regionLabel: 'Kerala', languages: ['ml'], status: 'approved', buying: 'yes', glyph: 'festFlower',
    greeting: { ml: 'ഓണാശംസകൾ' }, wish: 'Wishing you a Happy Onam', hashtag: '#HappyOnam', preset: 'ONAM' }),
  f({ id: 'VISHWAKARMA-2027', name: 'Vishwakarma Puja', date: '2027-09-17', lunar: false, leadDays: 14, regions: 'ALL', regionLabel: 'National · CV trade', languages: ['hi'], status: 'draft', buying: 'some', glyph: 'festSun', trades: ['cv'],
    greeting: { hi: 'विश्वकर्मा पूजा की शुभकामनाएं' }, wish: 'Wishing you a Happy Vishwakarma Puja', hashtag: '#VishwakarmaPuja', preset: 'VISHWAKARMA' }),
  f({ id: 'NAVRATRI-2027', name: 'Navratri · Garba', date: '2027-09-30', dateNote: 'Thu 30 Sep – Fri 8 Oct', lunar: true, leadDays: 21, regions: 'ALL', regionLabel: 'National · Garba in Gujarat', languages: ['gu', 'hi'], status: 'draft', buying: 'yes', glyph: 'festDiya',
    greeting: { gu: 'નવરાત્રિની શુભકામનાઓ', hi: 'शुभ नवरात्रि' }, wish: 'Wishing you a Happy Navratri', hashtag: '#Navratri', preset: 'NAVRATRI_GARBA' }),
  f({ id: 'DURGA-2027', name: 'Durga Puja', date: '2027-10-06', dateNote: 'Shashthi Tue 5 Oct · Dashami Sat 9 Oct', lunar: true, leadDays: 21, regions: ['WB', 'OD', 'TR', 'AS', 'JH', 'BR'], regionLabel: 'West Bengal, Odisha, Tripura, Assam, Jharkhand, Bihar', languages: ['bn'], status: 'draft', buying: 'some', glyph: 'festLotus',
    greeting: { bn: 'শুভ শারদীয়া' }, wish: 'Wishing you a Happy Durga Puja', hashtag: '#DurgaPuja', preset: 'DURGA_PUJA' }),
  f({ id: 'DUSSEHRA-2027', name: 'Dussehra', date: '2027-10-09', lunar: true, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['hi', 'mr'], status: 'draft', buying: 'yes', glyph: 'festSun',
    greeting: { hi: 'दशहरा की हार्दिक शुभकामनाएं', mr: 'विजयादशमीच्या हार्दिक शुभेच्छा' }, wish: 'Wishing you a Happy Dussehra', hashtag: '#HappyDussehra', preset: 'DUSSEHRA' }),
  f({ id: 'DHANTERAS-2027', name: 'Dhanteras', date: '2027-10-27', lunar: true, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['hi'], status: 'draft', buying: 'yes', glyph: 'festDiya',
    greeting: { hi: 'धनतेरस की हार्दिक शुभकामनाएं' }, wish: 'Wishing you a Happy Dhanteras', hashtag: '#HappyDhanteras', preset: 'DHANTERAS' }),
  f({ id: 'DIWALI-2027', name: 'Diwali', date: '2027-10-29', dateNote: 'Bhai Dooj Sun 31 Oct', lunar: true, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['en', 'hi', 'mr'], status: 'approved', buying: 'yes', glyph: 'festDiya',
    greeting: { en: 'Happy Diwali', hi: 'शुभ दीपावली', mr: 'दिवाळीच्या हार्दिक शुभेच्छा' }, wish: 'Wishing you a very Happy Diwali', hashtag: '#HappyDiwali', preset: 'DIWALI' }),
  f({ id: 'CHHATH-2027', name: 'Chhath Puja', date: '2027-11-04', dateNote: 'Usha Arghya Fri 5 Nov', lunar: true, leadDays: 14, regions: ['BR', 'JH', 'UP', 'DL'], regionLabel: 'Bihar, Jharkhand, eastern UP, Delhi NCR', languages: ['hi'], status: 'draft', buying: 'no', glyph: 'festSun',
    greeting: { hi: 'छठ पूजा की हार्दिक शुभकामनाएं' }, wish: 'Wishing you a Happy Chhath Puja', hashtag: '#ChhathPuja', preset: 'CHHATH' }),
  f({ id: 'XMAS-2027', name: 'Christmas', date: '2027-12-25', lunar: false, leadDays: 21, regions: 'ALL', regionLabel: 'National', languages: ['en', 'hi', 'mr'], status: 'approved', buying: 'no', glyph: 'festStar',
    greeting: { en: 'Merry Christmas', hi: 'क्रिसमस की शुभकामनाएं', mr: 'नाताळच्या हार्दिक शुभेच्छा' }, wish: 'Wishing you a very Merry Christmas', hashtag: '#MerryChristmas', preset: 'CHRISTMAS' }),
];

export const festivalById = (id: string): Festival | undefined => FESTIVALS.find((x) => x.id === id);

/* ---------------- Dates (IST, no device timezone) ---------------- */

const DAY_MS = 86_400_000;
const parseDay = (d: string): [number, number, number] => { const [y, m, dd] = d.split('-').map(Number); return [y!, m! - 1, dd!]; };
/** Midnight IST at the start of an IST calendar date. */
export const dayStart = (d: string): Date => { const [y, m, dd] = parseDay(d); return istInstant(y, m, dd); };
/** 23:59 IST on an IST calendar date (suggestions expire then). */
export const dayEnd = (d: string): Date => { const [y, m, dd] = parseDay(d); return istInstant(y, m, dd, 23, 59); };
const dayNumber = (d: string): number => { const [y, m, dd] = parseDay(d); return Math.round(Date.UTC(y, m, dd) / DAY_MS); };
const addDays = (d: string, n: number): string => new Date((dayNumber(d) + n) * DAY_MS).toISOString().slice(0, 10);

/** Whole IST calendar days from `now` to the festival day (0 = today, negative = passed). */
export const daysUntil = (date: string, now: Date | number): number => dayNumber(date) - dayNumber(istDayKey(now));
/** The day the template unlocks and auto-prepare runs (T-21 or T-14). */
export const unlockDay = (fest: Festival): string => addDays(fest.date, -fest.leadDays);
export const reminderDay = (fest: Festival): string => addDays(fest.date, -7);

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Fri 25 Dec" (add the year when it differs from `now`'s IST year). */
export function dayLabel(date: string, now?: Date | number): string {
  const [y, m, d] = parseDay(date);
  const wd = WD[new Date(Date.UTC(y, m, d)).getUTCDay()];
  const yr = now !== undefined && Number(istDayKey(now).slice(0, 4)) !== y ? ` ${y}` : '';
  return `${wd} ${d} ${MO[m]}${yr}`;
}
/** "in 26 days" · "tomorrow" · "today". */
export function inDays(n: number): string {
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  return n < 0 ? `${-n} day${n === -1 ? '' : 's'} ago` : `in ${n} days`;
}
/** Calendar row caption: "Fri 25 Dec · in 26 days" (+ "· date to be confirmed" for a lunar day). */
export const dateCaption = (fest: Festival, now: Date | number): string =>
  [dayLabel(fest.date, now), inDays(daysUntil(fest.date, now)), fest.lunar ? 'date to be confirmed' : ''].filter(Boolean).join(' · ');

/* ---------------- Region filter ---------------- */

export const isNational = (fest: Festival): boolean => fest.regions === 'ALL';
/**
 * Festivals for a dealer: national ones, plus those whose state list holds the dealer's state (dealer master). No
 * state on the profile → national only. Trade-specific days (Vishwakarma Puja) only for dealers in that trade.
 */
export function festivalsFor(stateCode: string | undefined, trades: readonly string[] = [], list: readonly Festival[] = FESTIVALS): Festival[] {
  return list.filter((x) => (x.regions === 'ALL' || (!!stateCode && x.regions.includes(stateCode))) && (!x.trades || x.trades.some((t) => trades.includes(t))));
}

/** The calendar row's pill: Template ready (success), the languages (info) when no English, or Coming soon (neutral, disabled). */
export type FestPill = { label: string; tone: 'success' | 'info' | 'neutral'; disabled: boolean };
export function festPill(fest: Festival): FestPill {
  if (fest.status !== 'approved') return { label: 'Coming soon', tone: 'neutral', disabled: true };
  if (!fest.languages.includes('en')) return { label: fest.languages.map((l) => LANG_LABEL[l]).join(', '), tone: 'info', disabled: false };
  return { label: 'Template ready', tone: 'success', disabled: false };
}

export const COMING_UP_DAYS = 60;
export interface CalendarView { comingUp: Festival[]; later: Festival[]; stateCode?: string }
/**
 * Coming up = applicable festivals from today to `COMING_UP_DAYS` ahead, soonest first (a festival that passed moves out
 * and does not nag). Later = the dealer's own state festivals after that window ("Later in 2027 · Maharashtra").
 */
export function calendarView(stateCode: string | undefined, now: Date | number, trades: readonly string[] = [], list: readonly Festival[] = FESTIVALS): CalendarView {
  const mine = festivalsFor(stateCode, trades, list).slice().sort((a, b) => a.date.localeCompare(b.date));
  const comingUp = mine.filter((x) => { const n = daysUntil(x.date, now); return n >= 0 && n <= COMING_UP_DAYS; });
  const later = mine.filter((x) => !isNational(x) && daysUntil(x.date, now) > COMING_UP_DAYS);
  return { comingUp, later, stateCode };
}

export const STATE_NAME: Record<string, string> = {
  MH: 'Maharashtra', GA: 'Goa', KA: 'Karnataka', TS: 'Telangana', AP: 'Andhra Pradesh', GJ: 'Gujarat', TN: 'Tamil Nadu', PY: 'Puducherry', KL: 'Kerala',
  PB: 'Punjab', HR: 'Haryana', DL: 'Delhi', HP: 'Himachal Pradesh', RJ: 'Rajasthan', UP: 'Uttar Pradesh', AS: 'Assam', WB: 'West Bengal', OD: 'Odisha',
  TR: 'Tripura', JH: 'Jharkhand', BR: 'Bihar', MP: 'Madhya Pradesh',
};

/** Home Creatives card: the next approved festival within 30 days that has no creative yet (in-app, always shown). */
export const HOME_NUDGE_DAYS = 30;
export function homeNudge(stateCode: string | undefined, now: Date | number, madeFor: ReadonlySet<string>, trades: readonly string[] = []): { fest: Festival; days: number; text: string } | null {
  const next = calendarView(stateCode, now, trades).comingUp.find((x) => x.status === 'approved' && !madeFor.has(x.id) && daysUntil(x.date, now) <= HOME_NUDGE_DAYS);
  if (!next) return null;
  const days = daysUntil(next.date, now);
  return { fest: next, days, text: `${next.name} is ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}. Make a greeting.` };
}

/* ---------------- Ready for {festival}: suggestion states ---------------- */

export type SuggestionStatus = 'suggested' | 'customised' | 'finalised' | 'shared' | 'downloaded' | 'dismissed' | 'expired';
export interface SuggestionState { status: SuggestionStatus; snoozedUntil?: string }
export const SUGGESTION_PILL: Record<SuggestionStatus, { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' }> = {
  suggested: { label: 'Suggested', tone: 'info' }, customised: { label: 'Customised', tone: 'neutral' }, finalised: { label: 'Ready', tone: 'success' },
  shared: { label: 'Posted', tone: 'info' }, downloaded: { label: 'Downloaded', tone: 'info' }, dismissed: { label: 'Dismissed', tone: 'neutral' }, expired: { label: 'Expired', tone: 'neutral' },
};
/** Allowed moves. Dismiss / snooze only from Suggested or Customised; Finalised → Shared / Downloaded. */
const NEXT: Record<SuggestionStatus, readonly SuggestionStatus[]> = {
  suggested: ['customised', 'finalised', 'dismissed', 'expired'],
  customised: ['finalised', 'dismissed', 'expired'],
  finalised: ['shared', 'downloaded'],
  shared: ['downloaded', 'shared'],
  downloaded: ['shared', 'downloaded'],
  dismissed: ['suggested'], // undo from the quiet "Dismissed" filter
  expired: [],
};
export const canMove = (from: SuggestionStatus, to: SuggestionStatus): boolean => NEXT[from].includes(to);
export const SNOOZE_DAYS = 3;
/** State as of `now`: an unfinalised suggestion expires after 23:59 IST on the festival day. */
export function effectiveStatus(fest: Festival, s: SuggestionState | undefined, now: Date | number): SuggestionStatus {
  const st = s?.status ?? 'suggested';
  const t = typeof now === 'number' ? now : now.getTime();
  if ((st === 'suggested' || st === 'customised') && t > dayEnd(fest.date).getTime()) return 'expired';
  return st;
}
/** Unlocked (on or after T-21 / T-14, IST midnight) and not past the festival day. */
export const isUnlocked = (fest: Festival, now: Date | number): boolean => {
  const t = typeof now === 'number' ? now : now.getTime();
  return t >= dayStart(unlockDay(fest)).getTime() && t <= dayEnd(fest.date).getTime();
};
/** What the server auto-prepares at lead time: greeting always; offers by the buying flag. Nothing is rendered. */
export function autoPrepared(fest: Festival): ('greeting' | 'offer' | 'delivery')[] {
  return fest.buying === 'yes' ? ['greeting', 'delivery', 'offer'] : fest.buying === 'some' ? ['greeting', 'offer'] : ['greeting'];
}
/** Ready-for-{festival} rows: approved, unlocked, applicable, not dismissed / expired / already finalised. */
export function readyFestivals(stateCode: string | undefined, now: Date | number, states: Readonly<Record<string, SuggestionState>>, trades: readonly string[] = []): Festival[] {
  return festivalsFor(stateCode, trades).filter((x) => x.status === 'approved' && isUnlocked(x, now))
    .filter((x) => { const st = effectiveStatus(x, states[x.id], now); return st === 'suggested' || st === 'customised'; })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/* ---------------- Nudges (service notification, Feature 2 quiet hours) ---------------- */

export interface Nudge { festivalId: string; kind: 'first' | 'reminder'; at: Date; deliverAt: Date; held: boolean; push: string; inbox: string }
export const MAX_NUDGES = 2;
/** Lock-screen copy: English, no loan data, no customer name. */
export function nudgeCopy(fest: Festival, kind: 'first' | 'reminder', daysLeft = 7): { push: string; inbox: string } {
  return kind === 'first'
    ? { push: `Your ${fest.name} creatives are ready to finalize.`, inbox: `${fest.name} creatives ready` }
    : { push: `Your ${fest.name} creatives are still waiting. ${daysLeft} days left to finalise.`, inbox: `${fest.name}: ${daysLeft} days left` };
}
/**
 * The nudges for one festival and one dealer: the first at unlock, a reminder at T-7 if still Suggested or Customised.
 * Max two. Snooze moves the next allowed nudge to the end of the snooze (never adds a third, never after the day).
 * Stops on Finalised / Shared / Downloaded / Dismissed / Expired. No nudge outside the dealer's state unless national.
 * Pushes inside quiet hours are held until the window ends (8:00 AM IST by default).
 */
export function nudgesFor(fest: Festival, stateCode: string | undefined, s: SuggestionState | undefined, q: QuietHours = DEFAULT_QUIET, trades: readonly string[] = []): Nudge[] {
  if (!festivalsFor(stateCode, trades, [fest]).length || fest.status !== 'approved') return [];
  const status = s?.status ?? 'suggested';
  if (status !== 'suggested' && status !== 'customised') return [];
  const end = dayEnd(fest.date).getTime();
  const snooze = s?.snoozedUntil ? new Date(s.snoozedUntil).getTime() : 0;
  const plan: Nudge[] = [];
  const add = (kind: 'first' | 'reminder', at: Date) => {
    const t = Math.max(at.getTime(), snooze);
    if (t > end) return;
    const deliverAt = pushReleaseAt(t, q);
    if (deliverAt.getTime() > end) return;
    plan.push({ festivalId: fest.id, kind, at: new Date(t), deliverAt, held: deliverAt.getTime() !== t, ...nudgeCopy(fest, kind, Math.max(0, daysUntil(fest.date, t))) });
  };
  add('first', dayStart(unlockDay(fest)));
  add('reminder', dayStart(reminderDay(fest)));
  // A snooze that pushes both to the same instant leaves one.
  const out = plan.filter((n, i) => i === 0 || n.deliverAt.getTime() !== plan[0]!.deliverAt.getTime());
  return out.slice(0, MAX_NUDGES);
}
/**
 * At most one new festival nudge per dealer per IST day (Sep–Oct overlap): when two are due the same day the nearer
 * festival goes first and the other moves to the next day at the end of quiet hours, still inside its own window.
 */
export function spreadNudges(nudges: readonly Nudge[], q: QuietHours = DEFAULT_QUIET): Nudge[] {
  const dateOf = (id: string) => festivalById(id)?.date ?? '9999-12-31';
  const sorted = nudges.slice().sort((a, b) => a.deliverAt.getTime() - b.deliverAt.getTime() || dateOf(a.festivalId).localeCompare(dateOf(b.festivalId)));
  const used = new Set<string>();
  const out: Nudge[] = [];
  for (const n of sorted) {
    let at = n.deliverAt;
    while (used.has(istDayKey(at))) {
      const next = dayStart(addDays(istDayKey(at), 1));
      at = pushReleaseAt(new Date(next.getTime() + q.endHour * 3_600_000), q);
    }
    if (at.getTime() > dayEnd(dateOf(n.festivalId)).getTime()) continue;
    used.add(istDayKey(at));
    out.push(at === n.deliverAt ? n : { ...n, deliverAt: at, held: true });
  }
  return out;
}

/* ---------------- Dealer scope: brands, hero models, branding ---------------- */

export interface VehicleModel { modelId: string; name: string; /** Approved brand-asset id (null = "Image coming soon"). */ imageAssetId: string | null; top?: 1 | 2; /** Representative loan for the offer EMI. */ loan: number; segment: 'TW' | 'Car' | 'CV' }
export interface Scheme { id: string; rate: number; months: number; feeText: string }
export interface FestBrand { oemId: string; name: string; models: readonly VehicleModel[]; scheme: Scheme | null }
export interface FestiveDealer {
  name: string;
  place: string;
  localName?: string;
  stateCode?: string;
  phones: readonly string[];
  brands: readonly FestBrand[];
  trades: readonly string[];
  instagram: { status: 'connected' | 'reconnect' | 'none'; handle?: string };
}

const SCHEME_TW: Scheme = { id: 'SCH-TW-FEST', rate: 0.165, months: 36, feeText: 'Processing fee 2% + GST' };
const SCHEME_CAR: Scheme = { id: 'SCH-CAR-FEST', rate: 0.0925, months: 60, feeText: 'Processing fee 1% + GST' };
const HONDA: FestBrand = { oemId: 'honda', name: 'Honda', scheme: SCHEME_TW, models: [
  { modelId: 'honda-activa-6g', name: 'Activa 6G', imageAssetId: 'honda-activa', top: 1, loan: 88200, segment: 'TW' },
  { modelId: 'honda-shine-125', name: 'Shine 125', imageAssetId: 'honda-shine-125', top: 2, loan: 94500, segment: 'TW' },
  { modelId: 'honda-dio', name: 'Dio', imageAssetId: 'honda-dio', loan: 79500, segment: 'TW' },
  { modelId: 'honda-unicorn', name: 'Unicorn', imageAssetId: 'honda-unicorn', loan: 112000, segment: 'TW' },
  { modelId: 'honda-sp-160', name: 'SP 160', imageAssetId: null, loan: 118000, segment: 'TW' },
] };
const HERO: FestBrand = { oemId: 'hero', name: 'Hero', scheme: SCHEME_TW, models: [
  { modelId: 'hero-splendor-plus', name: 'Splendor+', imageAssetId: 'hero-splendor-plus', top: 1, loan: 72500, segment: 'TW' },
  { modelId: 'hero-hf-deluxe', name: 'HF Deluxe', imageAssetId: 'hero-hf-deluxe', top: 2, loan: 61500, segment: 'TW' },
  { modelId: 'hero-glamour', name: 'Glamour', imageAssetId: 'hero-glamour', loan: 84000, segment: 'TW' },
  { modelId: 'hero-hf-100', name: 'HF 100', imageAssetId: 'hero-hf-100', loan: 56500, segment: 'TW' },
] };
const MARUTI: FestBrand = { oemId: 'maruti', name: 'Maruti Suzuki', scheme: SCHEME_CAR, models: [
  { modelId: 'maruti-swift', name: 'Swift', imageAssetId: 'maruti-swift', top: 1, loan: 620000, segment: 'Car' },
  { modelId: 'maruti-brezza', name: 'Brezza', imageAssetId: 'maruti-brezza', top: 2, loan: 880000, segment: 'Car' },
] };
const TATA_CV: FestBrand = { oemId: 'tata', name: 'Tata Motors', scheme: null, models: [
  { modelId: 'tata-ace', name: 'Ace Gold', imageAssetId: null, top: 1, loan: 520000, segment: 'CV' },
  { modelId: 'tata-intra', name: 'Intra V30', imageAssetId: null, top: 2, loan: 760000, segment: 'CV' },
] };

/** The brand has at least one approved vehicle image (else "Images coming soon": it cannot be chosen). */
export const brandReady = (b: FestBrand): boolean => b.models.some((m) => !!m.imageAssetId);
/** Top two hero models with an approved image (config defaults); falls back to any imaged model. */
export function heroModels(b: FestBrand): VehicleModel[] {
  const imaged = b.models.filter((m) => !!m.imageAssetId);
  const tops = imaged.filter((m) => m.top).sort((a, c) => (a.top ?? 9) - (c.top ?? 9));
  return (tops.length ? tops : imaged).slice(0, 2);
}

/**
 * Mock dealer master for festive creatives, keyed like mockDealerProfile (login mobile). Brands are the dealer's
 * `authorisedBrands` only: 1111 Honda · Hero · Maruti Suzuki, 2222 Maruti Suzuki, 3333 Tata Motors (no approved images
 * yet), default ABC Motors Hero (local name एबीसी मोटर्स). Every mock dealer is in Maharashtra.
 */
export function festiveDealerFor(mobile: string | undefined, name: string | undefined, profile: DealerProfile | null | undefined, demo: boolean = DEMO_MODE): FestiveDealer {
  const m = mobile ?? '';
  // Branches already naming their city keep it; the Mumbai branches (Andheri East) get the city added.
  const place = !profile?.branch ? '' : /,|thane/i.test(profile.branch) ? profile.branch : `${profile.branch}, Mumbai`;
  const stateCode = profile?.stateCode ?? (profile ? 'MH' : undefined);
  const trades = profile?.products.includes('newCv') ? ['cv'] : [];
  const base = { name: (name ?? '').trim(), place, stateCode, trades };
  // v1.5.8-demo: the Honda demo dealer (ends 4444, demo build only): Honda only (festive is hidden in the demo anyway).
  if (isHondaDemoMobile(m, demo)) return { ...base, stateCode: 'KA', phones: [HONDA_DEMO_DEALER_IDENTITY.phone], brands: [HONDA], instagram: { status: 'connected', handle: `@${HONDA_DEMO_DEALER_IDENTITY.instagramHandle}` } };
  if (m.endsWith('1111')) return { ...base, phones: ['020 4000 1111'], brands: [HONDA, HERO, MARUTI], instagram: { status: 'connected', handle: '@shreeautomall.pune' } };
  if (m.endsWith('2222')) return { ...base, phones: ['022 4000 2222'], brands: [MARUTI], instagram: { status: 'none' } };
  if (m.endsWith('3333')) return { ...base, phones: ['020 4000 3333'], brands: [TATA_CV], instagram: { status: 'none' } };
  return { ...base, localName: 'एबीसी मोटर्स', phones: ['022 4000 0457'], brands: [HERO], instagram: { status: 'reconnect', handle: '@abcmotors.mumbai' } };
}
/** `BRAND_NOT_AUTHORISED` check (the server repeats it on every request). */
export const isAuthorisedBrand = (d: FestiveDealer, oemId: string): boolean => d.brands.some((b) => b.oemId === oemId);
/** Dealer name is mandatory and locked: a creative without it cannot be made. */
export const DEALER_NAME_MISSING = 'Your dealership name is missing from your profile. Contact IDFC to fix it.';
export const lockupComplete = (d: FestiveDealer): boolean => d.name.length > 0;
/** The locked brand line in every caption: "Shree Auto Mall, Baner, Pune · Honda". */
export const brandLine = (d: FestiveDealer, b: FestBrand): string => `${[d.name, d.place].filter(Boolean).join(', ')} · ${b.name}`;

/* ---------------- Message screening (MarketingTextField, festive line) ---------------- */

export const MESSAGE_MAX = 90;
export type ScreenResult = { ok: true } | { ok: false; reason: string };
const OEM_WORDS = ['honda', 'hero', 'maruti', 'suzuki', 'tata', 'bajaj', 'tvs', 'yamaha', 'royal enfield', 'mahindra', 'hyundai', 'kia', 'toyota', 'ola', 'ather', 'activa', 'splendor', 'shine', 'swift', 'brezza'];
const LENDER_WORDS = ['hdfc', 'icici', 'sbi', 'axis', 'kotak', 'idfc', 'muthoot', 'shriram'];
const FINANCE_WORDS = ['interest', 'rate', 'rates', 'emi', 'emis', 'fee', 'fees', 'down payment', 'downpayment', 'loan', 'loans', 'finance', 'financing', 'cashback', 'scheme', 'subvention', 'apr'];
const CLAIM_WORDS = ['zero cost', 'guaranteed', 'guarantee', 'instant approval', 'lowest', 'best', 'no hidden charges', 'official', 'authorised', 'authorized', 'cheapest', 'free'];
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'twenty', 'thirty', 'forty', 'fifty', 'hundred', 'thousand', 'lakh', 'lakhs', 'crore', 'crores', 'ek', 'paanch', 'das', 'sau', 'hazaar', 'hazar'];
const CURRENCY_WORDS = ['rs', 'inr', 'rupee', 'rupees', 'rupaye', 'rupaiye'];
const ABUSIVE_WORDS = ['idiot', 'stupid', 'chutiya', 'saala'];
const DISCLOSURE_WORDS = ['t&c', 'terms', 'conditions apply', 'disclaimer'];

/** Case, spaces, zero-width characters and look-alike letters normalised before any rule runs. */
export function normaliseMessage(s: string): string {
  return s.normalize('NFKC').replace(/[​-‍⁠﻿]/g, '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
}
const hasWord = (text: string, w: string): boolean => new RegExp(`(^|[^\\p{L}\\p{M}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{M}])`, 'u').test(text);
const firstWord = (text: string, list: readonly string[]): string | undefined => list.find((w) => hasWord(text, w));

/**
 * Phone-side screening of the dealer's festive message (the server repeats it and decides). Empty is allowed (the
 * message is optional). Reasons come from the closed list in library §7 `MarketingTextField`.
 */
export function screenMessage(raw: string): ScreenResult {
  if (/[\r\n]/.test(raw)) return { ok: false, reason: 'Keep it to one line' };
  const t = normaliseMessage(raw);
  if (!t) return { ok: true };
  if ([...raw.trim()].length > MESSAGE_MAX) return { ok: false, reason: `Keep it to ${MESSAGE_MAX} characters` };
  if (/(https?:|www\.|\b[\p{L}\p{N}-]+\.(com|in|co|net|org|io|app|me|ly)\b|\/\/)/u.test(t)) return { ok: false, reason: 'Remove the link' };
  if (/@[\p{L}\p{N}_.]+/u.test(t)) return { ok: false, reason: 'Remove the link' };
  if (/(\p{Nd}[\s\-.]*){7,}/u.test(t)) return { ok: false, reason: 'Remove the phone number' };
  if (/%|\bpercent\b|\bper cent\b/u.test(t)) return { ok: false, reason: 'Remove the % sign' };
  if (/\p{Nd}/u.test(t) || firstWord(t, NUMBER_WORDS)) return { ok: false, reason: 'Remove the number' };
  if (/[₹$€£]/u.test(t) || firstWord(t, CURRENCY_WORDS)) return { ok: false, reason: 'Remove the number' };
  if (firstWord(t, [...OEM_WORDS, ...LENDER_WORDS])) return { ok: false, reason: "Another brand's name isn't allowed" };
  // "Best wishes" is a greeting, not a claim.
  const claim = firstWord(t.replace(/\bbest wishes\b/gu, 'wishes'), [...FINANCE_WORDS, ...CLAIM_WORDS, ...DISCLOSURE_WORDS, ...ABUSIVE_WORDS]);
  if (claim) return { ok: false, reason: `This claim isn't allowed: ${claim}` };
  if (!/^[\p{L}\p{M}\s.,!?'"\-&:;()]+$/u.test(t)) return { ok: false, reason: 'Use letters and basic punctuation only' };
  return { ok: true };
}

/** Default message (pre-filled) and the approved ready-made lines ("Write it for me" / its fallback chips). */
export const DEFAULT_MESSAGE = 'Wishing you and your family a safe, joyful season.';
export function readyLines(fest: Festival): string[] {
  return [
    DEFAULT_MESSAGE,
    `Warm ${fest.name} wishes from all of us to your family.`,
    'Thank you for riding with us. Happy celebrations!',
  ];
}
/**
 * Mock of the greeting-mode prompt route (PromptComposer). The real server returns strict JSON (headline, sub-text,
 * visual, mood) with no offer line and no vehicle field; here a prompt maps onto an approved line. A prompt asking for
 * an offer or a rate is blocked (a greeting carries no offer).
 */
export function writeForMe(fest: Festival, prompt: string): { ok: true; message: string } | { ok: false; reason: string } {
  const t = normaliseMessage(prompt);
  if (!t) return { ok: false, reason: 'Say or type what you want first' };
  if (/\p{Nd}|%/u.test(t) || firstWord(t, FINANCE_WORDS) || hasWord(t, 'offer') || hasWord(t, 'discount'))
    return { ok: false, reason: 'A greeting carries no offer. Turn on Add a festive offer instead.' };
  if (firstWord(t, [...OEM_WORDS, ...LENDER_WORDS])) return { ok: false, reason: "Another brand's name isn't allowed" };
  const lines = readyLines(fest);
  const pick = /thank|customer|ride|riding/.test(t) ? lines[2]! : /warm|family|parivar/.test(t) ? lines[1]! : lines[0]!;
  return { ok: true, message: pick };
}

/* ---------------- Locked bank text and caption ---------------- */

/** DISC-G-1, the approved general line (wording owned by Compliance; draft). */
export const DISC_G_1 = 'Vehicle loans from IDFC FIRST Bank. Interest rate, fees and T&C apply. Subject to credit approval. IDFC FIRST Bank Ltd. Terms: idfcfirstbank.com/vehicle-loans';
export const DEALER_OFFER_LINE = 'Dealer offer. T&C apply.';
const pct = (r: number) => `${(r * 100).toFixed(2)}% p.a.`;
/** Monthly EMI for a model on its representative loan at the live scheme (rounded up to the rupee). */
export const modelEmi = (m: VehicleModel, s: Scheme): number => Math.ceil(emi(m.loan, s.rate, s.months));
/** The per-model rate and fee text (one scheme → one sentence naming every loan amount). */
export function rateLine(models: readonly VehicleModel[], s: Scheme): string {
  const loans = models.map((m) => `${inr(m.loan)} (${m.name})`);
  const joined = loans.length > 1 ? `${loans.slice(0, -1).join(', ')} and ${loans[loans.length - 1]}` : loans[0];
  return `EMI on loan${models.length > 1 ? 's' : ''} of ${joined} for ${s.months} months at ${pct(s.rate)} (reducing). ${s.feeText}. Subject to credit approval. T&C apply. IDFC FIRST Bank Ltd. Terms: idfcfirstbank.com/vehicle-loans`;
}
/** The locked bank text of a creative: general line for a greeting, per-model rate for a festive offer. */
export function bankText(offer: boolean, models: readonly VehicleModel[], b: FestBrand): string {
  return offer && b.scheme ? rateLine(models, b.scheme) : DISC_G_1;
}
/** Instagram caption: editable opener + hashtags, then the locked brand line and the locked bank text. */
export function festiveCaption(fest: Festival, d: FestiveDealer, b: FestBrand, models: readonly VehicleModel[], offer: boolean): { editable: string; locked: string } {
  const tag = `#${d.name.replace(/[^\p{L}\p{N}]/gu, '')}`;
  const from = [d.name, d.place].filter(Boolean).join(', ');
  return {
    editable: `${fest.wish} from ${from}. ${fest.hashtag} ${tag}`,
    locked: [brandLine(d, b), offer ? `${DEALER_OFFER_LINE} ${bankText(true, models, b)}` : DISC_G_1].join('\n'),
  };
}

/* ---------------- Creatives (made by the dealer) ---------------- */

export type CreativeFormat = 'video' | 'banner' | 'print';
export type CreativeStatus = 'rendering' | 'ready' | 'posted' | 'blocked';
export interface FestiveCreative {
  id: string;
  festivalId: string;
  title: string;
  format: CreativeFormat;
  offer: boolean;
  lang: VoiceChoice;
  oemId: string;
  modelIds: string[];
  message: string;
  style: StyleId;
  bg: BgId;
  status: CreativeStatus;
  createdAt: string;
  templateId: string;
  paper?: PaperSize;
}
/** Seed history (mock): 1111 posted a Diwali greeting on 6 Nov 2026. */
export function seedCreatives(mobile: string | undefined): FestiveCreative[] {
  if (!mobile?.endsWith('1111')) return [];
  return [{
    id: 'FC-DIWALI-1111', festivalId: 'DIWALI-2026', title: 'Diwali greeting', format: 'video', offer: false, lang: 'hi', oemId: 'honda',
    modelIds: ['honda-activa-6g', 'honda-shine-125'], message: DEFAULT_MESSAGE, style: 'ST-RAW', bg: 'BG-CREAM', status: 'posted',
    createdAt: '2026-11-06T10:15:00+05:30', templateId: GREET_TPL,
  }];
}
export const creativeTitle = (fest: Festival, offer: boolean, format: CreativeFormat, paper?: PaperSize): string =>
  `${fest.name} ${offer ? 'offer' : 'greeting'}${format === 'banner' ? ' · Banner' : format === 'print' && paper ? ` · ${paper}` : ''}`;
/** "Already made": festivals of this year (IST) with a creative, newest first. */
export function alreadyMade(creatives: readonly FestiveCreative[], now: Date | number): FestiveCreative[] {
  const yr = istDayKey(now).slice(0, 4);
  return creatives.filter((c) => (festivalById(c.festivalId)?.date ?? '').slice(0, 4) === yr || c.createdAt.slice(0, 4) === yr)
    .slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export const VIDEO_STATUS_LABEL: Record<CreativeStatus, string> = { rendering: 'Making video', ready: 'Ready', posted: 'Posted', blocked: 'Blocked' };

/* ---------------- Print ---------------- */

export type PaperSize = 'A5' | 'A4' | 'A3' | '18 × 24 in';
export const PAPER: readonly { id: PaperSize; px: string; mm: string; longPx: number }[] = [
  { id: 'A5', px: '1748 × 2480 px', mm: '148 × 210 mm', longPx: 2480 },
  { id: 'A4', px: '2480 × 3508 px', mm: '210 × 297 mm', longPx: 3508 },
  { id: 'A3', px: '3508 × 4961 px', mm: '297 × 420 mm', longPx: 4961 },
  { id: '18 × 24 in', px: '5400 × 7200 px', mm: '457 × 610 mm', longPx: 7200 },
];
/**
 * Resolution gate: a size is offered only if the official vehicle image reaches 300 effective dpi there. The vehicles
 * take about 40% of the page height, so an image needs ~0.4 × the page's long side in pixels. Mock image heights.
 */
export const IMAGE_PX: Record<string, number> = {
  'honda-activa': 2400, 'honda-shine-125': 2400, 'honda-dio': 1000, 'honda-unicorn': 1000, 'hero-splendor-plus': 2600, 'hero-hf-deluxe': 2600,
  'hero-glamour': 2600, 'hero-hf-100': 2600, 'maruti-swift': 2200, 'maruti-brezza': 2200,
};
export function paperAllowed(paper: PaperSize, imageAssetIds: readonly string[]): { ok: boolean; reason?: string } {
  const p = PAPER.find((x) => x.id === paper)!;
  const need = Math.ceil(p.longPx * 0.4);
  const small = imageAssetIds.find((id) => (IMAGE_PX[id] ?? 0) < need);
  return small ? { ok: false, reason: `Vehicle image too small for ${paper}` } : { ok: true };
}
