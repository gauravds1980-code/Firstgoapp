import React from 'react';
import { Image, View } from 'react-native';
import { Card, Icon, Pill, PressableScale, Text } from '../ui';
import { vehicleImage } from './brandAssets';
import { creativeChrome } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';

export interface HeroVehicle { modelId: string; name: string; imageAssetId: string | null; top?: 1 | 2; emi?: string }

/**
 * Design library §7 `HeroVehiclePair`, `editor` mode (in app): the featured brand's top two hero models as two tiles
 * side by side — official image on a primaryTint plate, "Top model N" pill, name, "Official {Brand} image", Change and
 * Remove. One vehicle left → full-width tile, Remove becomes the caption "Last vehicle". `emi` (offer on) is shown
 * under the name. The `scene` layouts are drawn by the template preview.
 */
export function HeroVehiclePair({ brand, vehicles, onChange, onRemove }: {
  brand: string; vehicles: readonly HeroVehicle[]; onChange: (slot: number) => void; onRemove: (slot: number) => void;
}) {
  const last = vehicles.length <= 1;
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {vehicles.map((v, i) => {
        const src = vehicleImage(v.imageAssetId);
        return (
          <Card key={v.modelId} style={{ flex: 1, minWidth: 0, padding: space.sm, gap: space.xxs }}>
            <View style={{ height: 76, borderRadius: radius.sm, backgroundColor: creativeChrome.vehiclePlate, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {src ? <Image source={src} resizeMode="contain" style={{ width: '90%', height: 68 }} accessibilityLabel={`Official ${brand} image of ${v.name}`} />
                : <Text variant="caption" color={creativeChrome.caption}>Image coming soon</Text>}
            </View>
            <View style={{ alignSelf: 'flex-start' }}><Pill label={v.top ? `Top model ${v.top}` : `Vehicle ${i + 1}`} tone={v.top ? 'brand' : 'neutral'} /></View>
            <Text variant="bodyStrong" numberOfLines={1}>{v.name}</Text>
            {v.emi ? <Text variant="label" color={colors.text}>{v.emi}</Text> : null}
            <Text variant="caption" color={creativeChrome.caption} numberOfLines={1}>Official {brand} image</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <PressableScale onPress={() => onChange(i)} accessibilityRole="button" accessibilityLabel={`Change ${v.name}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs, minHeight: touch.min }}>
                <Icon name="swap-horizontal" size={18} color={creativeChrome.link} />
                <Text variant="label" color={creativeChrome.link}>Change</Text>
              </PressableScale>
              {last ? <Text variant="caption" color={creativeChrome.caption}>Last vehicle</Text> : (
                <PressableScale onPress={() => onRemove(i)} accessibilityRole="button" accessibilityLabel={`Remove ${v.name}`}
                  style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="trash-can-outline" size={20} color={colors.textSecondary} />
                </PressableScale>
              )}
            </View>
          </Card>
        );
      })}
    </View>
  );
}
