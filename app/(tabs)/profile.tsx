import { useCallback, useState } from "react";

import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  router,
  useFocusEffect,
} from "expo-router";

import {
  FARD_START_DATE_KEY,
  resetSalahAndQadaData,
} from "../../utils/qada";
import { COLORS } from "@/constants/theme";

export default function ProfileScreen() {
  const [startDate, setStartDate] =
    useState<string>("");

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );

  const loadProfile = async () => {
    try {
      const savedDate =
        await AsyncStorage.getItem(
          FARD_START_DATE_KEY
        );

      if (savedDate) {
        setStartDate(savedDate);
      }
    } catch (error) {
      console.log(
        "Profile error:",
        error
      );
    }
  };

  // Change Fard Start Date
  const changeStartDate = () => {
    Alert.alert(
      "Change Fard Start Date",
      "নতুন Fard Start Date সেট করতে Setup page-এ যাবেন?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Continue",
          onPress: () => {
            router.push("/setup");
          },
        },
      ]
    );
  };

  // Reset Salah + Qada data
  const handleResetData = () => {
    Alert.alert(
      "Reset Data",
      "সব Salah History এবং Qada data মুছে যাবে। Fard Start Date থাকবে, তাই সেই তারিখ থেকে গতকাল পর্যন্ত সব নামাজ আবার Missed হিসেবে Qada-তে যোগ হবে। নতুন করে শুরু করতে চাইলে Fard Start Date-ও বদলে নিন। আপনি কি নিশ্চিত?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            try {
              await resetSalahAndQadaData();

              Alert.alert(
                "Success",
                "Salah এবং Qada data reset হয়েছে।"
              );
            } catch (error) {
              console.log(
                "Reset data error:",
                error
              );
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      contentContainerStyle={
        styles.container
      }
    >
      <Text style={styles.title}>
        Settings
      </Text>

      <Text style={styles.note}>
        আপনার সব Salah ও Qada data শুধু এই ফোনেই
        সংরক্ষিত থাকে।
      </Text>

      {/* Fard Start Date */}
      <View style={styles.card}>
        <Text style={styles.label}>
          Fard Start Date
        </Text>

        <Text style={styles.value}>
          {startDate || "Not set"}
        </Text>
      </View>

      {/* Change Start Date */}
      <Pressable
        style={styles.button}
        onPress={changeStartDate}
      >
        <Text style={styles.buttonText}>
          Change Fard Start Date
        </Text>
      </Pressable>

      {/* Reset Data */}
      <Pressable
        style={styles.resetButton}
        onPress={handleResetData}
      >
        <Text style={styles.resetText}>
          Reset Salah & Qada Data
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
    backgroundColor: COLORS.background,
    flexGrow: 1,
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    marginBottom: 8,
  },

  note: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginBottom: 20,
  },

  card: {
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
  },

  label: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginBottom: 6,
  },

  value: {
    fontSize: 18,
    fontWeight: "600",
  },

  button: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
  },

  buttonText: {
    color: COLORS.white,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "bold",
  },

  resetButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.danger,
    padding: 16,
    borderRadius: 12,
    marginTop: 25,
  },

  resetText: {
    color: COLORS.danger,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "bold",
  },
});