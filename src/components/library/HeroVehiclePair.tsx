import React from 'react';
import { Image, View } from 'react-native';
import { Card, Icon, Pill, PressableScale, Text } from '../ui';
import { vehicleImage } from './vehicleImages';
import { creativeTone } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';
import { OEMS, type VehicleModel } from '../../services/creatives';

export function VehicleThumb({ model, w, h }: { model: VehicleModel; w: number; h: number }) {
  const src = vehicleImage(model.image?.key);
  return (
    <View style={{ width: w, height: h, borderRadius: radius.sm, backgroundColor: creativeTone.plate, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {src ? <Image source={src} resizeMode="contain" style={{ width: '92%', height: '92%' }} accessibilityIgnoresInvertColors accessibilityLabel={`Official ${OEMS[model.oemId].name} image of ${model.name}`} />
        : <Icon name="image-off-outline" size={20} color={colors.textMuted} />}
    </View>
  );
}

/**
 * Design library §7 HeroVehiclePair, `editor` mode: the featured brand's top two models as two tiles (official image on
 * a primaryTint plate, "Top model n" pill, name, "Official {brand} image", Change, Remove). At least one stays: the last
 * tile's Remove becomes the caption "Last vehicle" and the tile goes full width. The scene layouts are drawn by
 * CreativeFrame.
 */
export function HeroVehiclePair({ vehicles, onChange, onRemove, notes }: {
  vehicles: VehicleModel[]; onChange: (slot: number) => void; onRemove: (slot: number) => void; notes?: (string | null)[];
}) {
  const last = vehicles.length === 1;
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {vehicles.map((v, i) => (
        <Card key={v.modelId} style={{ flex: 1, gap: space.xs, padding: space.sm }}>
          <Pill label={`Top model ${i + 1}`} tone="neutral" />
          <VehicleThumb model={v} w={last ? 220 : 140} h={last ? 120 : 84} />
          <Text variant="bodyStrong" numberOfLines={2}>{v.name}</Text>
          <Text variant="caption" color={colors.textSecondary}>Official {OEMS[v.oemId].name} image</Text>
          {notes?.[i] ? <Text variant="caption" color={colors.danger}>{notes[i]}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap' }}>
            <PressableScale glass="secondary" onPress={() => onChange(i)} accessibilityRole="button" accessibilityLabel={`Change vehicle ${i + 1}, ${v.name}`}
              style={{ minHeight: touch.min, paddingHorizontal: space.sm, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="swap-horizontal" size={18} color={colors.primary} />
              <Text variant="label" color={colors.primary}>Change</Text>
            </PressableScale>
            {last ? <Text variant="caption" color={colors.textSecondary}>Last vehicle</Text> : (
              <PressableScale onPress={() => onRemove(i)} accessibilityRole="button" accessibilityLabel={`Remove ${v.name}`}
                style={{ minHeight: touch.min, paddingHorizontal: space.xs, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name="trash-can-outline" size={18} color={colors.textSecondary} />
                <Text variant="label" color={colors.textSecondary}>Remove</Text>
              </PressableScale>
            )}
          </View>
        </Card>
      ))}
    </View>
  );
}
