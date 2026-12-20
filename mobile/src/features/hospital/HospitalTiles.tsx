import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText, Button, SectionHeader, type IconName } from '@/components';
import { ActionGrid, ActionTile } from '@/components/v3/ActionTile';
import { t, type StringKey } from '@/i18n';
import { createThemedStyles } from '@/theme';
import type { BranchFeature } from '@/types';

import { useBranchInfo } from './hooks';

type Tile = { id: string; route: string; icon: IconName; label: StringKey; feature?: BranchFeature };

const TILES: readonly Tile[] = [
  { id: 'hospital', route: '/hospital', icon: 'business-outline', label: 'hospital.tile.hospital' },
  { id: 'pharmacy', route: '/pharmacy', icon: 'medkit-outline', label: 'hospital.tile.pharmacy', feature: 'pharmacy' },
  { id: 'visits', route: '/visits', icon: 'document-text-outline', label: 'hospital.tile.visits' },
  { id: 'labs', route: '/labs', icon: 'flask-outline', label: 'hospital.tile.labs', feature: 'labs' },
  { id: 'bills', route: '/bills', icon: 'receipt-outline', label: 'hospital.tile.bills', feature: 'bills' },
  { id: 'reminders', route: '/reminders', icon: 'alarm-outline', label: 'hospital.tile.reminders' },
];

/** Home: what the selected hospital offers. A tile appears only when the hospital is known to offer it. */
export function HospitalTiles() {
  const styles = useStyles();
  const info = useBranchInfo();
  const features = info.data?.features;
  return (
    <View style={styles.section} testID="hospital-tiles">
      <SectionHeader title={t('hospital.yours')} />
      <ActionGrid>
        {TILES.filter((tile) => !tile.feature || features?.[tile.feature]).map((tile) => (
          <ActionTile
            key={tile.id}
            icon={tile.icon}
            label={t(tile.label)}
            onPress={() => router.push(tile.route)}
            testID={`hospital-tile-${tile.id}`}
          />
        ))}
      </ActionGrid>
      {info.isError && !features ? (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <AppText variant="caption" color="textMuted" style={styles.errorText}>
            {t('hospital.tilesError')}
          </AppText>
          <Button
            label={t('common.retry')}
            variant="ghost"
            block={false}
            loading={info.isRefetching}
            onPress={() => info.refetch()}
            testID="hospital-tiles-retry"
          />
        </View>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  section: { gap: spacing.sm },
  error: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  errorText: { flex: 1 },
}));
