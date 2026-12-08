import { requireOptionalNativeModule } from 'expo';
import { Link, useIsPreview, useRouter, type Href, type LinkMenuActionProps } from 'expo-router';
import type { ReactElement, ReactNode } from 'react';
import {
  LogBox,
  Platform,
  Pressable,
  StyleSheet,
  type AccessibilityRole,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

/**
 * Expo Router's long-press previews, context menus and Apple zoom transitions are iOS-only and
 * backed by the `ExpoRouterNativeLinkPreview` native module (part of expo-router, which Expo Go
 * bundles). If that module is missing, expo-router renders such links as nothing at all, so we
 * check for it at runtime and fall back to a plain Pressable + router.push (Android, web, and any
 * binary without the module).
 */
export const PEEK =
  Platform.OS === 'ios' &&
  !Platform.isTV &&
  (globalThis as { RN$Bridgeless?: boolean }).RN$Bridgeless === true &&
  requireOptionalNativeModule('ExpoRouterNativeLinkPreview') != null;

/**
 * Zoom from a card into its detail screen (iOS 18+; older iOS gets the normal push).
 * Expo marks this API alpha and notes glitches with screens that have a header, so it's one
 * switch: set to false to keep previews and menus but use the standard push.
 */
export const ZOOM = PEEK && true;

if (ZOOM) {
  // Committing a peek (tapping the preview) on a zoom link uses the normal push instead of the
  // zoom, because zoom + preview needs modal screens. Expo Router logs a dev warning about it.
  LogBox.ignoreLogs([/Zoom transition with link preview is only supported/]);
}

export type PeekAction = {
  key: string;
  title: string;
  /** SF Symbol name. */
  icon: NonNullable<LinkMenuActionProps['icon']>;
  onPress: () => void;
  subtitle?: string;
  /** Shows a checkmark (e.g. "This is me"). */
  isOn?: boolean;
  destructive?: boolean;
  /** Opens a system sheet (share). Runs once the menu has finished closing so the sheet can present. */
  presentsSheet?: boolean;
};

const MENU_DISMISS_MS = 450;

type SurfaceProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
  /** Injected by Link's slot; dropped so the card keeps its own accessibility role. */
  href?: string;
};

/**
 * Pressable that takes a plain style plus a pressed style. Link's `asChild` slot merges styles
 * as objects (a style function would be lost), so the pressed state is resolved in here.
 */
function PressableSurface({ style, pressedStyle, href: _href, role: _role, ...rest }: SurfaceProps) {
  return <Pressable {...rest} style={({ pressed }) => [style, pressed && pressedStyle]} />;
}

/**
 * A tappable card or row that opens `href`. On iOS it also gets a long-press peek of the
 * destination, an optional context menu, and (with `zoom`) a zoom transition into the screen.
 * Children must not navigate on their own; nested buttons (like the star) still work.
 */
export function PeekLink({
  href,
  actions,
  zoom = false,
  onPress,
  style,
  pressedStyle,
  accessibilityRole,
  accessibilityLabel,
  children,
}: {
  href: Href;
  actions?: PeekAction[];
  zoom?: boolean;
  /** Side effect before navigating, e.g. a haptic tap. */
  onPress?: () => void;
  style: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const inPreview = useIsPreview();

  if (!PEEK || inPreview) {
    return (
      <PressableSurface
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        onPress={() => {
          onPress?.();
          router.push(href);
        }}
        style={style}
        pressedStyle={pressedStyle}>
        {children}
      </PressableSurface>
    );
  }

  return (
    <Link href={href} asChild onPress={onPress ? () => onPress() : undefined}>
      <Link.Trigger withAppleZoom={zoom && ZOOM}>
        <PressableSurface
          accessibilityRole={accessibilityRole}
          accessibilityLabel={accessibilityLabel}
          // The slot rejects style arrays, so hand it one flat object.
          style={StyleSheet.flatten(style)}
          pressedStyle={pressedStyle}>
          {children}
        </PressableSurface>
      </Link.Trigger>
      <Link.Preview />
      {actions && actions.length > 0 ? (
        <Link.Menu>
          {actions.map((a) => (
            <Link.MenuAction
              key={a.key}
              icon={a.icon}
              subtitle={a.subtitle}
              isOn={a.isOn}
              destructive={a.destructive}
              onPress={a.presentsSheet ? () => setTimeout(a.onPress, MENU_DISMISS_MS) : a.onPress}>
              {a.title}
            </Link.MenuAction>
          ))}
        </Link.Menu>
      ) : null}
    </Link>
  );
}

/** Marks the element a zooming card lands on in the detail screen. No-op where zoom is off. */
export function ZoomTarget({ children }: { children: ReactElement }) {
  if (!ZOOM) return children;
  return <Link.AppleZoomTarget>{children}</Link.AppleZoomTarget>;
}
