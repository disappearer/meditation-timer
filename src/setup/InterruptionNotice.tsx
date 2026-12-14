import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import { AppState, Linking, Pressable, StyleSheet, Text } from "react-native";

import { interruptionNotice } from "@/core/interruptions";
import { color, space, TOUCH, type } from "@/ui/theme";

/** Do Not Disturb settings, then broader screens for phones that lack the first. */
const SETTINGS_SCREENS = [
  "android.settings.ZEN_MODE_SETTINGS",
  "android.settings.ZEN_MODE_PRIORITY_SETTINGS",
  "android.settings.SOUND_SETTINGS",
];

async function openSettings() {
  for (const screen of SETTINGS_SCREENS) {
    try {
      await Linking.sendIntent(screen);
      return;
    } catch {
      // This phone doesn't have that screen: try the next one.
    }
  }
}

function useInterruptionNotice() {
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      try {
        const { android } = await Notifications.getPermissionsAsync();
        if (mounted) setNotice(interruptionNotice(android?.interruptionFilter));
      } catch {
        // Only a reminder: without an answer, keep what is shown.
      }
    };
    check();
    // "change" covers coming back from settings, "focus" closing the notification shade.
    const subscriptions = [
      AppState.addEventListener("change", (state) => {
        if (state === "active") check();
      }),
      AppState.addEventListener("focus", check),
    ];
    return () => {
      mounted = false;
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, []);

  return notice;
}

/** One dim line when the phone could disturb the session, or would silence its bells. */
export function InterruptionNotice() {
  const notice = useInterruptionNotice();
  if (!notice) return null;
  return (
    <Pressable
      onPress={openSettings}
      accessibilityRole="button"
      accessibilityHint="Opens the phone's Do Not Disturb settings"
      android_ripple={{ color: "#ffffff14" }}
      style={styles.notice}
    >
      <MaterialCommunityIcons name="bell-ring-outline" size={18} color={color.textDim} />
      <Text style={[type.bodySmall, styles.text]}>{notice}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  notice: {
    minHeight: TOUCH,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    marginBottom: space.xs,
  },
  text: { color: color.textDim, flexShrink: 1 },
});
