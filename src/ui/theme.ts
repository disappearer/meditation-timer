import { StyleSheet } from "react-native";

/**
 * Struck Bronze: dark bronze ground, verdigris patina as the primary, bronze for the starting
 * bell, ash for the ending bell. Dark only: the app is used in a dim room at dawn.
 */
export const color = {
  ground: "#14110C",
  surface: "#1E1913",
  surfaceHigh: "#28211A",
  seam: "#2E261D",
  text: "#D2C9BB",
  /** Secondary text; at least 4.5:1 on ground, sheets and dialogs. */
  textDim: "#9A907F",
  /** Quiet outlines and unfilled tracks; at least 3:1 on ground and sheets. */
  track: "#746A5B",
  /** The running time: dimmer than text, for dark-adapted eyes. */
  timeRunning: "#A1978A",
  /** Controls on the running screen: readable, but dimmer than the time. */
  quiet: "#877D6E",
  quietPatina: "#6F8C7F",
  quietContainer: "#18201B",
  patina: "#5E8C7A",
  onPatina: "#0C1411",
  patinaContainer: "#1F2E28",
  onPatinaContainer: "#A9CDBE",
  bronze: "#A27B4C",
  ash: "#D2C9BB",
  scrim: "rgba(5, 4, 3, 0.72)",
} as const;

/** Material type roles in sp (React Native scales fontSize with the system font size). */
export const type = StyleSheet.create({
  timeRunning: { fontSize: 104, fontWeight: "200", fontVariant: ["tabular-nums"], letterSpacing: -2 },
  timeSetup: { fontSize: 72, fontWeight: "300", fontVariant: ["tabular-nums"], letterSpacing: -1 },
  headline: { fontSize: 24, fontWeight: "400" },
  title: { fontSize: 22, fontWeight: "400" },
  titleSmall: { fontSize: 16, fontWeight: "500" },
  body: { fontSize: 16, fontWeight: "400" },
  bodySmall: { fontSize: 14, fontWeight: "400" },
  label: { fontSize: 14, fontWeight: "500", letterSpacing: 0.1 },
  labelSmall: { fontSize: 12, fontWeight: "500", fontVariant: ["tabular-nums"] },
});

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/** Material minimum touch target. */
export const TOUCH = 48;
