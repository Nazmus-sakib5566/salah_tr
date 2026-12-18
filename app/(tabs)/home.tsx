import { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";

import {
  PRAYERS,
  PrayerName,
  getLocalDateKey,
  calculateTotalDays,
} from "../../utils/prayerCalculation";

import {
  FARD_START_DATE_KEY,
  convertPastPendingToQada,
  getTotalOutstandingQada,
  normalizeDailyStatus,
} from "../../utils/qada";
import { COLORS } from "@/constants/theme";

type PrayerState =
  | "pending"
  | "completed"
  | "missed";

type PrayerStatus = {
  [key in PrayerName]: PrayerState;
};

const DEFAULT_STATUS: PrayerStatus = {
  Fajr: "pending",
  Dhuhr: "pending",
  Asr: "pending",
  Maghrib: "pending",
  Isha: "pending",
};

export default function Home() {
  const [startDate, setStartDate] =
    useState<string | null>(null);

  const [totalDays, setTotalDays] =
    useState(0);

  const [todayStatus, setTodayStatus] =
    useState<PrayerStatus>(
      DEFAULT_STATUS
    );

  const [totalQada, setTotalQada] =
    useState(0);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [])
  );

  const loadDashboard = async () => {
    try {
      const savedDate =
        await AsyncStorage.getItem(
          FARD_START_DATE_KEY
        );

      if (savedDate) {
        setStartDate(savedDate);

        setTotalDays(
          calculateTotalDays(savedDate)
        );
      } else {
        setStartDate(null);
        setTotalDays(0);
      }

      // Past unanswered / missing days -> Missed + Qada,
      // so the Qada count below is up to date.
      await convertPastPendingToQada();

      const today = getLocalDateKey();

      const savedSalah =
        await AsyncStorage.getItem(
          `salah_${today}`
        );

      let parsedSalah: unknown = null;

      try {
        parsedSalah = savedSalah
          ? JSON.parse(savedSalah)
          : null;
      } catch {
        parsedSalah = null;
      }

      // Missing / broken values -> "pending".
      setTodayStatus(
        normalizeDailyStatus(parsedSalah)
      );

      // Daily + Previous (initial) Qada,
      // same total as the Qada tab and Statistics.
      setTotalQada(
        await getTotalOutstandingQada()
      );
    } catch (error) {
      console.log(
        "Dashboard error:",
        error
      );
    }
  };

  const completedCount =
    PRAYERS.filter(
      prayer =>
        todayStatus[prayer] ===
        "completed"
    ).length;

  const missedCount =
    PRAYERS.filter(
      prayer =>
        todayStatus[prayer] ===
        "missed"
    ).length;

  const pendingCount =
    PRAYERS.filter(
      prayer =>
        todayStatus[prayer] ===
        "pending"
    ).length;

  const progress = Math.round(
    (completedCount / 5) * 100
  );

  return (
    <ScrollView
      contentContainerStyle={
        styles.container
      }
      showsVerticalScrollIndicator={false}
    >
      {/* HEADER */}

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.greeting}>
            Assalamu Alaikum 👋
          </Text>

          <Text style={styles.title}>
            Salah Tracker
          </Text>

          <Text style={styles.headerSubtitle}>
            Stay consistent with your Salah
          </Text>
        </View>

        <View style={styles.dateBadge}>
          <Text style={styles.dateIcon}>
            📅
          </Text>

          <Text style={styles.dateBadgeText}>
            {getLocalDateKey()}
          </Text>
        </View>
      </View>

      {/* PROGRESS CARD */}

      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <View>
            <Text
              style={styles.progressCardTitle}
            >
              Today
              &apos;s Progress
            </Text>

            <Text style={styles.progressSub}>
              {completedCount} of 5 Salah
              completed
            </Text>
          </View>

          <View style={styles.percentCircle}>
            <Text style={styles.progressPercent}>
              {progress}%
            </Text>
          </View>
        </View>

        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progress}%`,
              },
            ]}
          />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.miniStat}>
            <Text style={styles.miniNumber}>
              {completedCount}
            </Text>

            <Text style={styles.miniLabel}>
              Completed
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.miniStat}>
            <Text style={styles.miniNumber}>
              {missedCount}
            </Text>

            <Text style={styles.miniLabel}>
              Missed
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.miniStat}>
            <Text style={styles.miniNumber}>
              {pendingCount}
            </Text>

            <Text style={styles.miniLabel}>
              Pending
            </Text>
          </View>
        </View>
      </View>

      {/* FARD TRACKING */}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Fard Tracking
        </Text>

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Text style={styles.infoIcon}>
              📅
            </Text>

            <Text style={styles.infoLabel}>
              Start Date
            </Text>
          </View>

          <Text style={styles.infoValue}>
            {startDate || "Not Set"}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Text style={styles.infoIcon}>
              🗓️
            </Text>

            <Text style={styles.infoLabel}>
              Tracking Days
            </Text>
          </View>

          <Text style={styles.infoValue}>
            {totalDays}
          </Text>
        </View>

        <View
          style={[
            styles.infoRow,
            styles.lastInfoRow,
          ]}
        >
          <View style={styles.infoLeft}>
            <Text style={styles.infoIcon}>
              🕌
            </Text>

            <Text style={styles.infoLabel}>
              Total Fard
            </Text>
          </View>

          <Text style={styles.infoValue}>
            {totalDays * 5}
          </Text>
        </View>
      </View>

      {/* TODAY'S SALAH */}

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Today&apos;s Salah
            </Text>

            <Text style={styles.sectionSub}>
              Your prayer status today
            </Text>
          </View>

          <Pressable
            onPress={() =>
              router.push(
                "/(tabs)/salah"
              )
            }
            style={styles.openButton}
          >
            <Text style={styles.openButtonText}>
              Open →
            </Text>
          </Pressable>
        </View>

        {PRAYERS.map(prayer => {
          const prayerStatus =
            todayStatus[prayer];

          return (
            <View
              key={prayer}
              style={styles.prayerRow}
            >
              <View style={styles.prayerLeft}>
                <View
                  style={[
                    styles.prayerDot,
                    prayerStatus ===
                      "completed" &&
                      styles.completedDot,
                    prayerStatus ===
                      "missed" &&
                      styles.missedDot,
                    prayerStatus ===
                      "pending" &&
                      styles.pendingDot,
                  ]}
                />

                <Text style={styles.prayerName}>
                  {prayer}
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,

                  prayerStatus ===
                    "completed" &&
                    styles.completedBadge,

                  prayerStatus ===
                    "missed" &&
                    styles.missedBadge,

                  prayerStatus ===
                    "pending" &&
                    styles.pendingBadge,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,

                    prayerStatus ===
                      "completed" &&
                      styles.completedText,

                    prayerStatus ===
                      "missed" &&
                      styles.missedText,

                    prayerStatus ===
                      "pending" &&
                      styles.pendingText,
                  ]}
                >
                  {prayerStatus ===
                  "completed"
                    ? "YES ✓"
                    : prayerStatus ===
                      "missed"
                    ? "NO ✕"
                    : "Pending"}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* QADA CARD */}

      <View style={styles.qadaCard}>
        <View style={styles.qadaTop}>
          <View>
            <Text style={styles.sectionTitle}>
              Qada Salah
            </Text>

            <Text style={styles.qadaSub}>
              Outstanding prayers
            </Text>
          </View>

          <View style={styles.qadaCountBox}>
            <Text style={styles.qadaNumber}>
              {totalQada}
            </Text>
          </View>
        </View>

        <Pressable
          style={styles.qadaButton}
          onPress={() =>
            router.push(
              "/(tabs)/qada"
            )
          }
        >
          <Text style={styles.qadaButtonText}>
            Manage Qada
          </Text>

          <Text style={styles.qadaArrow}>
            →
          </Text>
        </Pressable>
      </View>

      {/* QUICK ACTIONS */}

      <Text style={styles.quickTitle}>
        Quick Actions
      </Text>

      <View style={styles.quickGrid}>
        <Pressable
          style={styles.quickCard}
          onPress={() =>
            router.push(
              "/(tabs)/salah"
            )
          }
        >
          <Text style={styles.quickIcon}>
            🕌
          </Text>

          <Text style={styles.quickText}>
            Salah
          </Text>
        </Pressable>

        <Pressable
          style={styles.quickCard}
          onPress={() =>
            router.push(
              "/(tabs)/qada"
            )
          }
        >
          <Text style={styles.quickIcon}>
            🔄
          </Text>

          <Text style={styles.quickText}>
            Qada
          </Text>
        </Pressable>

        <Pressable
          style={styles.quickCard}
          onPress={() =>
            router.push(
              "/(tabs)/history"
            )
          }
        >
          <Text style={styles.quickIcon}>
            📅
          </Text>

          <Text style={styles.quickText}>
            History
          </Text>
        </Pressable>

        <Pressable
          style={styles.quickCard}
          onPress={() =>
            router.push(
              "/statistics"
            )
          }
        >
          <Text style={styles.quickIcon}>
            📊
          </Text>

          <Text style={styles.quickText}>
            Statistics
          </Text>
        </Pressable>
      </View>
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

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginTop: 10,
    marginBottom: 20,
  },

  headerLeft: {
    flex: 1,
  },

  greeting: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: "700",
    marginBottom: 5,
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: COLORS.text,
  },

  headerSubtitle: {
    color: COLORS.textMuted,
    marginTop: 4,
    fontSize: 13,
  },

  dateBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignItems: "center",
    marginLeft: 10,
  },

  dateIcon: {
    fontSize: 16,
    marginBottom: 2,
  },

  dateBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "700",
  },

  progressCard: {
    backgroundColor: COLORS.primary,
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  progressCardTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.white,
  },

  progressSub: {
    color: COLORS.onPrimaryMuted,
    marginTop: 5,
    fontSize: 13,
  },

  percentCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },

  progressPercent: {
    fontSize: 17,
    fontWeight: "bold",
    color: COLORS.white,
  },

  progressBar: {
    height: 9,
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 20,
  },

  progressFill: {
    height: "100%",
    backgroundColor: COLORS.white,
    borderRadius: 10,
  },

  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
  },

  miniStat: {
    flex: 1,
    alignItems: "center",
  },

  divider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.3)",
  },

  miniNumber: {
    color: COLORS.white,
    fontSize: 21,
    fontWeight: "bold",
  },

  miniLabel: {
    color: COLORS.onPrimaryMuted,
    fontSize: 11,
    marginTop: 3,
  },

  card: {
    backgroundColor: COLORS.white,
    padding: 18,
    borderRadius: 17,
    marginBottom: 16,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: COLORS.text,
  },

  sectionSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 3,
  },

  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  lastInfoRow: {
    borderBottomWidth: 0,
  },

  infoLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  infoIcon: {
    fontSize: 17,
    marginRight: 10,
  },

  infoLabel: {
    color: COLORS.textMuted,
    fontSize: 14,
  },

  infoValue: {
    fontWeight: "bold",
    color: COLORS.text,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },

  openButton: {
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 9,
  },

  openButtonText: {
    color: COLORS.primary,
    fontWeight: "bold",
    fontSize: 12,
  },

  prayerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  prayerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  prayerDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: 10,
    backgroundColor: COLORS.textFaint,
  },

  completedDot: {
    backgroundColor: COLORS.success,
  },

  missedDot: {
    backgroundColor: COLORS.danger,
  },

  pendingDot: {
    backgroundColor: COLORS.textFaint,
  },

  prayerName: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.text,
  },

  statusBadge: {
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 20,
  },

  completedBadge: {
    backgroundColor: COLORS.successSoft,
  },

  missedBadge: {
    backgroundColor: COLORS.dangerSoft,
  },

  pendingBadge: {
    backgroundColor: COLORS.pendingSoft,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "bold",
  },

  completedText: {
    color: COLORS.success,
  },

  missedText: {
    color: COLORS.danger,
  },

  pendingText: {
    color: COLORS.textMuted,
  },

  qadaCard: {
    backgroundColor: COLORS.white,
    padding: 18,
    borderRadius: 17,
    marginBottom: 20,
  },

  qadaTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  qadaSub: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 4,
  },

  qadaCountBox: {
    width: 55,
    height: 55,
    borderRadius: 15,
    backgroundColor: COLORS.warningSoft,
    justifyContent: "center",
    alignItems: "center",
  },

  qadaNumber: {
    fontSize: 25,
    fontWeight: "bold",
    color: COLORS.warning,
  },

  qadaButton: {
    backgroundColor: COLORS.primary,
    padding: 13,
    borderRadius: 11,
    marginTop: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  qadaButtonText: {
    color: COLORS.white,
    fontWeight: "bold",
    fontSize: 15,
  },

  qadaArrow: {
    color: COLORS.white,
    fontSize: 18,
    marginLeft: 7,
  },

  quickTitle: {
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 12,
  },

  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  quickCard: {
    width: "48%",
    backgroundColor: COLORS.white,
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: "center",
    marginBottom: 12,
  },

  quickIcon: {
    fontSize: 25,
    marginBottom: 6,
  },

  quickText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
});