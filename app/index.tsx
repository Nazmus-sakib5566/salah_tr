import { useEffect } from "react";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { clearLegacyAccountData } from "../utils/legacyAccount";
import { SETUP_COMPLETED_KEY } from "../utils/qada";

export default function Index() {
  useEffect(() => {
    const start = async () => {
      try {
        // No accounts any more: drop old login data.
        await clearLegacyAccountData();

        const setupCompleted =
          await AsyncStorage.getItem(SETUP_COMPLETED_KEY);

        router.replace(
          setupCompleted === "true" ? "/(tabs)/home" : "/setup"
        );
      } catch (error) {
        console.log("Startup error:", error);
        router.replace("/setup");
      }
    };

    start();
  }, []);

  return null;
}
