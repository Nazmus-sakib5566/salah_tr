// One palette for every screen. Change a color here, not in a screen.
export const COLORS = {
  // Brand
  primary: "#17638f",
  primaryDark: "#0f4a6c",
  primarySoft: "#e8f1f6",
  onPrimary: "#ffffff",
  onPrimaryMuted: "#dceaf1",

  // Surfaces
  background: "#f4f7f9",
  card: "#ffffff",
  white: "#ffffff",
  border: "#e2e8f0",
  shadow: "#000000",

  // Text
  text: "#0f172a",
  textSecondary: "#334155",
  textMuted: "#64748b",
  textFaint: "#94a3b8",

  // Status: completed / missed / Qada / pending
  success: "#15803d",
  successSoft: "#ecfdf5",
  successBorder: "#bbf7d0",
  danger: "#dc2626",
  dangerSoft: "#fef2f2",
  dangerBorder: "#fecaca",
  warning: "#a16207",
  warningSoft: "#fef3c7",
  pendingSoft: "#f1f5f9",

  // Extra accent (Statistics)
  purple: "#7c3aed",
  purpleSoft: "#f3e8ff",
} as const;
