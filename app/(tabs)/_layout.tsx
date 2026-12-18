import { Tabs } from "expo-router";
import { Text } from "react-native";
import { COLORS } from "@/constants/theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>
              🏠
            </Text>
          ),
        }}
      />

      <Tabs.Screen
        name="salah"
        options={{
          title: "Salah",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>
              🕌
            </Text>
          ),
        }}
      />

      <Tabs.Screen
        name="qada"
        options={{
          title: "Qada",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>
              🔄
            </Text>
          ),
        }}
      />

      <Tabs.Screen
        name="history"
        options={{
          title: "History",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>
              📅
            </Text>
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>
              ⚙️
            </Text>
          ),
        }}
      />
    </Tabs>
  );
}