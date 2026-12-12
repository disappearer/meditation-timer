import { useEffect, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { color, space, type } from "./theme";

function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** Rises from below with a decelerating ease; appears instantly when animations are off. */
function useRise(visible: boolean, distance: number) {
  const reduce = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!visible) {
      progress.setValue(0);
      return;
    }
    if (reduce) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.exp),
      useNativeDriver: true,
    }).start();
  }, [visible, reduce, progress]);
  return {
    opacity: progress,
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
  };
}

/** Material modal bottom sheet. Back and a tap on the scrim close it. */
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const rise = useRise(visible, 48);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.scrimWrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom + space.md }, rise]}>
          <View style={styles.handle} />
          <Text style={[type.title, styles.sheetTitle]} accessibilityRole="header">
            {title}
          </Text>
          <ScrollView bounces={false}>{children}</ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Material dialog, for decisions that must interrupt (stopping a session early). */
export function Dialog({
  visible,
  onDismiss,
  title,
  body,
  actions,
}: {
  visible: boolean;
  onDismiss: () => void;
  title: string;
  body: string;
  actions: ReactNode;
}) {
  const rise = useRise(visible, 16);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
      <View style={styles.dialogScrim}>
        <Animated.View style={[styles.dialog, rise]} accessibilityViewIsModal>
          <Text style={[type.headline, { color: color.text }]} accessibilityRole="header">
            {title}
          </Text>
          <Text style={[type.bodySmall, styles.dialogBody]}>{body}</Text>
          <View style={styles.dialogActions}>{actions}</View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrimWrap: { flex: 1, justifyContent: "flex-end", backgroundColor: color.scrim },
  sheet: {
    backgroundColor: color.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "88%",
  },
  handle: {
    alignSelf: "center",
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: color.textDim,
    marginTop: space.md,
    marginBottom: space.sm,
  },
  sheetTitle: { color: color.text, paddingHorizontal: space.lg, paddingVertical: space.md },
  dialogScrim: { flex: 1, justifyContent: "center", padding: space.xl, backgroundColor: color.scrim },
  dialog: { backgroundColor: color.surfaceHigh, borderRadius: 28, padding: space.lg },
  dialogBody: { color: color.textDim, marginTop: space.md, lineHeight: 20 },
  dialogActions: { marginTop: space.lg, gap: space.sm },
});
