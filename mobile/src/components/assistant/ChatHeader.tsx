import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, GlassSurface, IconButton, type IconName } from '@/components';
import { assistantStrings } from '@/features/assistant/strings';
import { createThemedStyles, useTheme } from '@/theme';

import { HelperAvatar } from './HelperAvatar';

const s = assistantStrings.chat;
const HEADER_AVATAR_SIZE = 40;

export type ChatMenuItem = 'rename' | 'clear' | 'about';

const MENU: readonly { id: ChatMenuItem; label: string; icon: IconName }[] = [
  { id: 'rename', label: s.menuRename, icon: 'create-outline' },
  { id: 'clear', label: s.menuClear, icon: 'trash-outline' },
  { id: 'about', label: s.menuAbout, icon: 'information-circle-outline' },
];

export type ChatHeaderProps = {
  name: string;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onMenu: (item: ChatMenuItem) => void;
  onClose: () => void;
};

/** Frosted panel header: helper avatar, name, subtitle, options menu and close. */
export function ChatHeader({ name, menuOpen, onToggleMenu, onMenu, onClose }: ChatHeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <GlassSurface bordered={false} style={styles.header}>
        <View style={styles.row}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <HelperAvatar size={HEADER_AVATAR_SIZE} />
          </View>
          <View style={styles.titles}>
            <AppText variant="subheading" numberOfLines={1} accessibilityRole="header" testID="chat-header-name">
              {name}
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {s.subtitle}
            </AppText>
          </View>
          <IconButton
            icon="ellipsis-horizontal"
            accessibilityLabel={s.menu}
            onPress={onToggleMenu}
            variant="plain"
            size={40}
            testID="chat-menu-button"
          />
          <IconButton icon="close" accessibilityLabel={s.close} onPress={onClose} variant="tonal" size={40} testID="chat-close" />
        </View>
      </GlassSurface>
      {menuOpen ? <ChatMenu onSelect={onMenu} /> : null}
    </View>
  );
}

function ChatMenu({ onSelect }: { onSelect: (item: ChatMenuItem) => void }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <View style={styles.menu} accessibilityRole="menu" testID="chat-menu">
      {MENU.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => onSelect(item.id)}
          accessibilityRole="menuitem"
          accessibilityLabel={item.label}
          style={({ pressed }) => [styles.menuItem, pressed ? styles.menuPressed : null]}
          testID={`chat-menu-${item.id}`}
        >
          <Ionicons name={item.icon} size={iconSize.md} color={item.id === 'clear' ? colors.danger : colors.textStrong} />
          <AppText variant="label" color={item.id === 'clear' ? 'danger' : 'textStrong'}>
            {item.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, touch, elevation }) => ({
  wrap: { zIndex: 2 },
  header: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.glassBorder },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  titles: { flex: 1, minWidth: 0 },
  menu: {
    position: 'absolute',
    top: '100%',
    right: spacing.lg,
    minWidth: 220,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...elevation.level3,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.minSize, paddingHorizontal: spacing.lg },
  menuPressed: { backgroundColor: colors.neutralBg },
}));
