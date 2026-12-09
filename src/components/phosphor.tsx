/**
 * Phosphor icons (design-a). Per-icon deep imports only, so Metro bundles these few glyphs and not all
 * ~1500 from the package index. The rest of the app keeps Material Community Icons via `Icon` in ui.tsx.
 *
 * Treatment (one, everywhere): a Phosphor `fill` glyph inside a coloured 40dp icon well. The glyph colour
 * comes from wellGlyph(), so mustard wells get ink (7.4:1) and teal / navy / maroon / primaryDark wells
 * get white (≥ 7.4:1). Never white on mustard.
 */
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import type { IconProps, IconWeight } from 'phosphor-react-native';
import { HandCoinsIcon } from 'phosphor-react-native/src/icons/HandCoins';
import { ChartPieIcon } from 'phosphor-react-native/src/icons/ChartPie';
import { SealCheckIcon } from 'phosphor-react-native/src/icons/SealCheck';
import { IdentificationCardIcon } from 'phosphor-react-native/src/icons/IdentificationCard';
import { VaultIcon } from 'phosphor-react-native/src/icons/Vault';
import { WarehouseIcon } from 'phosphor-react-native/src/icons/Warehouse';
import { HandshakeIcon } from 'phosphor-react-native/src/icons/Handshake';
import { PlayCircleIcon } from 'phosphor-react-native/src/icons/PlayCircle';
import { MotorcycleIcon } from 'phosphor-react-native/src/icons/Motorcycle';
import { CarProfileIcon } from 'phosphor-react-native/src/icons/CarProfile';
import { TruckIcon } from 'phosphor-react-native/src/icons/Truck';
import { CurrencyInrIcon } from 'phosphor-react-native/src/icons/CurrencyInr';
import { InstagramLogoIcon } from 'phosphor-react-native/src/icons/InstagramLogo';
import { FilmStripIcon } from 'phosphor-react-native/src/icons/FilmStrip';
import { UserPlusIcon } from 'phosphor-react-native/src/icons/UserPlus';
import { StarIcon } from 'phosphor-react-native/src/icons/Star';
import { SparkleIcon } from 'phosphor-react-native/src/icons/Sparkle';
import { SunIcon } from 'phosphor-react-native/src/icons/Sun';
import { FlagIcon } from 'phosphor-react-native/src/icons/Flag';
import { FlowerLotusIcon } from 'phosphor-react-native/src/icons/FlowerLotus';
import { MoonStarsIcon } from 'phosphor-react-native/src/icons/MoonStars';
import { FireIcon } from 'phosphor-react-native/src/icons/Fire';
import { FlowerIcon } from 'phosphor-react-native/src/icons/Flower';
import { ConfettiIcon } from 'phosphor-react-native/src/icons/Confetti';
import { radius } from '../theme/tokens';
import { wellGlyph } from '../theme/contrast';
import { GlassSurface } from './Glass';

const GLYPHS = {
  payouts: HandCoinsIcon,
  portfolio: ChartPieIcon,
  cases: SealCheckIcon,
  rc: IdentificationCardIcon,
  tradeAdvance: VaultIcon,
  inventoryFunding: WarehouseIcon,
  workingCapital: HandshakeIcon,
  help: PlayCircleIcon,
  twoWheeler: MotorcycleIcon,
  car: CarProfileIcon,
  cv: TruckIcon,
  // v1.4.6 design library: Money in flight (well colors.tileNavy).
  moneyInFlight: CurrencyInrIcon,
  // v1.5.0 video suite: Instagram connect row (well colors.tileNavy) and the creatives glyph.
  instagram: InstagramLogoIcon,
  videos: FilmStripIcon,
  // v1.5.0 Feature 8: upgrade leads (well colors.tileTeal).
  leads: UserPlusIcon,
  // v1.5.0 feature 7: festival glyphs for the festive calendar rows (well colors.primary, white glyph).
  festStar: StarIcon,
  festSparkle: SparkleIcon,
  festSun: SunIcon,
  festFlag: FlagIcon,
  festLotus: FlowerLotusIcon,
  festMoon: MoonStarsIcon,
  festDiya: FireIcon,
  festFlower: FlowerIcon,
  festConfetti: ConfettiIcon,
} as const satisfies Record<string, React.FC<IconProps>>;

export type PhosphorName = keyof typeof GLYPHS;

export function PhIcon({ name, size = 22, color, weight = 'fill' }: { name: PhosphorName; size?: number; color: string; weight?: IconWeight }) {
  const G = GLYPHS[name];
  return <G size={size} color={color} weight={weight} />;
}

/** 40dp coloured icon well with a fill glyph in the contrast-safe colour for that well. */
export function IconWell({ name, bg, size = 40, glyph = 22, style, glass = false }: { name: PhosphorName; bg: string; size?: number; glyph?: number; style?: StyleProp<ViewStyle>;
  /** v1.5.11-demo: the shared glass recipe on the chip (tinted translucent glass, white rim, soft sheen, soft shadow). Same box, same glyph colour rule. */
  glass?: boolean }) {
  if (glass) {
    return (
      <GlassSurface width={size} height={size} radius={radius.md} tint={bg} sheen="soft" shadow="card" rimWidth={1.25} style={[{ flexShrink: 0 }, style]}
        contentStyle={{ alignItems: 'center', justifyContent: 'center' }}>
        <PhIcon name={name} size={glyph} color={wellGlyph(bg)} />
      </GlassSurface>
    );
  }
  return (
    <View style={[{ width: size, height: size, borderRadius: radius.md, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, style]}>
      <PhIcon name={name} size={glyph} color={wellGlyph(bg)} />
    </View>
  );
}
