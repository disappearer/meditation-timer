import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { color, space, TOUCH, type } from "./theme";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "filled" | "tonal" | "outlined" | "quietTonal" | "quietOutlined";
  size?: "medium" | "large";
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

const buttonColors = {
  filled: { bg: color.patina, fg: color.onPatina, border: "transparent", ripple: "#ffffff33" },
  tonal: { bg: color.patinaContainer, fg: color.onPatinaContainer, border: "transparent", ripple: "#ffffff1f" },
  outlined: { bg: "transparent", fg: color.text, border: color.textDim, ripple: "#ffffff1f" },
  quietTonal: { bg: color.quietContainer, fg: color.quietPatina, border: "transparent", ripple: "#ffffff14" },
  quietOutlined: { bg: "transparent", fg: color.quiet, border: color.track, ripple: "#ffffff14" },
};

export function Button({ label, onPress, variant = "filled", size = "medium", icon, disabled, style }: ButtonProps) {
  const c = buttonColors[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: c.ripple, borderless: false }}
      style={[
        styles.button,
        size === "large" && styles.buttonLarge,
        { backgroundColor: c.bg, borderColor: c.border, opacity: disabled ? 0.38 : 1 },
        style,
      ]}
    >
      {icon && <MaterialCommunityIcons name={icon} size={20} color={c.fg} />}
      <Text style={[type.label, size === "large" && styles.labelLarge, { color: c.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  tint = color.text,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tint?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: "#ffffff1f", borderless: true, radius: TOUCH / 2 }}
      style={styles.iconButton}
      hitSlop={4}
    >
      <MaterialCommunityIcons name={icon} size={24} color={tint} />
    </Pressable>
  );
}

/** A setup row: label on the left, current value right-aligned in tabular figures. */
export function ListRow({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityHint="Opens a sheet to change it"
      onPress={onPress}
      android_ripple={{ color: "#ffffff14" }}
      style={styles.row}
    >
      <Text style={[type.bodySmall, styles.rowLabel]}>{label}</Text>
      <Text style={[type.body, styles.rowValue]} numberOfLines={2}>
        {value}
      </Text>
    </Pressable>
  );
}

/** A single-choice row with a radio mark and an optional trailing action. */
export function RadioRow({
  label,
  selected,
  onPress,
  trailing,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.radioWrap}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={onPress}
        android_ripple={{ color: "#ffffff14" }}
        style={styles.radio}
      >
        <MaterialCommunityIcons
          name={selected ? "radiobox-marked" : "radiobox-blank"}
          size={24}
          color={selected ? color.patina : color.textDim}
        />
        <Text style={[type.body, { color: color.text }]}>{label}</Text>
      </Pressable>
      {trailing}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      android_ripple={{ color: "#ffffff1f" }}
      hitSlop={4}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {selected && <MaterialCommunityIcons name="check" size={18} color={color.onPatinaContainer} />}
      <Text style={[type.label, { color: selected ? color.onPatinaContainer : color.text }]}>{label}</Text>
    </Pressable>
  );
}

/** Minus / value / plus, for whole-number settings. */
export function Stepper({
  value,
  onChange,
  min,
  max,
  format,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  format: (value: number) => string;
  label: string;
}) {
  return (
    <View style={styles.stepper} accessibilityLabel={label}>
      <IconButton icon="minus" label={`Less ${label}`} onPress={() => onChange(Math.max(min, value - 1))} />
      <Text style={[type.headline, styles.stepperValue]}>{format(value)}</Text>
      <IconButton icon="plus" label={`More ${label}`} onPress={() => onChange(Math.min(max, value + 1))} />
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={[type.label, styles.section]}>{children}</Text>;
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH,
    paddingHorizontal: space.lg,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    overflow: "hidden",
  },
  buttonLarge: { minHeight: 64, borderRadius: 32 },
  labelLarge: { fontSize: 18 },
  iconButton: { width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" },
  row: {
    minHeight: 64,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.seam,
  },
  rowLabel: { color: color.textDim },
  rowValue: { color: color.text, fontVariant: ["tabular-nums"], flexShrink: 1, textAlign: "right" },
  radioWrap: { flexDirection: "row", alignItems: "center", paddingRight: space.sm },
  radio: {
    flex: 1,
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: color.textDim,
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    overflow: "hidden",
  },
  chipSelected: { backgroundColor: color.patinaContainer, borderColor: color.patinaContainer },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.md },
  stepperValue: { color: color.text, minWidth: 120, textAlign: "center", fontVariant: ["tabular-nums"] },
  section: { color: color.textDim, paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.sm },
});
