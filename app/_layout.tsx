import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLORS } from "@/constants/theme";

export default function RootLayout() {
  return (
    <>
      {/* Every screen is light, so dark status bar text everywhere. */}
      <StatusBar style="dark" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
        }}
        // Keep every screen clear of the notch / status bar.
        // The tab bar already pads the bottom for (tabs) screens;
        // other screens (setup, statistics) need the bottom edge too.
        screenLayout={({ route, children }) => (
          <SafeAreaView
            style={{ flex: 1, backgroundColor: COLORS.background }}
            edges={
              route.name === "(tabs)"
                ? ["top", "left", "right"]
                : ["top", "bottom", "left", "right"]
            }
          >
            {children}
          </SafeAreaView>
        )}
      />
    </>
  );
}
