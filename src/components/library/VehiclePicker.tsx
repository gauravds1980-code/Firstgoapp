import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Sheet } from '../Sheet';
import { Button, Field, Icon, Pill, PressableScale, Text } from '../ui';
import { vehicleImage } from './brandAssets';
import type { HeroVehicle } from './HeroVehiclePair';
import { creativeChrome } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';

/**
 * Design library §7 `VehiclePicker`: Sheet "Change vehicle N". Search inside the featured brand's authorised models
 * only, Top models then Other {Brand} models, official thumbnails, radio / "In use" / "Image coming soon". Nothing
 * changes until the dealer taps Use {model}. No brand switch inside it.
 */
export function VehiclePicker({ visible, slot, brand, models, inUse, current, onUse, onClose }: {
  visible: boolean; slot: number; brand: string; models: readonly HeroVehicle[]; inUse: readonly string[]; current?: string;
  onUse: (modelId: string) => void; onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<string | undefined>(current);
  useEffect(() => { if (visible) { setPick(current); setQ(''); } }, [visible, current]);
  const shown = models.filter((m) => m.name.toLowerCase().includes(q.trim().toLowerCase()));
  const tops = shown.filter((m) => m.top);
  const others = shown.filter((m) => !m.top);
  const chosen = models.find((m) => m.modelId === pick);
  const row = (m: HeroVehicle, i: number) => {
    const src = vehicleImage(m.imageAssetId);
    const used = m.modelId !== current && inUse.includes(m.modelId);
    const disabled = !src || used;
    const on = pick === m.modelId;
    return (
      <PressableScale key={m.modelId} onPress={() => setPick(m.modelId)} disabled={disabled} accessibilityRole="radio" accessibilityState={{ checked: on, disabled }}
        accessibilityLabel={`${m.name}${used ? ', in use' : !src ? ', image coming soon' : ''}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min + 8, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
        <View style={{ width: 64, height: 44, borderRadius: radius.sm, backgroundColor: creativeChrome.vehiclePlate, alignItems: 'center', justifyContent: 'center' }}>
          {src ? <Image source={src} resizeMode="contain" style={{ width: 60, height: 40 }} /> : <Icon name="image-off-outline" size={18} color={creativeChrome.caption} />}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" numberOfLines={1}>{m.name}</Text>
          <Text variant="caption" color={creativeChrome.caption}>{m.top ? `Top model ${m.top}` : brand}</Text>
        </View>
        {used ? <Pill label="In use" /> : !src ? <Pill label="Image coming soon" /> : (
          <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={on ? creativeChrome.selectedBorder : colors.textSecondary} />
        )}
      </PressableScale>
    );
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={`Change vehicle ${slot + 1}`} subtitle={`${brand} models only, as authorised for your dealership · official images only`}
      footer={<Button label={chosen ? `Use ${chosen.name}` : 'Choose a model'} disabled={!chosen || chosen.modelId === current} onPress={() => chosen && onUse(chosen.modelId)} />}>
      <Field label="Search models" hideLabel placeholder={`Search ${brand} models`} value={q} onChangeText={setQ} />
      {tops.length ? <View><Text variant="overline" color={colors.textSecondary}>Top models</Text>{tops.map(row)}</View> : null}
      {others.length ? <View><Text variant="overline" color={colors.textSecondary}>Other {brand} models</Text>{others.map(row)}</View> : null}
      <Text variant="caption" color={creativeChrome.caption}>No uploads and no generated pictures.</Text>
    </Sheet>
  );
}
