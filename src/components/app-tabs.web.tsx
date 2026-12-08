// Browser preview only (used for design review); the shipping iPhone app uses native tabs.
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabListProps,
  type TabTriggerSlotProps,
} from "expo-router/ui";
import { forwardRef, type ComponentRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { AppText } from "@/components/ui/text";
import { useTheme } from "@/hooks/use-theme";

type TabButtonProps = TabTriggerSlotProps & { icon: IconName; label: string };

const TabButton = forwardRef<ComponentRef<typeof Pressable>, TabButtonProps>(function TabButton(
  { icon, label, isFocused, ...props },
  ref,
) {
  const theme = useTheme();
  const color = isFocused ? theme.tint : theme.textSecondary;
  return (
    <Pressable ref={ref} {...props} style={styles.tab}>
      <Icon name={icon} size={22} color={color} />
      <AppText
        variant="caption"
        tint={color}
        style={{ fontSize: 10.5, fontWeight: "600" }}
      >
        {label}
      </AppText>
    </Pressable>
  );
});

function Bar({ children, ...props }: TabListProps) {
  const theme = useTheme();
  return (
    <View {...props} style={styles.barWrap}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: `${theme.backgroundElement}EE`,
            borderColor: theme.border,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: "100%" }} />
      <TabList asChild>
        <Bar>
          <TabTrigger name="(today)" href="/(today)" asChild>
            <TabButton icon="sun" label="Today" />
          </TabTrigger>
          <TabTrigger name="(program)" href="/(program)" asChild>
            <TabButton icon="calendar" label="Program" />
          </TabTrigger>
          <TabTrigger name="(agenda)" href="/(agenda)" asChild>
            <TabButton icon="star" label="My CDC" />
          </TabTrigger>
          <TabTrigger name="(info)" href="/(info)" asChild>
            <TabButton icon="map" label="Info & Maps" />
          </TabTrigger>
          <TabTrigger name="(search)" href="/(search)" asChild>
            <TabButton icon="search" label="Search" />
          </TabTrigger>
        </Bar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 14,
    alignItems: "center",
  },
  bar: {
    flexDirection: "row",
    borderRadius: 32,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
    boxShadow: "0 10px 30px rgba(6,42,51,0.18)",
  },
  tab: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    width: 66,
    paddingVertical: 4,
  },
});
