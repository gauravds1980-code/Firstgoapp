import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { PressableScale, Text } from '../ui';
import { CreativeFrame } from './CreativeFrame';
import { creativeTone } from '../../theme/library';
import { colors, gutter, radius, space } from '../../theme/tokens';
import { DEFAULT_MOOD, schemeBadges, type CreativeDealer, type ShownVehicle, type StarterTemplate, type VehicleModel } from '../../services/creatives';

/**
 * Design library §7 TemplateGallery: the approved starter templates for the featured brand as 4:5 tiles (real official
 * vehicle images, the dealer's pair already dropped in), name and one-line hook. Selecting one marks it; the screen's
 * footer carries "Use {template}".
 */
export function TemplateGallery({ templates, value, onSelect, dealer, oem, vehicles, today }: {
  templates: StarterTemplate[]; value: string | null; onSelect: (id: string) => void; dealer: CreativeDealer; oem: string;
  vehicles: { model: VehicleModel; scheme?: ShownVehicle['scheme'] }[]; today: string;
}) {
  const { width } = useWindowDimensions();
  const tileW = Math.floor((Math.min(width, 480) - gutter.screen * 2 - space.sm) / 2);
  const lead = vehicles[0]!.model;
  const shown = vehicles.filter((v) => v.scheme).map((v) => ({ model: v.model, scheme: v.scheme! }));
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }} accessibilityRole="radiogroup">
      {templates.map((t) => {
        const on = t.id === value;
        const tx = t.text({ brand: oem, lead, dealerName: dealer.name ?? '' });
        const badges = t.badges(today).map((b) => (b.kind === 'scheme' ? schemeBadges(shown).find((s) => s.label === b.label) ?? b : b));
        return (
          <PressableScale key={t.id} onPress={() => onSelect(t.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${t.name}. ${t.hook}`}
            style={{ width: tileW, gap: space.xxs, padding: space.xxs, borderRadius: radius.md, borderWidth: on ? 2 : 1, borderColor: on ? creativeTone.selectedBorder : creativeTone.tileBorder, backgroundColor: on ? creativeTone.selectedFill : colors.surface }}>
            <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
              <CreativeFrame width={tileW - space.xxs * 2} scene="banner" dealer={dealer} oem={oem} vehicles={vehicles} showEmi={t.financeHook || shown.length > 0}
                headline={tx.headline} offerLine={tx.offerLine} subText={tx.subText} visualId={t.visualId} badges={badges} mood={DEFAULT_MOOD} background={t.background} foreground={t.foreground} />
            </View>
            <Text variant="bodyStrong" numberOfLines={1}>{t.name}</Text>
            <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{t.hook}{t.financeHook ? ' · bank rate text always shown' : ''}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
