import * as Haptics from 'expo-haptics';
import { Children, isValidElement, useEffect, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Illustration, type ArtName } from '../illustrations';
import { GLASS, GlassSurface, glassStyles } from './glass';
import { Icon, type IconName } from './icon';
import { AppText } from './text';

export const haptic = {
  tap: () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  },
  success: () => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  impact: () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
};

/** Scrollable page with centered max width and room for the floating tab bar. */
export function Screen({
  children,
  contentStyle,
  padded = true,
  ...rest
}: ScrollViewProps & { children: ReactNode; contentStyle?: StyleProp<ViewStyle>; padded?: boolean }) {
  const theme = useTheme();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.screenContent,
        padded && { paddingHorizontal: Spacing.three },
        contentStyle,
      ]}
      {...rest}>
      {children}
    </ScrollView>
  );
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const base = [
    styles.card,
    { backgroundColor: theme.backgroundElement, borderColor: theme.border },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

export function Chip({
  label,
  color,
  solid = false,
  icon,
  style,
}: {
  label: string;
  color: string;
  solid?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: solid ? color : `${color}1F`, borderColor: solid ? color : `${color}33` },
        style,
      ]}>
      {icon && <Icon name={icon} size={12} color={solid ? '#fff' : color} weight="semibold" />}
      <AppText variant="label" tint={solid ? '#fff' : color} style={{ fontSize: 12 }}>
        {label}
      </AppText>
    </View>
  );
}

/**
 * Selectable pill used for filters and day pickers. On iOS 26 it's a Liquid Glass capsule
 * (tinted with the filter color when selected); elsewhere it keeps the solid/outlined look.
 */
export function Pill({
  label,
  selected,
  onPress,
  color,
  icon,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
  icon?: IconName;
}) {
  const theme = useTheme();
  const active = color ?? theme.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      // Glass must stay fully opaque, so it only scales when pressed.
      style={({ pressed }) => pressed && (GLASS ? styles.pressedScale : styles.pressed)}>
      <GlassSurface
        capsule
        tintColor={selected ? active : undefined}
        style={styles.pill}
        glassStyle={glassStyles.noBorder}
        fallbackStyle={{
          backgroundColor: selected ? active : theme.backgroundElement,
          borderColor: selected ? active : theme.border,
        }}>
        {icon && <Icon name={icon} size={13} color={selected ? '#fff' : theme.textSecondary} weight="semibold" />}
        <AppText variant="label" tint={selected ? '#fff' : theme.text}>
          {label}
        </AppText>
      </GlassSurface>
    </Pressable>
  );
}

export function SectionHeader({
  title,
  overline,
  action,
  onAction,
  style,
}: {
  title: string;
  overline?: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={{ flex: 1 }}>
        {overline && (
          <AppText variant="overline" tint={theme.tint}>
            {overline}
          </AppText>
        )}
        <AppText variant="heading">{title}</AppText>
      </View>
      {action && onAction && (
        <Pressable onPress={onAction} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
          <AppText variant="label" tint={theme.tint}>
            {action}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

/** Settings-style row with a tinted icon tile. */
export function ListRow({
  icon,
  iconColor,
  title,
  subtitle,
  value,
  onPress,
  last,
  trailing,
}: {
  icon?: IconName;
  iconColor?: string;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  last?: boolean;
  trailing?: ReactNode;
}) {
  const theme = useTheme();
  const tile = iconColor ?? theme.tint;
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundSelected }]}>
      {icon && (
        <View style={[styles.rowIcon, { backgroundColor: `${tile}1F` }]}>
          <Icon name={icon} size={18} color={tile} weight="medium" />
        </View>
      )}
      <View style={[styles.rowBody, !last && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="callout" style={{ fontWeight: '500' }}>
            {title}
          </AppText>
          {subtitle && (
            <AppText variant="caption" color="textSecondary" numberOfLines={2}>
              {subtitle}
            </AppText>
          )}
        </View>
        {value && (
          <AppText variant="callout" color="textSecondary">
            {value}
          </AppText>
        )}
        {trailing}
        {onPress && !trailing && <Icon name="chevron" size={13} color={theme.textTertiary} weight="semibold" />}
      </View>
    </Pressable>
  );
}

export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View style={[styles.group, { backgroundColor: theme.backgroundElement, borderColor: theme.border }, style]}>
      {children}
    </View>
  );
}

export function Button({
  label,
  icon,
  onPress,
  variant = 'tinted',
  color,
  labelColor,
  style,
  ...rest
}: Omit<PressableProps, 'style'> & {
  label: string;
  icon?: IconName;
  variant?: 'filled' | 'tinted' | 'plain';
  color?: string;
  labelColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const c = color ?? theme.tint;
  const bg = variant === 'filled' ? c : variant === 'tinted' ? `${c}1C` : 'transparent';
  const fg = labelColor ?? (variant === 'filled' ? '#fff' : c);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={(e) => {
        haptic.tap();
        onPress?.(e);
      }}
      style={({ pressed }) => [styles.button, { backgroundColor: bg }, pressed && styles.pressed, style]}
      {...rest}>
      {icon && <Icon name={icon} size={16} color={fg} weight="semibold" />}
      <AppText variant="label" tint={fg} style={{ fontSize: 14 }} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const BURST_COLORS = ['#F5A524', '#FF6F59', '#3CC9C1', '#E2466D', '#FFD27A', '#8C5FD0'];

/** One confetti particle flying outward from the star. */
function BurstParticle({ progress, angle, color, distance }: { progress: SharedValue<number>; angle: number; color: string; distance: number }) {
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p > 0 && p < 1 ? 1 - p : 0,
      transform: [
        { translateX: Math.cos(angle) * distance * p },
        { translateY: Math.sin(angle) * distance * p },
        { scale: 1 - 0.5 * p },
      ],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.particle, { backgroundColor: color }, style]} />;
}

export function StarButton({
  starred,
  onToggle,
  size = 22,
  label,
}: {
  starred: boolean;
  onToggle: () => void;
  size?: number;
  label?: string;
}) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const burst = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={starred ? `Remove ${label ?? 'item'} from My CDC` : `Add ${label ?? 'item'} to My CDC`}
      accessibilityState={{ selected: starred }}
      hitSlop={12}
      onPress={() => {
        if (starred) {
          haptic.tap();
        } else {
          haptic.success();
          burst.set(0);
          burst.set(withTiming(1, { duration: 520 }));
        }
        scale.set(withSequence(withTiming(1.35, { duration: 110 }), withSpring(1, { damping: 6 })));
        onToggle();
      }}>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        {BURST_COLORS.map((c, i) => (
          <BurstParticle key={c} progress={burst} angle={(i / BURST_COLORS.length) * Math.PI * 2 - Math.PI / 2} color={c} distance={size * 0.95} />
        ))}
        <Animated.View style={animated}>
          <Icon
            name={starred ? 'starFill' : 'star'}
            size={size}
            color={starred ? '#F5A524' : theme.textTertiary}
            weight={starred ? 'semibold' : 'regular'}
          />
        </Animated.View>
      </View>
    </Pressable>
  );
}

/** Pulsing dot that signals something is happening right now. */
export function LiveDot({ color, size = 8 }: { color?: string; size?: number }) {
  const theme = useTheme();
  const c = color ?? theme.live;
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(1, { duration: 1400 }), -1, false));
  }, [pulse]);
  const ring = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - pulse.get()),
    transform: [{ scale: 1 + pulse.get() * 1.6 }],
  }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[{ position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: c }, ring]}
      />
      <View style={{ width: size, height: size, borderRadius: size, backgroundColor: c }} />
    </View>
  );
}

export function EmptyState({
  icon,
  art,
  title,
  body,
  children,
}: {
  icon: IconName;
  art?: ArtName;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.empty}>
      {art ? (
        <Illustration name={art} size={124} />
      ) : (
        <View style={[styles.emptyIcon, { backgroundColor: `${theme.tint}18` }]}>
          <Icon name={icon} size={30} color={theme.tint} />
        </View>
      )}
      <AppText variant="heading" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      <AppText variant="callout" color="textSecondary" style={{ textAlign: 'center', maxWidth: 320 }}>
        {body}
      </AppText>
      {children}
    </Animated.View>
  );
}

/** Children fade and rise in one after another the first time they mount. */
export function Stagger({
  children,
  style,
  gap = Spacing.three,
  step = 60,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
  step?: number;
}) {
  return (
    <View style={[{ gap }, style]}>
      {Children.toArray(children).map((child, i) => (
        <Animated.View
          key={isValidElement(child) && child.key != null ? child.key : i}
          entering={FadeInDown.delay(Math.min(i, 8) * step).duration(420)}
          style={{ gap }}>
          {child}
        </Animated.View>
      ))}
    </View>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const theme = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginLeft: inset }} />;
}

export const styles = StyleSheet.create({
  screenContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingBottom: BottomTabInset + Spacing.six,
    gap: Spacing.three,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    boxShadow: '0 6px 18px rgba(6, 42, 51, 0.06)',
  },
  pressed: { opacity: 0.72, transform: [{ scale: 0.985 }] },
  pressedScale: { transform: [{ scale: 0.96 }] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  group: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.three,
    gap: 12,
    minHeight: 54,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: 12,
    paddingRight: Spacing.three,
    alignSelf: 'stretch',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radius.pill,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.four,
  },
  particle: { position: 'absolute', width: 5, height: 5, borderRadius: 3 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
});
