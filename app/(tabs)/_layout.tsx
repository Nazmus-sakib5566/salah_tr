import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

import { COLORS } from "@/constants/theme";

type IconName = keyof typeof Ionicons.glyphMap;

// Filled icon for the selected tab, outline for the others.
function tabIcon(filled: IconName, outline: IconName) {
  function TabIcon({
    color,
    focused,
    size,
  }: {
    color: string;
    focused: boolean;
    size: number;
  }) {
    return (
      <Ionicons
        name={focused ? filled : outline}
        size={size}
        color={color}
      />
    );
  }

  return TabIcon;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: tabIcon("home", "home-outline"),
        }}
      />

      <Tabs.Screen
        name="salah"
        options={{
          title: "Salah",
          tabBarIcon: tabIcon("moon", "moon-outline"),
        }}
      />

      <Tabs.Screen
        name="qada"
        options={{
          title: "Qada",
          tabBarIcon: tabIcon("refresh-circle", "refresh-circle-outline"),
        }}
      />

      <Tabs.Screen
        name="history"
        options={{
          title: "History",
          tabBarIcon: tabIcon("calendar", "calendar-outline"),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Settings",
          tabBarIcon: tabIcon("settings", "settings-outline"),
        }}
      />
    </Tabs>
  );
}
