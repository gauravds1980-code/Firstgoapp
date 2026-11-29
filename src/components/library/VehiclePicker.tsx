import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '../Sheet';
import { Button, Field, Icon, Pill, PressableScale, Text } from '../ui';
import { VehicleThumb } from './HeroVehiclePair';
import { colors, space, touch } from '../../theme/tokens';
import { HERO_MODELS, modelsFor, OEMS, type OemId, type VehicleModel } from '../../services/creatives';

/**
 * Design library §7 VehiclePicker: Sheet "Change vehicle n". Only the featured brand's authorised models (no brand switch),
 * search inside that list, Top models then Other {brand} models; "In use" for the other slot, "Image coming soon"
 * disabled. Nothing changes until Use.
 */
export function VehiclePicker({ visible, slot, oem, current, other, onClose, onUse }: {
  visible: boolean; slot: number; oem: OemId; current?: VehicleModel; other?: VehicleModel; onClose: () => void; onUse: (m: VehicleModel) => void;
}) {
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<string | undefined>(current?.modelId);
  useEffect(() => { if (visible) { setPick(current?.modelId); setQ(''); } }, [visible, current?.modelId]);
  const all = useMemo(() => modelsFor(oem).filter((m) => !q.trim() || m.name.toLowerCase().includes(q.trim().toLowerCase())), [oem, q]);
  const ranked = HERO_MODELS[oem].ranked.slice(0, 2);
  const top = all.filter((m) => ranked.includes(m.modelId));
  const rest = all.filter((m) => !ranked.includes(m.modelId));
  const chosen = all.find((m) => m.modelId === pick) ?? modelsFor(oem).find((m) => m.modelId === pick);
  const brand = OEMS[oem].name;
  const row = (m: VehicleModel) => {
    const inUse = other?.modelId === m.modelId;
    const disabled = !m.image || inUse;
    const on = pick === m.modelId;
    return (
      <PressableScale key={m.modelId} disabled={disabled} dimDisabled={false} onPress={() => setPick(m.modelId)} accessibilityRole="radio" accessibilityState={{ selected: on, disabled }}
        accessibilityLabel={`${m.name}${!m.image ? ', image coming soon' : inUse ? ', in use' : ''}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min + 8, opacity: disabled ? 0.7 : 1 }}>
        <VehicleThumb model={m} w={64} h={44} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong">{m.name}</Text>
          <Text variant="caption" color={colors.textSecondary}>{ranked.includes(m.modelId) ? `Top model ${ranked.indexOf(m.modelId) + 1}` : `${brand} · ${m.product === 'twoWheeler' ? 'TW' : m.product === 'car' ? 'Car' : 'CV'}`}</Text>
        </View>
        {!m.image ? <Pill label="Image coming soon" tone="neutral" /> : inUse ? <Pill label="In use" tone="info" />
          : <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={on ? colors.primary : colors.textSecondary} />}
      </PressableScale>
    );
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={`Change vehicle ${slot + 1}`} subtitle={`${brand} models only, as authorised for your dealership · official images only`}
      footer={<Button label={chosen ? `Use ${chosen.name}` : 'Use'} disabled={!chosen?.image || chosen.modelId === current?.modelId} onPress={() => chosen && onUse(chosen)} />}>
      <Field label="Search" hideLabel placeholder={`Search ${brand} models`} value={q} onChangeText={setQ} />
      {top.length ? <Text variant="overline" color={colors.textSecondary}>TOP MODELS</Text> : null}
      {top.map(row)}
      {rest.length ? <Text variant="overline" color={colors.textSecondary}>OTHER {brand.toUpperCase()} MODELS</Text> : null}
      {rest.map(row)}
      {!all.length ? <Text variant="body" color={colors.textSecondary}>No {brand} model matches.</Text> : null}
      <Text variant="caption" color={colors.textSecondary}>No uploads and no generated pictures.</Text>
    </Sheet>
  );
}
