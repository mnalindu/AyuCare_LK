import { View } from 'react-native';

import { initials } from '@/lib/format';
import { createThemedStyles } from '@/theme';

import { AppText } from './AppText';

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const styles = useStyles();
  return (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <AppText variant={size >= 56 ? 'heading' : 'label'} color="primary" maxFontSizeMultiplier={1.2}>
        {initials(name)}
      </AppText>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  avatar: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
}));
