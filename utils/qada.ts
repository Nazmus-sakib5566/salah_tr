import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  PRAYERS,
  PrayerName,
  getLocalDateKey,
} from "./prayerCalculation";

export type QadaRecord = {
  id: string;
  date: string;
  prayer: PrayerName;
  performed: boolean;
  source?: "daily" | "initial";
};

export type InitialQadaCount = {
  outstanding: number;
  performed: number;
};

export type InitialQadaCounts = Record<
  PrayerName,
  InitialQadaCount
>;

const QADA_RECORDS_KEY = "qada_records";
const INITIAL_QADA_KEY = "initial_qada_counts";

const DEFAULT_INITIAL_QADA: InitialQadaCounts = {
  Fajr: { outstanding: 0, performed: 0 },
  Dhuhr: { outstanding: 0, performed: 0 },
  Asr: { outstanding: 0, performed: 0 },
  Maghrib: { outstanding: 0, performed: 0 },
  Isha: { outstanding: 0, performed: 0 },
};

function createDefaultInitialQada(): InitialQadaCounts {
  return JSON.parse(JSON.stringify(DEFAULT_INITIAL_QADA));
}

async function getRawQadaRecords(): Promise<QadaRecord[]> {
  try {
    const saved = await AsyncStorage.getItem(QADA_RECORDS_KEY);

    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (record): record is QadaRecord =>
        record !== null &&
        typeof record === "object" &&
        typeof record.id === "string" &&
        typeof record.date === "string" &&
        PRAYERS.includes(record.prayer) &&
        typeof record.performed === "boolean"
    );
  } catch (error) {
    console.error("Qada records load error:", error);
    return [];
  }
}

async function saveQadaRecords(
  records: QadaRecord[]
): Promise<void> {
  await AsyncStorage.setItem(
    QADA_RECORDS_KEY,
    JSON.stringify(records)
  );
}

// ========================================
// STORAGE LOCK
//
// Every read-modify-write of salah_* / Qada data runs through this queue,
// one at a time, so two screens (or a focus load + a button tap) can never
// read the same old data and overwrite each other's changes.
//
// Never call a public locked function from inside a withStorageLock
// callback (it would wait for itself forever); use the *Unlocked helpers.
// ========================================

let storageQueue: Promise<unknown> = Promise.resolve();

function withStorageLock<T>(task: () => Promise<T>): Promise<T> {
  const run = storageQueue.then(task);

  // Keep the queue alive even if this task fails.
  storageQueue = run.catch(() => undefined);

  return run;
}

async function migrateOldInitialQada(): Promise<void> {
  const savedInitial = await AsyncStorage.getItem(
    INITIAL_QADA_KEY
  );

  if (savedInitial !== null) return;

  const records = await getRawQadaRecords();
  const counts = createDefaultInitialQada();

  const dailyRecords = records.filter((record) => {
    if (record.source !== "initial") return true;

    if (record.performed) {
      counts[record.prayer].performed += 1;
    } else {
      counts[record.prayer].outstanding += 1;
    }

    return false;
  });

  await AsyncStorage.setItem(
    INITIAL_QADA_KEY,
    JSON.stringify(counts)
  );

  if (dailyRecords.length !== records.length) {
    await saveQadaRecords(dailyRecords);
  }
}

export function getInitialQadaCounts(): Promise<InitialQadaCounts> {
  // Locked because the first call may run the migration (a write).
  return withStorageLock(readInitialQadaUnlocked);
}

async function readInitialQadaUnlocked(): Promise<InitialQadaCounts> {
  await migrateOldInitialQada();

  try {
    const saved = await AsyncStorage.getItem(INITIAL_QADA_KEY);

    if (!saved) return createDefaultInitialQada();

    const parsed = JSON.parse(saved);
    const result = createDefaultInitialQada();

    for (const prayer of PRAYERS) {
      result[prayer] = {
        outstanding: Math.max(
          0,
          Math.floor(Number(parsed?.[prayer]?.outstanding) || 0)
        ),
        performed: Math.max(
          0,
          Math.floor(Number(parsed?.[prayer]?.performed) || 0)
        ),
      };
    }

    return result;
  } catch (error) {
    console.error("Initial Qada load error:", error);
    return createDefaultInitialQada();
  }
}

async function saveInitialQada(
  counts: InitialQadaCounts
): Promise<void> {
  await AsyncStorage.setItem(
    INITIAL_QADA_KEY,
    JSON.stringify(counts)
  );
}

export function setInitialQada(
  counts: Record<PrayerName, number>
): Promise<void> {
  return withStorageLock(async () => {
    const current = await readInitialQadaUnlocked();
    const updated = createDefaultInitialQada();

    for (const prayer of PRAYERS) {
      updated[prayer] = {
        outstanding: Math.max(
          0,
          Math.floor(Number(counts[prayer]) || 0)
        ),
        performed: current[prayer].performed,
      };
    }

    await saveInitialQada(updated);
  });
}

export function performInitialQada(
  prayer: PrayerName
): Promise<void> {
  return withStorageLock(async () => {
    const counts = await readInitialQadaUnlocked();

    if (counts[prayer].outstanding <= 0) return;

    counts[prayer].outstanding -= 1;
    counts[prayer].performed += 1;

    await saveInitialQada(counts);
  });
}

export async function getQadaRecords(): Promise<QadaRecord[]> {
  return getRawQadaRecords();
}

export function createQada(
  date: string,
  prayer: PrayerName
): Promise<QadaRecord> {
  return withStorageLock(() => createQadaUnlocked(date, prayer));
}

async function createQadaUnlocked(
  date: string,
  prayer: PrayerName
): Promise<QadaRecord> {
  const records = await getRawQadaRecords();

  const existing = records.find(
    (record) =>
      record.source !== "initial" &&
      record.date === date &&
      record.prayer === prayer
  );

  if (existing) return existing;

  const newRecord: QadaRecord = {
    id: `${date}_${prayer}`,
    date,
    prayer,
    performed: false,
    source: "daily",
  };

  await saveQadaRecords([...records, newRecord]);

  return newRecord;
}

export function cancelDailyQada(
  date: string,
  prayer: PrayerName
): Promise<void> {
  return withStorageLock(() => cancelDailyQadaUnlocked(date, prayer));
}

async function cancelDailyQadaUnlocked(
  date: string,
  prayer: PrayerName
): Promise<void> {
  const records = await getRawQadaRecords();

  await saveQadaRecords(
    records.filter(
      (record) =>
        !(
          record.source !== "initial" &&
          record.date === date &&
          record.prayer === prayer &&
          !record.performed
        )
    )
  );
}

export function performQada(id: string): Promise<void> {
  return withStorageLock(async () => {
    const records = await getRawQadaRecords();

    await saveQadaRecords(
      records.map((record) =>
        record.id === id && record.source !== "initial"
          ? { ...record, performed: true }
          : record
      )
    );
  });
}

// ========================================
// DAILY PRAYER STATUS (salah_YYYY-MM-DD)
// ========================================

export type DailyPrayerStatus = "pending" | "completed" | "missed";

export type DailyStatusRecord = Record<PrayerName, DailyPrayerStatus>;

export function normalizeDailyStatus(raw: unknown): DailyStatusRecord {
  const source =
    raw !== null && typeof raw === "object"
      ? (raw as Record<string, unknown>)
      : {};

  const result = {} as DailyStatusRecord;

  for (const prayer of PRAYERS) {
    const value = source[prayer];

    result[prayer] =
      value === "completed" || value === "missed" ? value : "pending";
  }

  return result;
}

/**
 * Set one prayer's status for a date and keep Qada in step, as one locked
 * step: "missed" creates a Daily Qada, "completed" removes an unperformed one.
 * Returns the saved status for that date.
 */
export function updatePrayerStatus(
  date: string,
  prayer: PrayerName,
  newStatus: "completed" | "missed"
): Promise<DailyStatusRecord> {
  return withStorageLock(async () => {
    const storageKey = `salah_${date}`;
    const raw = await AsyncStorage.getItem(storageKey);

    let current: DailyStatusRecord;

    try {
      current = normalizeDailyStatus(raw ? JSON.parse(raw) : null);
    } catch {
      current = normalizeDailyStatus(null);
    }

    if (current[prayer] === newStatus) return current;

    const updated: DailyStatusRecord = {
      ...current,
      [prayer]: newStatus,
    };

    await AsyncStorage.setItem(storageKey, JSON.stringify(updated));

    if (newStatus === "missed") {
      await createQadaUnlocked(date, prayer);
    } else {
      await cancelDailyQadaUnlocked(date, prayer);
    }

    return updated;
  });
}

export async function getOutstandingQada(): Promise<QadaRecord[]> {
  const records = await getRawQadaRecords();

  return records.filter(
    (record) =>
      record.source !== "initial" && !record.performed
  );
}

export async function getPerformedQada(): Promise<QadaRecord[]> {
  const records = await getRawQadaRecords();

  return records.filter(
    (record) =>
      record.source !== "initial" && record.performed
  );
}

export async function getTotalDailyOutstandingQada(): Promise<number> {
  return (await getOutstandingQada()).length;
}

export async function getTotalDailyPerformedQada(): Promise<number> {
  return (await getPerformedQada()).length;
}

export async function getTotalOutstandingQada(): Promise<number> {
  const [daily, initial] = await Promise.all([
    getOutstandingQada(),
    getInitialQadaCounts(),
  ]);

  return daily.length + PRAYERS.reduce(
    (sum, prayer) => sum + initial[prayer].outstanding,
    0
  );
}

export async function getTotalPerformedQada(): Promise<number> {
  const [daily, initial] = await Promise.all([
    getPerformedQada(),
    getInitialQadaCounts(),
  ]);

  return daily.length + PRAYERS.reduce(
    (sum, prayer) => sum + initial[prayer].performed,
    0
  );
}

export async function getTotalDailyQada(): Promise<number> {
  const records = await getRawQadaRecords();

  return records.filter(
    (record) => record.source !== "initial"
  ).length;
}

export async function getQadaCountByPrayer(): Promise<
  Record<PrayerName, number>
> {
  const [daily, initial] = await Promise.all([
    getOutstandingQada(),
    getInitialQadaCounts(),
  ]);

  const result: Record<PrayerName, number> = {
    Fajr: 0,
    Dhuhr: 0,
    Asr: 0,
    Maghrib: 0,
    Isha: 0,
  };

  for (const prayer of PRAYERS) {
    result[prayer] =
      daily.filter((record) => record.prayer === prayer).length +
      initial[prayer].outstanding;
  }

  return result;
}

export async function getDailyQadaCountByPrayer(): Promise<
  Record<PrayerName, number>
> {
  const daily = await getOutstandingQada();

  const result: Record<PrayerName, number> = {
    Fajr: 0,
    Dhuhr: 0,
    Asr: 0,
    Maghrib: 0,
    Isha: 0,
  };

  for (const prayer of PRAYERS) {
    result[prayer] = daily.filter(
      (record) => record.prayer === prayer
    ).length;
  }

  return result;
}

export async function getInitialQadaCountByPrayer(): Promise<
  Record<PrayerName, number>
> {
  const initial = await getInitialQadaCounts();

  const result: Record<PrayerName, number> = {
    Fajr: 0,
    Dhuhr: 0,
    Asr: 0,
    Maghrib: 0,
    Isha: 0,
  };

  for (const prayer of PRAYERS) {
    result[prayer] = initial[prayer].outstanding;
  }

  return result;
}

export async function getPerformedInitialQadaByPrayer(): Promise<
  Record<PrayerName, number>
> {
  const initial = await getInitialQadaCounts();

  const result: Record<PrayerName, number> = {
    Fajr: 0,
    Dhuhr: 0,
    Asr: 0,
    Maghrib: 0,
    Isha: 0,
  };

  for (const prayer of PRAYERS) {
    result[prayer] = initial[prayer].performed;
  }

  return result;
}

export async function getPerformedQadaCountByPrayer(): Promise<
  Record<PrayerName, number>
> {
  const [daily, initial] = await Promise.all([
    getPerformedQada(),
    getInitialQadaCounts(),
  ]);

  const result: Record<PrayerName, number> = {
    Fajr: 0,
    Dhuhr: 0,
    Asr: 0,
    Maghrib: 0,
    Isha: 0,
  };

  for (const prayer of PRAYERS) {
    result[prayer] =
      daily.filter((record) => record.prayer === prayer).length +
      initial[prayer].performed;
  }

  return result;
}

export async function getDailyQadaRecord(
  date: string,
  prayer: PrayerName
): Promise<QadaRecord | null> {
  const records = await getRawQadaRecords();

  return (
    records.find(
      (record) =>
        record.source !== "initial" &&
        record.date === date &&
        record.prayer === prayer
    ) ?? null
  );
}

const SALAH_KEY_PATTERN = /^salah_\d{4}-\d{2}-\d{2}$/;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const FARD_START_DATE_KEY = "fard_start_date";
export const SETUP_COMPLETED_KEY = "setup_completed";

// Remembers the last full conversion ({ today, startDate }), so the
// full pass over all past days runs at most once a day.
const CONVERSION_STATE_KEY = "qada_conversion_state";

/**
 * Every past day (from the Fard Start Date up to yesterday) must end up
 * with a stored status. Any prayer that is not "completed" becomes "missed"
 * and gets a Daily Qada record, including days the app was never opened.
 * Also repairs past missed prayers that have no Qada record, and removes
 * unperformed Daily Qada from before the Fard Start Date.
 * Today's pending prayers are left unchanged.
 *
 * Edits made after the pass (Salah / History screens) go through
 * updatePrayerStatus, which keeps Qada in step itself, so skipping the
 * pass for the rest of the day loses nothing.
 */
export function convertPastPendingToQada(): Promise<void> {
  return withStorageLock(convertPastPendingToQadaUnlocked);
}

async function convertPastPendingToQadaUnlocked(): Promise<void> {
  try {
    const today = getLocalDateKey();
    const [rawStartDate, rawState, keys] = await Promise.all([
      AsyncStorage.getItem(FARD_START_DATE_KEY),
      AsyncStorage.getItem(CONVERSION_STATE_KEY),
      AsyncStorage.getAllKeys(),
    ]);

    const startDate =
      rawStartDate && DATE_KEY_PATTERN.test(rawStartDate)
        ? rawStartDate
        : null;

    try {
      const state = rawState ? JSON.parse(rawState) : null;

      if (state?.today === today && state?.startDate === startDate) {
        return;
      }
    } catch {
      // Unreadable state: just run the full pass.
    }

    const pastDates = new Set<string>();

    for (const key of keys) {
      if (!SALAH_KEY_PATTERN.test(key)) continue;

      const date = key.slice("salah_".length);

      if (date < today && (!startDate || date >= startDate)) {
        pastDates.add(date);
      }
    }

    // Days with no stored record (app not opened that day).
    if (startDate) {
      const cursor = new Date(`${startDate}T00:00:00`);

      while (getLocalDateKey(cursor) < today) {
        pastDates.add(getLocalDateKey(cursor));
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const salahKeys = [...pastDates]
      .sort()
      .map((date) => `salah_${date}`);

    const [entries, allRecords] = await Promise.all([
      salahKeys.length > 0
        ? AsyncStorage.multiGet(salahKeys)
        : Promise.resolve([] as readonly [string, string | null][]),
      getRawQadaRecords(),
    ]);

    // Fard Start Date moved later: outstanding Daily Qada from before it
    // no longer counts. Performed Qada is kept (it was really prayed).
    const records = startDate
      ? allRecords.filter(
          (record) =>
            record.source === "initial" ||
            record.performed ||
            record.date >= startDate
        )
      : allRecords;

    const existingQada = new Set(
      records
        .filter((record) => record.source !== "initial")
        .map((record) => `${record.date}_${record.prayer}`)
    );

    const statusUpdates: [string, string][] = [];
    const newRecords: QadaRecord[] = [];

    for (const [key, raw] of entries) {
      const date = key.slice("salah_".length);

      let status: Record<string, unknown> = {};
      let changed = raw === null;

      if (raw !== null) {
        try {
          const parsed: unknown = JSON.parse(raw);

          if (
            parsed === null ||
            typeof parsed !== "object" ||
            Array.isArray(parsed)
          ) {
            continue;
          }

          status = parsed as Record<string, unknown>;
        } catch {
          // Leave unreadable records untouched.
          continue;
        }
      }

      for (const prayer of PRAYERS) {
        if (status[prayer] !== "completed" && status[prayer] !== "missed") {
          status[prayer] = "missed";
          changed = true;
        }

        const id = `${date}_${prayer}`;

        if (status[prayer] === "missed" && !existingQada.has(id)) {
          existingQada.add(id);
          newRecords.push({
            id,
            date,
            prayer,
            performed: false,
            source: "daily",
          });
        }
      }

      if (changed) {
        statusUpdates.push([key, JSON.stringify(status)]);
      }
    }

    if (statusUpdates.length > 0) {
      await AsyncStorage.multiSet(statusUpdates);
    }

    if (newRecords.length > 0 || records.length !== allRecords.length) {
      await saveQadaRecords([...records, ...newRecords]);
    }

    // Only after everything above succeeded.
    await AsyncStorage.setItem(
      CONVERSION_STATE_KEY,
      JSON.stringify({ today, startDate })
    );
  } catch (error) {
    console.error("Pending to Qada conversion error:", error);
  }
}

/**
 * Save the Fard Start Date (first setup or a change from Profile) and
 * bring past days and Qada in line with it, in one locked step.
 */
export function setFardStartDate(date: string): Promise<void> {
  return withStorageLock(async () => {
    await AsyncStorage.multiSet([
      [FARD_START_DATE_KEY, date],
      [SETUP_COMPLETED_KEY, "true"],
    ]);

    await convertPastPendingToQadaUnlocked();
  });
}

export function clearQadaRecords(): Promise<void> {
  return withStorageLock(() =>
    AsyncStorage.multiRemove([
      QADA_RECORDS_KEY,
      INITIAL_QADA_KEY,
      CONVERSION_STATE_KEY,
    ])
  );
}

/** Remove all salah_* history and all Qada data in one locked step. */
export function resetSalahAndQadaData(): Promise<void> {
  return withStorageLock(async () => {
    const keys = await AsyncStorage.getAllKeys();

    await AsyncStorage.multiRemove([
      ...keys.filter((key) => key.startsWith("salah_")),
      QADA_RECORDS_KEY,
      INITIAL_QADA_KEY,
      CONVERSION_STATE_KEY,
    ]);
  });
}