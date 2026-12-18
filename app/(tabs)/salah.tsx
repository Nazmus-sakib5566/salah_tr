import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  PrayerName,
  PRAYERS,
  getLocalDateKey,
} from "../../utils/prayerCalculation";

import {
  convertPastPendingToQada,
  updatePrayerStatus,
} from "../../utils/qada";
import { COLORS } from "@/constants/theme";

// ========================================
// TYPES
// ========================================

type PrayerStatus = "pending" | "completed" | "missed";

type PrayerState = Record<PrayerName, PrayerStatus>;

// ========================================
// DEFAULT STATE
// ========================================

const DEFAULT_STATUS: PrayerState = {
  Fajr: "pending",
  Dhuhr: "pending",
  Asr: "pending",
  Maghrib: "pending",
  Isha: "pending",
};

// ========================================
// HELPERS
// ========================================

function normalizeStatus(value: unknown): PrayerStatus {
  if (
    value === "completed" ||
    value === "missed" ||
    value === "pending"
  ) {
    return value;
  }

  return "pending";
}

function normalizePrayerState(raw: any): PrayerState {
  return {
    Fajr: normalizeStatus(raw?.Fajr),
    Dhuhr: normalizeStatus(raw?.Dhuhr),
    Asr: normalizeStatus(raw?.Asr),
    Maghrib: normalizeStatus(raw?.Maghrib),
    Isha: normalizeStatus(raw?.Isha),
  };
}

// ========================================
// SCREEN
// ========================================

export default function SalahScreen() {
  const [today, setToday] = useState(getLocalDateKey());

  const [status, setStatus] =
    useState<PrayerState>(DEFAULT_STATUS);

  const [loading, setLoading] = useState(true);
  const [updatingPrayer, setUpdatingPrayer] =
    useState<PrayerName | null>(null);

  // ========================================
  // LOAD TODAY
  // ========================================

  const loadToday = useCallback(async () => {
    try {
      setLoading(true);

      // ------------------------------------
      // ALWAYS GET FRESH DATE
      // ------------------------------------

      const currentDate = getLocalDateKey();

      setToday(currentDate);

      // ------------------------------------
      // FIRST:
      // Convert previous day's pending
      // into missed + qada
      // ------------------------------------

      await convertPastPendingToQada();

      // ------------------------------------
      // THEN LOAD TODAY
      // ------------------------------------

      const key = `salah_${currentDate}`;

      const saved = await AsyncStorage.getItem(key);

      if (!saved) {
        setStatus(DEFAULT_STATUS);
        return;
      }

      try {
        const parsed = JSON.parse(saved);

        setStatus(normalizePrayerState(parsed));
      } catch (error) {
        console.log(
          "Today status parse error:",
          error
        );

        setStatus(DEFAULT_STATUS);
      }
    } catch (error) {
      console.log("Salah load error:", error);

      Alert.alert(
        "Error",
        "Salah data load korte problem hoyeche."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ========================================
  // RUN WHEN SCREEN FOCUSES
  // ========================================

  useFocusEffect(
    useCallback(() => {
      loadToday();
    }, [loadToday])
  );

  // ========================================
  // UPDATE PRAYER STATUS
  // ========================================

  const setPrayerStatus = async (
    prayer: PrayerName,
    newStatus: "completed" | "missed"
  ) => {
    if (updatingPrayer) return;

    try {
      setUpdatingPrayer(prayer);

      const currentDate = getLocalDateKey();

      setToday(currentDate);

      // ------------------------------------
      // Save status + create / remove
      // Daily Qada in one locked step.
      // ------------------------------------

      const updatedStatus =
        await updatePrayerStatus(
          currentDate,
          prayer,
          newStatus
        );

      setStatus(updatedStatus);
    } catch (error) {
      console.log(
        "Prayer status update error:",
        error
      );

      Alert.alert(
        "Error",
        "Prayer status update korte problem hoyeche."
      );
    } finally {
      setUpdatingPrayer(null);
    }
  };

  // ========================================
  // COUNTS
  // ========================================

  const completedCount = PRAYERS.filter(
    prayer => status[prayer] === "completed"
  ).length;

  const missedCount = PRAYERS.filter(
    prayer => status[prayer] === "missed"
  ).length;

  // IMPORTANT:
  // Pending only TODAY
  const pendingCount = PRAYERS.filter(
    prayer => status[prayer] === "pending"
  ).length;

  const progress =
    Math.round((completedCount / 5) * 100);

  // ========================================
  // PRAYER ICON
  // ========================================

  const getPrayerIcon = (
    prayer: PrayerName
  ): keyof typeof Ionicons.glyphMap => {
    switch (prayer) {
      case "Fajr":
        return "sunny-outline";

      case "Dhuhr":
        return "sunny";

      case "Asr":
        return "partly-sunny-outline";

      case "Maghrib":
        return "cloudy-night-outline";

      case "Isha":
        return "moon-outline";

      default:
        return "moon-outline";
    }
  };

  // ========================================
  // STATUS TEXT
  // ========================================

  const getStatusText = (
    prayerStatus: PrayerStatus
  ) => {
    switch (prayerStatus) {
      case "completed":
        return "Completed";

      case "missed":
        return "Missed";

      default:
        return "Pending";
    }
  };

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Salah data loading...
        </Text>
      </View>
    );
  }

  // ========================================
  // UI
  // ========================================

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ================================== */}
      {/* HEADER */}
      {/* ================================== */}

      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            Salah Tracker
          </Text>

          <Text style={styles.date}>
            {today}
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name="moon"
            size={25}
            color={COLORS.white}
          />
        </View>
      </View>

      {/* ================================== */}
      {/* SUMMARY CARD */}
      {/* ================================== */}

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.summaryTitle}>
              Today&apos;s Progress
            </Text>

            <Text style={styles.summarySubtitle}>
              {completedCount} of 5 prayers completed
            </Text>
          </View>

          <Text style={styles.progressPercentage}>
            {progress}%
          </Text>
        </View>

        {/* PROGRESS BAR */}

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progress}%`,
              },
            ]}
          />
        </View>

        {/* COUNTS */}

        <View style={styles.countRow}>
          <View style={styles.countBox}>
            <Text style={styles.countNumber}>
              {completedCount}
            </Text>

            <Text style={styles.countLabel}>
              Completed
            </Text>
          </View>

          <View style={styles.countBox}>
            <Text style={styles.countNumber}>
              {missedCount}
            </Text>

            <Text style={styles.countLabel}>
              Missed
            </Text>
          </View>

          <View style={styles.countBox}>
            <Text style={styles.countNumber}>
              {pendingCount}
            </Text>

            <Text style={styles.countLabel}>
              Pending
            </Text>
          </View>
        </View>
      </View>

      {/* ================================== */}
      {/* INFO */}
      {/* ================================== */}

      <View style={styles.infoCard}>
        <Ionicons
          name="information-circle-outline"
          size={21}
          color={COLORS.primary}
        />

        <Text style={styles.infoText}>
          NO দিলে নামাজটি Missed হবে এবং একটি
          Daily Qada তৈরি হবে।
        </Text>
      </View>

      {/* ================================== */}
      {/* PRAYERS */}
      {/* ================================== */}

      <Text style={styles.sectionTitle}>
        Today&apos;s Salah
      </Text>

      {PRAYERS.map(prayer => {
        const prayerStatus = status[prayer];

        const isUpdating =
          updatingPrayer === prayer;

        return (
          <View
            key={prayer}
            style={styles.prayerCard}
          >
            {/* LEFT */}

            <View style={styles.prayerLeft}>
              <View style={styles.prayerIcon}>
                <Ionicons
                  name={getPrayerIcon(prayer)}
                  size={24}
                  color={COLORS.primary}
                />
              </View>

              <View>
                <Text style={styles.prayerName}>
                  {prayer}
                </Text>

                <Text style={styles.statusText}>
                  {getStatusText(prayerStatus)}
                </Text>
              </View>
            </View>

            {/* RIGHT */}

            <View style={styles.actions}>
              {isUpdating ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.primary}
                />
              ) : (
                <>
                  {/* YES */}

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() =>
                      setPrayerStatus(
                        prayer,
                        "completed"
                      )
                    }
                    style={[
                      styles.actionButton,
                      styles.yesButton,
                      prayerStatus ===
                        "completed" &&
                        styles.yesButtonActive,
                    ]}
                  >
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={
                        prayerStatus ===
                        "completed"
                          ? COLORS.white
                          : COLORS.success
                      }
                    />

                    <Text
                      style={[
                        styles.yesText,
                        prayerStatus ===
                          "completed" &&
                          styles.activeText,
                      ]}
                    >
                      YES
                    </Text>
                  </TouchableOpacity>

                  {/* NO */}

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() =>
                      setPrayerStatus(
                        prayer,
                        "missed"
                      )
                    }
                    style={[
                      styles.actionButton,
                      styles.noButton,
                      prayerStatus === "missed" &&
                        styles.noButtonActive,
                    ]}
                  >
                    <Ionicons
                      name="close"
                      size={18}
                      color={
                        prayerStatus === "missed"
                          ? COLORS.white
                          : COLORS.danger
                      }
                    />

                    <Text
                      style={[
                        styles.noText,
                        prayerStatus === "missed" &&
                          styles.activeText,
                      ]}
                    >
                      NO
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        );
      })}

      {/* ================================== */}
      {/* BOTTOM NOTE */}
      {/* ================================== */}

      <View style={styles.bottomNote}>
        <Ionicons
          name="shield-checkmark-outline"
          size={20}
          color={COLORS.success}
        />

        <Text style={styles.bottomNoteText}>
          Previous day&apos;s unanswered prayers
          automatically become Missed and are
          added to Qada.
        </Text>
      </View>
    </ScrollView>
  );
}

// ========================================
// STYLES
// ========================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textMuted,
  },

  // ======================================
  // HEADER
  // ======================================

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.text,
  },

  date: {
    marginTop: 4,
    fontSize: 14,
    color: COLORS.textMuted,
  },

  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
  },

  // ======================================
  // SUMMARY
  // ======================================

  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 20,
    marginBottom: 15,

    shadowColor: COLORS.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 4,
    },

    elevation: 3,
  },

  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  summaryTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.text,
  },

  summarySubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.textMuted,
  },

  progressPercentage: {
    fontSize: 25,
    fontWeight: "900",
    color: COLORS.primary,
  },

  progressBackground: {
    height: 9,
    backgroundColor: COLORS.border,
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 18,
  },

  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },

  countRow: {
    flexDirection: "row",
    marginTop: 18,
  },

  countBox: {
    flex: 1,
    alignItems: "center",
  },

  countNumber: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.text,
  },

  countLabel: {
    marginTop: 3,
    fontSize: 11,
    color: COLORS.textMuted,
  },

  // ======================================
  // INFO
  // ======================================

  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primarySoft,
    borderRadius: 16,
    padding: 14,
    marginBottom: 22,
  },

  infoText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.primaryDark,
  },

  // ======================================
  // SECTION
  // ======================================

  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.text,
    marginBottom: 12,
  },

  // ======================================
  // PRAYER CARD
  // ======================================

  prayerCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 15,
    marginBottom: 12,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    shadowColor: COLORS.shadow,
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },

    elevation: 2,
  },

  prayerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  prayerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  prayerName: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.text,
  },

  statusText: {
    marginTop: 3,
    fontSize: 12,
    color: COLORS.textMuted,
  },

  // ======================================
  // ACTIONS
  // ======================================

  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  actionButton: {
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    borderWidth: 1,
  },

  yesButton: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },

  yesButtonActive: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },

  noButton: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBorder,
  },

  noButtonActive: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.danger,
  },

  yesText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.success,
  },

  noText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.danger,
  },

  activeText: {
    color: COLORS.white,
  },

  // ======================================
  // BOTTOM NOTE
  // ======================================

  bottomNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: COLORS.successSoft,
    borderRadius: 16,
    padding: 14,
    marginTop: 10,
  },

  bottomNoteText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.success,
  },
});