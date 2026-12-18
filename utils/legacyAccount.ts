import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

// Older versions had a local register / login screen. The app no longer
// has accounts: everything stays on this device. This removes what those
// versions stored (name, email, login flag and the saved password), so
// the password does not stay in the device keychain.
const LEGACY_ASYNC_KEYS = ["salah_user", "is_logged_in"];
const LEGACY_PASSWORD_KEY = "user_password";

export async function clearLegacyAccountData(): Promise<void> {
  try {
    await Promise.all([
      AsyncStorage.multiRemove(LEGACY_ASYNC_KEYS),
      SecureStore.deleteItemAsync(LEGACY_PASSWORD_KEY),
    ]);
  } catch (error) {
    // Not critical: the app works the same without this cleanup.
    console.log("Legacy account cleanup error:", error);
  }
}
