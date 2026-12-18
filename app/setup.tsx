import { useState } from "react";

import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

import { router } from "expo-router";

import { getLocalDateKey } from "../utils/prayerCalculation";
import { setFardStartDate } from "../utils/qada";
import { COLORS } from "@/constants/theme";

export default function SetupScreen() {
  const [selectedDate, setSelectedDate] =
    useState<Date | null>(null);

  const [showPicker, setShowPicker] =
    useState(false);

  const handleDateChange = (
    event: DateTimePickerEvent,
    date?: Date
  ) => {
    // Android: the picker is a dialog that fires
    // onChange once (set / dismissed), so close it.
    // iOS: the spinner is inline and fires onChange
    // on every scroll, so keep it open until Done.
    if (Platform.OS === "android") {
      setShowPicker(false);
    }

    if (event.type === "dismissed") {
      return;
    }

    if (date) {
      setSelectedDate(date);
    }
  };

  const openPicker = () => {
    // iOS spinner starts on today; select it so
    // Done / Continue work without scrolling.
    if (
      Platform.OS === "ios" &&
      !selectedDate
    ) {
      setSelectedDate(new Date());
    }

    setShowPicker(true);
  };

  const handleContinue = async () => {
    if (!selectedDate) {
      Alert.alert(
        "Error",
        "Please select your Fard Start Date."
      );
      return;
    }

    try {
      const dateKey =
        getLocalDateKey(selectedDate);

      // Saves the date and brings past days /
      // Qada in line with it (also when changed
      // later from Profile).
      await setFardStartDate(dateKey);

      router.replace(
        "/(tabs)/home"
      );
    } catch (error) {
      console.log(
        "Setup error:",
        error
      );

      Alert.alert(
        "Error",
        "Fard Start Date save করা যায়নি। আবার চেষ্টা করুন।"
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Fard Start Date
      </Text>

      <Text style={styles.description}>
        যে তারিখ থেকে আপনার ৫ ওয়াক্ত ফরজ
        নামাজ track করতে চান সেই তারিখ
        নির্বাচন করুন।
      </Text>

      {/* SELECT DATE */}

      <Pressable
        style={styles.dateButton}
        onPress={openPicker}
      >
        <Text style={styles.dateButtonText}>
          {selectedDate
            ? selectedDate.toLocaleDateString()
            : "Select Date"}
        </Text>
      </Pressable>

      {/* DATE PICKER */}

      {showPicker && (
        <View style={styles.pickerBox}>
          <DateTimePicker
            value={
              selectedDate ||
              new Date()
            }
            mode="date"
            display={
              Platform.OS === "android"
                ? "calendar"
                : "spinner"
            }
            maximumDate={
              new Date()
            }
            minimumDate={
              new Date(1950, 0, 1)
            }
            onChange={
              handleDateChange
            }
            // Setup background is always light, so keep
            // the iOS spinner text dark in Dark Mode too.
            themeVariant="light"
          />

          {Platform.OS === "ios" && (
            <Pressable
              style={styles.doneButton}
              onPress={() =>
                setShowPicker(false)
              }
            >
              <Text style={styles.doneText}>
                Done
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {/* CONTINUE */}

      <Pressable
        style={[
          styles.continueButton,
          !selectedDate &&
            styles.disabledButton,
        ]}
        disabled={!selectedDate}
        onPress={
          handleContinue
        }
      >
        <Text style={styles.continueText}>
          Continue
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 25,
    backgroundColor: COLORS.background,
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 15,
  },

  description: {
    fontSize: 16,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 30,
  },

  dateButton: {
    backgroundColor: COLORS.white,
    padding: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  dateButtonText: {
    textAlign: "center",
    fontSize: 18,
  },

  pickerBox: {
    alignItems: "center",
    marginTop: 15,
  },

  doneButton: {
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 10,
    backgroundColor: COLORS.white,
  },

  doneText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "bold",
  },

  continueButton: {
    backgroundColor: COLORS.primary,
    padding: 17,
    borderRadius: 12,
    marginTop: 25,
  },

  disabledButton: {
    backgroundColor: COLORS.textFaint,
  },

  continueText: {
    color: COLORS.white,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "bold",
  },
});