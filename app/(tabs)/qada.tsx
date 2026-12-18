import {
  useCallback,
  useState,
} from "react";

import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  useFocusEffect,
} from "expo-router";

import {
  getOutstandingQada,
  getPerformedQada,
  performQada,
  getQadaCountByPrayer,
  getInitialQadaCountByPrayer,
  getPerformedInitialQadaByPrayer,
  performInitialQada,
  setInitialQada,
  QadaRecord,
} from "../../utils/qada";

import {
  PRAYERS,
  PrayerName,
} from "../../utils/prayerCalculation";
import { COLORS } from "@/constants/theme";

export default function QadaScreen() {
  const [outstanding, setOutstanding] =
    useState<QadaRecord[]>([]);

  const [performed, setPerformed] =
    useState<QadaRecord[]>([]);

  const [qadaByPrayer, setQadaByPrayer] =
    useState<
      Record<PrayerName, number>
    >({
      Fajr: 0,
      Dhuhr: 0,
      Asr: 0,
      Maghrib: 0,
      Isha: 0,
    });

  const [
    initialQadaByPrayer,
    setInitialQadaByPrayer,
  ] =
    useState<
      Record<PrayerName, number>
    >({
      Fajr: 0,
      Dhuhr: 0,
      Asr: 0,
      Maghrib: 0,
      Isha: 0,
    });

  const [
    initialPerformedByPrayer,
    setInitialPerformedByPrayer,
  ] =
    useState<
      Record<PrayerName, number>
    >({
      Fajr: 0,
      Dhuhr: 0,
      Asr: 0,
      Maghrib: 0,
      Isha: 0,
    });

  const [fajrInput, setFajrInput] =
    useState("");

  const [dhuhrInput, setDhuhrInput] =
    useState("");

  const [asrInput, setAsrInput] =
    useState("");

  const [maghribInput, setMaghribInput] =
    useState("");

  const [ishaInput, setIshaInput] =
    useState("");

  useFocusEffect(
    useCallback(() => {
      loadQada();
    }, [])
  );

  const loadQada = async () => {
    try {
      const outstandingData =
        await getOutstandingQada();

      const performedData =
        await getPerformedQada();

      const prayerCounts =
        await getQadaCountByPrayer();

      const initialCounts =
        await getInitialQadaCountByPrayer();

      const initialPerformed =
        await getPerformedInitialQadaByPrayer();

      setOutstanding(
        outstandingData
      );

      setPerformed(
        performedData
      );

      setQadaByPrayer(
        prayerCounts
      );

      setInitialQadaByPrayer(
        initialCounts
      );

      setInitialPerformedByPrayer(
        initialPerformed
      );

      setFajrInput(
        String(initialCounts.Fajr)
      );

      setDhuhrInput(
        String(initialCounts.Dhuhr)
      );

      setAsrInput(
        String(initialCounts.Asr)
      );

      setMaghribInput(
        String(initialCounts.Maghrib)
      );

      setIshaInput(
        String(initialCounts.Isha)
      );
    } catch (error) {
      console.log(
        "Qada load error:",
        error
      );
    }
  };

  const handleSavePreviousQada =
    async () => {
      try {
        const counts: Record<
          PrayerName,
          number
        > = {
          Fajr:
            Number(fajrInput) || 0,

          Dhuhr:
            Number(dhuhrInput) || 0,

          Asr:
            Number(asrInput) || 0,

          Maghrib:
            Number(maghribInput) || 0,

          Isha:
            Number(ishaInput) || 0,
        };

        await setInitialQada(
          counts
        );

        await loadQada();

        Alert.alert(
          "Success",
          "Previous Qada successfully saved."
        );
      } catch (error) {
        console.log(
          "Save previous Qada error:",
          error
        );

        Alert.alert(
          "Error",
          "Previous Qada save করা যায়নি।"
        );
      }
    };

  const handlePerformDailyQada = (
    record: QadaRecord
  ) => {
    Alert.alert(
      "Perform Qada",
      `${record.prayer} Qada আদায় করেছেন?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Yes",
          onPress: async () => {
            try {
              await performQada(
                record.id
              );

              await loadQada();
            } catch (error) {
              console.log(
                "Perform Qada error:",
                error
              );
            }
          },
        },
      ]
    );
  };

  const handlePerformPreviousQada = (
    prayer: PrayerName
  ) => {
    Alert.alert(
      "Perform Qada",
      `${prayer} Previous Qada আদায় করেছেন?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Yes",
          onPress: async () => {
            try {
              await performInitialQada(
                prayer
              );

              await loadQada();
            } catch (error) {
              console.log(
                "Perform Previous Qada error:",
                error
              );
            }
          },
        },
      ]
    );
  };

  const totalOutstanding =
    qadaByPrayer.Fajr +
    qadaByPrayer.Dhuhr +
    qadaByPrayer.Asr +
    qadaByPrayer.Maghrib +
    qadaByPrayer.Isha;

  const totalPerformed =
    performed.length +
    initialPerformedByPrayer.Fajr +
    initialPerformedByPrayer.Dhuhr +
    initialPerformedByPrayer.Asr +
    initialPerformedByPrayer.Maghrib +
    initialPerformedByPrayer.Isha;

  return (
    <ScrollView
      contentContainerStyle={
        styles.container
      }
      showsVerticalScrollIndicator={
        false
      }
    >
      <Text style={styles.title}>
        Qada Salah
      </Text>

      <Text style={styles.subtitle}>
        আপনার বাকি এবং আদায় করা Qada নামাজের
        হিসাব
      </Text>

      {/* SUMMARY */}

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {totalOutstanding}
          </Text>

          <Text style={styles.summaryLabel}>
            Outstanding
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {totalPerformed}
          </Text>

          <Text style={styles.summaryLabel}>
            Performed
          </Text>
        </View>
      </View>

      {/* PREVIOUS QADA */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Previous Qada
        </Text>

        <Text style={styles.sectionDescription}>
          আগের বছরের বাকি Qada এখানে
          আপনার হিসাব অনুযায়ী দিন।
        </Text>

        {PRAYERS.map(prayer => {
          const inputValue =
            prayer === "Fajr"
              ? fajrInput
              : prayer === "Dhuhr"
              ? dhuhrInput
              : prayer === "Asr"
              ? asrInput
              : prayer === "Maghrib"
              ? maghribInput
              : ishaInput;

          const setInput =
            prayer === "Fajr"
              ? setFajrInput
              : prayer === "Dhuhr"
              ? setDhuhrInput
              : prayer === "Asr"
              ? setAsrInput
              : prayer === "Maghrib"
              ? setMaghribInput
              : setIshaInput;

          return (
            <View
              key={prayer}
              style={styles.inputRow}
            >
              <View>
                <Text
                  style={
                    styles.prayerName
                  }
                >
                  {prayer}
                </Text>

                <Text
                  style={
                    styles.performedSmall
                  }
                >
                  Performed:{" "}
                  {
                    initialPerformedByPrayer[
                      prayer
                    ]
                  }
                </Text>
              </View>

              <TextInput
                style={styles.input}
                value={inputValue}
                onChangeText={setInput}
                keyboardType="number-pad"
                placeholder="0"
              />
            </View>
          );
        })}

        <Pressable
          style={styles.saveButton}
          onPress={
            handleSavePreviousQada
          }
        >
          <Text
            style={styles.saveButtonText}
          >
            Save Previous Qada
          </Text>
        </Pressable>
      </View>

      {/* QADA BY SALAH */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Qada by Salah
        </Text>

        {PRAYERS.map(prayer => (
          <View
            key={prayer}
            style={styles.prayerRow}
          >
            <Text style={styles.prayerName}>
              {prayer}
            </Text>

            <Text style={styles.prayerCount}>
              {qadaByPrayer[prayer]}
            </Text>
          </View>
        ))}
      </View>

      {/* PREVIOUS QADA OUTSTANDING */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Previous Qada Outstanding
        </Text>

        {PRAYERS.map(prayer => {
          const count =
            initialQadaByPrayer[
              prayer
            ];

          if (count <= 0) {
            return null;
          }

          return (
            <View
              key={prayer}
              style={styles.qadaItem}
            >
              <View>
                <Text
                  style={
                    styles.qadaPrayer
                  }
                >
                  {prayer}
                </Text>

                <Text
                  style={styles.qadaDate}
                >
                  Previous Qada: {count}
                </Text>
              </View>

              <Pressable
                style={
                  styles.performButton
                }
                onPress={() =>
                  handlePerformPreviousQada(
                    prayer
                  )
                }
              >
                <Text
                  style={
                    styles.performButtonText
                  }
                >
                  + Qada
                </Text>
              </Pressable>
            </View>
          );
        })}

        {PRAYERS.every(
          prayer =>
            initialQadaByPrayer[
              prayer
            ] === 0
        ) && (
          <View
            style={styles.emptyBox}
          >
            <Text
              style={styles.emptyText}
            >
              No Previous Qada
            </Text>
          </View>
        )}
      </View>

      {/* DAILY OUTSTANDING */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Daily Outstanding Qada
        </Text>

        {outstanding.length === 0 ? (
          <View
            style={styles.emptyBox}
          >
            <Text
              style={styles.emptyText}
            >
              No Daily Outstanding Qada
            </Text>
          </View>
        ) : (
          outstanding.map(record => (
            <View
              key={record.id}
              style={styles.qadaItem}
            >
              <View>
                <Text
                  style={
                    styles.qadaPrayer
                  }
                >
                  {record.prayer}
                </Text>

                <Text
                  style={styles.qadaDate}
                >
                  {record.date}
                </Text>
              </View>

              <Pressable
                style={
                  styles.performButton
                }
                onPress={() =>
                  handlePerformDailyQada(
                    record
                  )
                }
              >
                <Text
                  style={
                    styles.performButtonText
                  }
                >
                  + Qada
                </Text>
              </Pressable>
            </View>
          ))
        )}
      </View>

      {/* PERFORMED */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Performed Qada
        </Text>

        <View
          style={styles.performedSummary}
        >
          {PRAYERS.map(prayer => (
            <View
              key={prayer}
              style={styles.performedRow}
            >
              <Text>
                {prayer}
              </Text>

              <Text
                style={
                  styles.doneText
                }
              >
                {initialPerformedByPrayer[
                  prayer
                ]} Previous
              </Text>
            </View>
          ))}
        </View>

        {performed.length === 0 ? (
          <View
            style={styles.emptyBox}
          >
            <Text
              style={styles.emptyText}
            >
              No Daily Qada Performed Yet
            </Text>
          </View>
        ) : (
          performed.map(record => (
            <View
              key={record.id}
              style={styles.qadaItem}
            >
              <View>
                <Text
                  style={
                    styles.qadaPrayer
                  }
                >
                  {record.prayer}
                </Text>

                <Text
                  style={styles.qadaDate}
                >
                  {record.date}
                </Text>
              </View>

              <Text
                style={styles.doneText}
              >
                Qada Done ✓
              </Text>
            </View>
          ))
        )}
      </View>

      {/* NOTE */}

      <View style={styles.noteBox}>
        <Text style={styles.noteTitle}>
          Note
        </Text>

        <Text style={styles.noteText}>
          • Salah tab-এ কোনো নামাজ NO
          করলে সেই দিনের Qada তৈরি হবে।
        </Text>

        <Text style={styles.noteText}>
          • একই date + prayer-এর জন্য
          duplicate Qada তৈরি হবে না।
        </Text>

        <Text style={styles.noteText}>
          • Previous Qada count হিসেবে
          save হবে, তাই 1000 Qada হলেও
          1000টি record তৈরি হবে না।
        </Text>

        <Text style={styles.noteText}>
          • Previous Qada আবার Save করলে
          Outstanding সংখ্যা update হবে,
          কিন্তু আগের Performed সংখ্যা
          হারাবে না।
        </Text>

        <Text style={styles.noteText}>
          • + Qada চাপলে Outstanding
          কমবে এবং Performed বাড়বে।
        </Text>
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

  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 5,
  },

  subtitle: {
    color: COLORS.textMuted,
    marginBottom: 20,
  },

  summaryRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },

  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
  },

  summaryNumber: {
    fontSize: 30,
    fontWeight: "bold",
  },

  summaryLabel: {
    marginTop: 5,
    color: COLORS.textMuted,
    fontSize: 14,
  },

  section: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
  },

  sectionDescription: {
    color: COLORS.textMuted,
    lineHeight: 21,
    marginBottom: 15,
  },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  prayerName: {
    fontSize: 16,
    fontWeight: "600",
  },

  performedSmall: {
    fontSize: 12,
    color: COLORS.success,
    marginTop: 3,
  },

  input: {
    width: 100,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    textAlign: "center",
    fontSize: 16,
    backgroundColor: COLORS.white,
  },

  saveButton: {
    backgroundColor: COLORS.primary,
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
  },

  saveButtonText: {
    color: COLORS.white,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "bold",
  },

  prayerRow: {
    flexDirection: "row",
    justifyContent:
      "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  prayerCount: {
    fontSize: 17,
    fontWeight: "bold",
  },

  qadaItem: {
    flexDirection: "row",
    justifyContent:
      "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  qadaPrayer: {
    fontSize: 16,
    fontWeight: "bold",
  },

  qadaDate: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 3,
  },

  performButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 8,
  },

  performButtonText: {
    color: COLORS.white,
    fontWeight: "bold",
  },

  performedSummary: {
    marginBottom: 10,
  },

  performedRow: {
    flexDirection: "row",
    justifyContent:
      "space-between",
    paddingVertical: 7,
  },

  doneText: {
    color: COLORS.success,
    fontWeight: "bold",
  },

  emptyBox: {
    padding: 15,
    alignItems: "center",
  },

  emptyText: {
    color: COLORS.textMuted,
    fontSize: 15,
  },

  noteBox: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },

  noteTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },

  noteText: {
    color: COLORS.textMuted,
    lineHeight: 22,
    marginBottom: 5,
  },
});