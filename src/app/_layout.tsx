import { Stack } from "expo-router";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";

import { color } from "@/ui/theme";

const KEEP_AWAKE_TAG = "app";

export default function RootLayout() {
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(color.ground);
    // The screen stays on while the app is open (README). Deactivating can fail if the
    // activity is already gone, e.g. when the app is swiped away; that's harmless.
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.ground },
          animation: "fade",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="stats" />
        {/* A running session leaves only through Stop or Finish, never a back swipe. */}
        <Stack.Screen name="session" options={{ gestureEnabled: false }} />
      </Stack>
    </>
  );
}
