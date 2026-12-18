import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  PRAYERS,
  PrayerName,
  calculateTotalDays,
  getLocalDateKey,
} from "../utils/prayerCalculation";

import {
  convertPastPendingToQada,
  getQadaCountByPrayer,
  getTotalOutstandingQada,
  getTotalPerformedQada,
} from "../utils/qada";
import { COLORS } from "@/constants/theme";

type PrayerStats = {
  completed: number;
  missed: number;
  pending: number;
};

type QadaStats = Record<PrayerName, number>;

const EMPTY_PRAYER_STATS: PrayerStats = {
  completed: 0,
  missed: 0,
  pending: 0,
};

const EMPTY_QADA_STATS: QadaStats = {
  Fajr: 0,
  Dhuhr: 0,
  Asr: 0,
  Maghrib: 0,
  Isha: 0,
};

const PRAYER_COLORS: Record<PrayerName, string> = {
  Fajr: "#60A5FA",
  Dhuhr: "#FBBF24",
  Asr: "#A78BFA",
  Maghrib: "#FB923C",
  Isha: "#34D399",
};

export default function StatisticsScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [totalDays, setTotalDays] = useState(0);
  const [totalFard, setTotalFard] = useState(0);

  const [prayerStats, setPrayerStats] =
    useState<PrayerStats>(EMPTY_PRAYER_STATS);

  const [qadaOutstanding, setQadaOutstanding] = useState(0);
  const [qadaPerformed, setQadaPerformed] = useState(0);

  const [qadaByPrayer, setQadaByPrayer] =
    useState<QadaStats>(EMPTY_QADA_STATS);

  const loadStatistics = useCallback(async () => {
    try {
      const startDate = await AsyncStorage.getItem(
        "fard_start_date"
      );

      if (!startDate) {
        setTotalDays(0);
        setTotalFard(0);
        setPrayerStats(EMPTY_PRAYER_STATS);
        setQadaOutstanding(0);
        setQadaPerformed(0);
        setQadaByPrayer(EMPTY_QADA_STATS);
        return;
      }

      const today = getLocalDateKey();
      const days = calculateTotalDays(startDate);
      const fard = days * PRAYERS.length;

      setTotalDays(days);
      setTotalFard(fard);

      // Previous pending becomes missed + Qada.
      // Today's pending remains pending.
      await convertPastPendingToQada();

      const allKeys = await AsyncStorage.getAllKeys();

      const salahKeys = allKeys.filter((key) =>
        /^salah_\d{4}-\d{2}-\d{2}$/.test(key)
      );

      let completed = 0;
      let missed = 0;

      for (const key of salahKeys) {
        const date = key.substring("salah_".length);

        if (date < startDate || date > today) {
          continue;
        }

        const raw = await AsyncStorage.getItem(key);

        if (!raw) continue;

        let data: Record<string, unknown>;

        try {
          data = JSON.parse(raw);
        } catch {
          continue;
        }

        for (const prayer of PRAYERS) {
          const status = data[prayer];

          if (status === "completed") {
            completed++;
          } else if (status === "missed") {
            missed++;
          }
        }
      }

      // Total Fard = completed + missed + pending.
      // Qada is tracked separately and isn't added to Total Fard.
      const pending = Math.max(
        0,
        fard - completed - missed
      );

      setPrayerStats({
        completed,
        missed,
        pending,
      });

      const [outstanding, performed, byPrayer] =
        await Promise.all([
          getTotalOutstandingQada(),
          getTotalPerformedQada(),
          getQadaCountByPrayer(),
        ]);

      setQadaOutstanding(outstanding);
      setQadaPerformed(performed);
      setQadaByPrayer(byPrayer);
    } catch (error) {
      console.error("Statistics error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadStatistics();
    }, [loadStatistics])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void loadStatistics();
  }, [loadStatistics]);

  const completionPercentage =
    totalFard > 0
      ? Math.min(
          100,
          Math.round(
            (prayerStats.completed / totalFard) * 100
          )
        )
      : 0;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>
          Loading statistics...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Back (this screen sits outside the tabs) */}
        <Pressable
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace("/(tabs)/home")
          }
          style={styles.backButton}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons
            name="chevron-back"
            size={22}
            color={COLORS.primary}
          />
          <Text style={styles.backText}>Back</Text>
        </Pressable>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>
              YOUR JOURNEY
            </Text>
            <Text style={styles.headerTitle}>
              Statistics
            </Text>
            <Text style={styles.headerSubtitle}>
              Track your Salah progress
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons
              name="stats-chart"
              size={28}
              color={COLORS.primary}
            />
          </View>
        </View>

        {/* Overall progress */}
        <View style={styles.overviewCard}>
          <Text style={styles.sectionLabel}>
            OVERALL PROGRESS
          </Text>

          <View style={styles.progressHeader}>
            <View>
              <Text style={styles.progressNumber}>
                {completionPercentage}%
              </Text>
              <Text style={styles.mutedText}>
                Fard Salah completed
              </Text>
            </View>

            <View style={styles.progressIcon}>
              <Ionicons
                name="checkmark-done-circle"
                size={34}
                color={COLORS.success}
              />
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${completionPercentage}%` },
              ]}
            />
          </View>

          <View style={styles.progressFooter}>
            <Text style={styles.progressFooterText}>
              Completed: {prayerStats.completed}
            </Text>
            <Text style={styles.progressFooterText}>
              Total: {totalFard}
            </Text>
          </View>
        </View>

        {/* Overview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Salah Overview
          </Text>

          <View style={styles.twoColumn}>
            <View style={styles.smallCard}>
              <View style={styles.blueIcon}>
                <Ionicons
                  name="calendar-outline"
                  size={23}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.cardValue}>
                {totalDays}
              </Text>
              <Text style={styles.cardLabel}>
                Total Days
              </Text>
            </View>

            <View style={styles.smallCard}>
              <View style={styles.purpleIcon}>
                <Ionicons
                  name="moon-outline"
                  size={23}
                  color={COLORS.purple}
                />
              </View>
              <Text style={styles.cardValue}>
                {totalFard}
              </Text>
              <Text style={styles.cardLabel}>
                Total Fard
              </Text>
            </View>
          </View>
        </View>

        {/* Prayer breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Prayer Breakdown
          </Text>

          <View style={styles.statsCard}>
            <StatRow
              title="Completed"
              subtitle="Successfully performed"
              count={prayerStats.completed}
              icon="checkmark-circle"
              color={COLORS.success}
              background={COLORS.successSoft}
            />

            <View style={styles.separator} />

            <StatRow
              title="Missed"
              subtitle="Missed Fard prayers"
              count={prayerStats.missed}
              icon="close-circle"
              color={COLORS.danger}
              background={COLORS.dangerSoft}
            />

            <View style={styles.separator} />

            <StatRow
              title="Pending"
              subtitle="Not recorded as completed or missed"
              count={prayerStats.pending}
              icon="time"
              color={COLORS.warning}
              background={COLORS.warningSoft}
            />
          </View>
        </View>

        {/* Qada summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Qada Salah
          </Text>

          <View style={styles.twoColumn}>
            <View style={styles.qadaCard}>
              <View style={styles.redIcon}>
                <Ionicons
                  name="alert-circle-outline"
                  size={24}
                  color={COLORS.danger}
                />
              </View>
              <Text style={styles.qadaValue}>
                {qadaOutstanding}
              </Text>
              <Text style={styles.cardLabel}>
                Outstanding
              </Text>
            </View>

            <View style={styles.qadaCard}>
              <View style={styles.greenIcon}>
                <Ionicons
                  name="checkmark-done-outline"
                  size={24}
                  color={COLORS.success}
                />
              </View>
              <Text style={styles.qadaValue}>
                {qadaPerformed}
              </Text>
              <Text style={styles.cardLabel}>
                Performed
              </Text>
            </View>
          </View>
        </View>

        {/* Prayer-wise Qada */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Qada by Prayer
          </Text>

          <View style={styles.statsCard}>
            {PRAYERS.map((prayer, index) => (
              <React.Fragment key={prayer}>
                <View style={styles.prayerRow}>
                  <View style={styles.prayerNameContainer}>
                    <View
                      style={[
                        styles.prayerDot,
                        {
                          backgroundColor:
                            PRAYER_COLORS[prayer],
                        },
                      ]}
                    />
                    <Text style={styles.prayerName}>
                      {prayer}
                    </Text>
                  </View>

                  <View style={styles.prayerCountContainer}>
                    <Text style={styles.prayerCount}>
                      {qadaByPrayer[prayer]}
                    </Text>
                    <Text style={styles.prayerCountLabel}>
                      remaining
                    </Text>
                  </View>
                </View>

                {index < PRAYERS.length - 1 && (
                  <View style={styles.separator} />
                )}
              </React.Fragment>
            ))}
          </View>
        </View>

        <Text style={styles.footerText}>
          Keep going, one Salah at a time.
        </Text>
      </ScrollView>
    </View>
  );
}

type StatRowProps = {
  title: string;
  subtitle: string;
  count: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  background: string;
};

function StatRow({
  title,
  subtitle,
  count,
  icon,
  color,
  background,
}: StatRowProps) {
  return (
    <View style={styles.statRow}>
      <View
        style={[
          styles.statIcon,
          { backgroundColor: background },
        ]}
      >
        <Ionicons
          name={icon}
          size={23}
          color={color}
        />
      </View>

      <View style={styles.statTextContainer}>
        <Text style={styles.statTitle}>
          {title}
        </Text>
        <Text style={styles.statSubtitle}>
          {subtitle}
        </Text>
      </View>

      <Text style={[styles.statCount, { color }]}>
        {count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    color: COLORS.textMuted,
    marginTop: 14,
    fontSize: 14,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 36,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 14,
    marginLeft: -6,
  },

  backText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "600",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },

  headerText: {
    flex: 1,
  },

  eyebrow: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 7,
  },

  headerTitle: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: "800",
  },

  headerSubtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 5,
  },

  headerIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: 12,
  },

  overviewCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 22,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  sectionLabel: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 18,
  },

  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  progressNumber: {
    color: COLORS.text,
    fontSize: 38,
    fontWeight: "800",
  },

  mutedText: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 4,
  },

  progressIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: COLORS.successSoft,
    alignItems: "center",
    justifyContent: "center",
  },

  progressTrack: {
    height: 9,
    backgroundColor: COLORS.border,
    borderRadius: 20,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: COLORS.success,
    borderRadius: 20,
  },

  progressFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },

  progressFooterText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },

  section: {
    marginBottom: 28,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: "800",
    marginBottom: 15,
  },

  twoColumn: {
    flexDirection: "row",
    gap: 14,
  },

  smallCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  blueIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  purpleIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  cardValue: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: "800",
  },

  cardLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 5,
  },

  statsCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  statRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },

  statIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  statTextContainer: {
    flex: 1,
  },

  statTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "700",
  },

  statSubtitle: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 4,
  },

  statCount: {
    fontSize: 23,
    fontWeight: "800",
    marginLeft: 8,
  },

  separator: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  qadaCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  redIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  greenIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.successSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  qadaValue: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: "800",
  },

  prayerRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  prayerNameContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  prayerDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: 11,
  },

  prayerName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "700",
  },

  prayerCountContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  prayerCount: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "800",
  },

  prayerCountLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
  },

  footerText: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: "center",
    marginTop: 2,
    marginBottom: 15,
  },
});