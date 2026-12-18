import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  PRAYERS,
  PrayerName,
  getLocalDateKey,
} from "../../utils/prayerCalculation";

import {
  FARD_START_DATE_KEY,
  convertPastPendingToQada,
  getQadaRecords,
  QadaRecord,
  updatePrayerStatus,
} from "../../utils/qada";
import { COLORS } from "@/constants/theme";

type PrayerState = "pending" | "completed" | "missed";

type PrayerStatus = Record<PrayerName, PrayerState>;

type HistoryDay = {
  date: string;
  status: PrayerStatus;
};

const PRAYER_LABELS: Record<PrayerName, string> = {
  Fajr: "Fajr",
  Dhuhr: "Dhuhr",
  Asr: "Asr",
  Maghrib: "Maghrib",
  Isha: "Isha",
};

const normalizeStatus = (value: unknown): PrayerState => {
  if (value === "completed" || value === "missed") {
    return value;
  }
  return "pending";
};

const normalizePrayerStatus = (parsed: any): PrayerStatus => ({
  Fajr: normalizeStatus(parsed?.Fajr),
  Dhuhr: normalizeStatus(parsed?.Dhuhr),
  Asr: normalizeStatus(parsed?.Asr),
  Maghrib: normalizeStatus(parsed?.Maghrib),
  Isha: normalizeStatus(parsed?.Isha),
});

const getCompletedCount = (status: PrayerStatus) =>
  PRAYERS.filter((prayer) => status[prayer] === "completed").length;

const getMissedCount = (status: PrayerStatus) =>
  PRAYERS.filter((prayer) => status[prayer] === "missed").length;

export default function HistoryScreen() {
  const [history, setHistory] = useState<HistoryDay[]>([]);
  const [qadaRecords, setQadaRecords] = useState<QadaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  // showSpinner = false: refresh in place (after a YES / NO),
  // so the list keeps its scroll position.
  const loadHistory = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);

      // First: past pending / missing days -> Missed + Qada.
      // Read the keys only after this, so days it created show up.
      await convertPastPendingToQada();

      const [allKeys, startDate] = await Promise.all([
        AsyncStorage.getAllKeys(),
        AsyncStorage.getItem(FARD_START_DATE_KEY),
      ]);

      const salahKeys = allKeys.filter((key) => {
        if (!/^salah_\d{4}-\d{2}-\d{2}$/.test(key)) return false;

        const date = key.slice("salah_".length);

        return !startDate || date >= startDate;
      });

      const [entries, records] = await Promise.all([
        AsyncStorage.multiGet(salahKeys),
        getQadaRecords(),
      ]);

      const historyData: HistoryDay[] = [];

      for (const [key, raw] of entries) {
        if (!raw) continue;

        try {
          historyData.push({
            date: key.slice("salah_".length),
            status: normalizePrayerStatus(JSON.parse(raw)),
          });
        } catch (error) {
          console.log("Could not parse:", key, error);
        }
      }

      historyData.sort((a, b) => b.date.localeCompare(a.date));

      setHistory(historyData);
      setQadaRecords(records);
    } catch (error) {
      console.log("History load error:", error);
      Alert.alert("Error", "History load korte problem hoyeche.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const getQadaForPrayer = (date: string, prayer: PrayerName) =>
    qadaRecords.find(
      (record) =>
        record.date === date &&
        record.prayer === prayer &&
        record.source !== "initial"
    );

  const updatePrayer = async (
    date: string,
    prayer: PrayerName,
    newState: "completed" | "missed"
  ) => {
    const updateKey = `${date}_${prayer}`;
    if (updating === updateKey) return;

    try {
      setUpdating(updateKey);

      // Status + Daily Qada change in one locked step.
      await updatePrayerStatus(date, prayer, newState);

      await loadHistory(false);
    } catch (error) {
      console.log("Prayer update error:", error);
      Alert.alert("Error", "Prayer update korte problem hoyeche.");
    } finally {
      setUpdating(null);
    }
  };

  const handleYes = (date: string, prayer: PrayerName) => {
    Alert.alert(
      "Mark as Completed?",
      `${PRAYER_LABELS[prayer]} completed hoyeche?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "YES",
          onPress: () => updatePrayer(date, prayer, "completed"),
        },
      ]
    );
  };

  const handleNo = (date: string, prayer: PrayerName) => {
    Alert.alert(
      "Mark as Missed?",
      `${PRAYER_LABELS[prayer]} missed hoyeche? Eta Qada-te add hobe.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "NO",
          style: "destructive",
          onPress: () => updatePrayer(date, prayer, "missed"),
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading History...</Text>
      </View>
    );
  }

  if (history.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIcon}>
          <Ionicons name="calendar-outline" size={42} color={COLORS.textMuted} />
        </View>
        <Text style={styles.emptyTitle}>No History Yet</Text>
        <Text style={styles.emptyText}>
          Your Salah history will appear here.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Salah History</Text>
          <Text style={styles.headerSubtitle}>
            Review and update your previous Salah
          </Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="calendar" size={25} color={COLORS.primary} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {history.map((day) => {
          const completed = getCompletedCount(day.status);
          const missed = getMissedCount(day.status);
          const isToday = day.date === getLocalDateKey();
          const pending = isToday ? 5 - completed - missed : 0;

          return (
            <View key={day.date} style={styles.dayCard}>
              <View style={styles.dateRow}>
                <View>
                  <Text style={styles.dateText}>{day.date}</Text>
                  <Text style={styles.dateHint}>
                    {isToday ? "Today • Daily Salah" : "Daily Salah"}
                  </Text>
                </View>
                <View style={styles.progressBadge}>
                  <Text style={styles.progressBadgeText}>
                    {completed}/5
                  </Text>
                  <Ionicons name="checkmark" size={16} color={COLORS.success} />
                </View>
              </View>

              <View style={styles.summaryBox}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Completed</Text>
                  <Text style={[styles.summaryNumber, { color: COLORS.success }]}>
                    {completed}
                  </Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Missed</Text>
                  <Text
                    style={[
                      styles.summaryNumber,
                      { color: missed > 0 ? COLORS.danger : COLORS.textMuted },
                    ]}
                  >
                    {missed}
                  </Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Pending</Text>
                  <Text
                    style={[
                      styles.summaryNumber,
                      { color: pending > 0 ? COLORS.warning : COLORS.textMuted },
                    ]}
                  >
                    {pending}
                  </Text>
                </View>
              </View>

              {PRAYERS.map((prayer, index) => {
                const state = day.status[prayer];
                const qada = getQadaForPrayer(day.date, prayer);
                const isUpdating = updating === `${day.date}_${prayer}`;

                return (
                  <View
                    key={prayer}
                    style={[
                      styles.prayerRow,
                      index === PRAYERS.length - 1 && styles.lastPrayerRow,
                    ]}
                  >
                    <View style={styles.prayerLeft}>
                      <Text style={styles.prayerName}>
                        {PRAYER_LABELS[prayer]}
                      </Text>

                      {state === "missed" && qada && (
                        <View
                          style={[
                            styles.qadaBadge,
                            qada.performed && styles.qadaDoneBadge,
                          ]}
                        >
                          <Ionicons
                            name={
                              qada.performed
                                ? "checkmark-circle"
                                : "time-outline"
                            }
                            size={14}
                            color={qada.performed ? COLORS.success : COLORS.warning}
                          />
                          <Text
                            style={[
                              styles.qadaBadgeText,
                              qada.performed && styles.qadaDoneText,
                            ]}
                          >
                            {qada.performed
                              ? "Qada Done ✓"
                              : "Qada Outstanding"}
                          </Text>
                        </View>
                      )}

                      {state === "pending" && isToday && (
                        <View style={styles.actionRow}>
                          <Pressable
                            disabled={isUpdating}
                            onPress={() => handleYes(day.date, prayer)}
                            style={styles.yesButton}
                          >
                            <Ionicons name="checkmark" size={15} color={COLORS.success} />
                            <Text style={styles.yesButtonText}>YES</Text>
                          </Pressable>
                          <Pressable
                            disabled={isUpdating}
                            onPress={() => handleNo(day.date, prayer)}
                            style={styles.noButton}
                          >
                            <Ionicons name="close" size={15} color={COLORS.danger} />
                            <Text style={styles.noButtonText}>NO</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>

                    <View style={styles.statusContainer}>
                      {state === "completed" && (
                        <View style={styles.statusYes}>
                          <Text style={styles.statusYesText}>YES</Text>
                          <Ionicons name="checkmark" size={18} color={COLORS.success} />
                        </View>
                      )}
                      {state === "missed" && (
                        <View style={styles.statusNo}>
                          <Text style={styles.statusNoText}>NO</Text>
                          <Ionicons name="close" size={18} color={COLORS.danger} />
                        </View>
                      )}
                      {state === "pending" && (
                        <Text style={styles.pendingText}>-</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          );
        })}
        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: { marginTop: 12, fontSize: 15, color: COLORS.textMuted },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 35,
    backgroundColor: COLORS.background,
  },
  emptyIcon: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },
  emptyTitle: { fontSize: 22, fontWeight: "800", color: COLORS.text },
  emptyText: {
    marginTop: 8,
    textAlign: "center",
    fontSize: 14,
    color: COLORS.textMuted,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 25, fontWeight: "800", color: COLORS.text },
  headerSubtitle: { marginTop: 4, fontSize: 13, color: COLORS.textMuted },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: { padding: 14 },
  dayCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 4,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 2,
    marginBottom: 14,
  },
  dateText: { fontSize: 20, fontWeight: "800", color: COLORS.text },
  dateHint: { marginTop: 3, fontSize: 12, color: COLORS.textFaint },
  progressBadge: {
    minWidth: 64,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 17,
    backgroundColor: COLORS.successSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  progressBadgeText: { fontSize: 14, fontWeight: "800", color: COLORS.success },
  summaryBox: {
    backgroundColor: COLORS.background,
    borderRadius: 15,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  summaryItem: { flex: 1 },
  summaryLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "center",
    fontWeight: "600",
  },
  summaryNumber: {
    marginTop: 2,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  summaryDivider: { width: 1, height: 28, backgroundColor: COLORS.border },
  prayerRow: {
    minHeight: 72,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  lastPrayerRow: { borderBottomWidth: 0 },
  prayerLeft: { flex: 1, paddingRight: 8 },
  prayerName: { fontSize: 17, fontWeight: "500", color: COLORS.text },
  statusContainer: {
    minWidth: 62,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  statusYes: { flexDirection: "row", alignItems: "center", gap: 2 },
  statusYesText: { fontSize: 14, fontWeight: "800", color: COLORS.success },
  statusNo: { flexDirection: "row", alignItems: "center", gap: 2 },
  statusNoText: { fontSize: 14, fontWeight: "800", color: COLORS.danger },
  pendingText: { fontSize: 19, fontWeight: "600", color: COLORS.textMuted },
  actionRow: { flexDirection: "row", marginTop: 8, gap: 8 },
  yesButton: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  yesButtonText: { fontSize: 12, fontWeight: "800", color: COLORS.success },
  noButton: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  noButtonText: { fontSize: 12, fontWeight: "800", color: COLORS.danger },
  qadaBadge: {
    alignSelf: "flex-start",
    marginTop: 7,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: COLORS.warningSoft,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  qadaBadgeText: { fontSize: 11, fontWeight: "700", color: COLORS.warning },
  qadaDoneBadge: { backgroundColor: COLORS.successSoft },
  qadaDoneText: { color: COLORS.success },
  buttonPressed: { opacity: 0.65 },
  disabledButton: { opacity: 0.5 },
  bottomSpace: { height: 30 },
});