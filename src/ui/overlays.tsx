import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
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

/** Rises a little from below with a decelerating ease; appears instantly when animations are off. */
function useRise(visible: boolean, distance: number) {
  const reduce = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(0));
  useLayoutEffect(() => {
    // On close it stays in place, and fades out together with the scrim.
    if (!visible) return;
    progress.setValue(reduce ? 1 : 0);
    if (reduce) return;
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

/** Dragging past this share of the sheet's height, or flicking this fast (dp/ms), closes it. */
const DISMISS_SHARE = 0.3;
const DISMISS_SPEED = 0.8;

/** Material modal bottom sheet. Back, a tap on the scrim and dragging it down close it. */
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
  const reduce = useReduceMotion();
  const { height: windowHeight } = useWindowDimensions();
  // Stays mounted until the exit animation is over.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  /** 0 until the sheet has been measured. */
  const [height, setHeight] = useState(0);
  const [offset] = useState(() => new Animated.Value(windowHeight));
  const [scrim] = useState(() => new Animated.Value(0));

  const measured = height > 0;
  const animateOpen = useEffectEvent(() => {
    offset.setValue(reduce ? 0 : height);
    Animated.parallel([
      Animated.timing(offset, {
        toValue: 0,
        duration: reduce ? 0 : 320,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }),
      Animated.timing(scrim, { toValue: 1, duration: reduce ? 0 : 200, useNativeDriver: true }),
    ]).start();
  });
  const animateClose = useEffectEvent(() => {
    Animated.parallel([
      Animated.timing(offset, {
        toValue: height,
        duration: reduce ? 0 : 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scrim, { toValue: 0, duration: reduce ? 0 : 200, useNativeDriver: true }),
    ]).start(({ finished }) => {
      // Not finished means it was opened again meanwhile.
      if (!finished) return;
      setMounted(false);
      setHeight(0);
      offset.setValue(windowHeight);
    });
  });
  useEffect(() => {
    if (!mounted || !measured) return;
    if (visible) animateOpen();
    else animateClose();
  }, [visible, mounted, measured]);

  const drag = useMemo(
    () =>
      PanResponder.create({
        // Nothing else in the header takes touches, so claim them from the start.
        onStartShouldSetPanResponder: () => true,
        onPanResponderMove: (_, g) => offset.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > height * DISMISS_SHARE || g.vy > DISMISS_SPEED) onClose();
          else settle(offset);
        },
        onPanResponderTerminate: () => settle(offset),
      }),
    [height, offset, onClose],
  );

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.sheetWrap} pointerEvents={visible ? "auto" : "none"}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.sheetScrim, { opacity: scrim }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
        </Animated.View>
        <Animated.View
          style={[styles.sheet, { paddingBottom: insets.bottom + space.md, transform: [{ translateY: offset }] }]}
          onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        >
          <View {...drag.panHandlers}>
            <View style={styles.handle} />
            <Text style={[type.title, styles.sheetTitle]} accessibilityRole="header">
              {title}
            </Text>
          </View>
          <ScrollView bounces={false}>{children}</ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Slides a sheet that wasn't dragged far enough back into place. */
function settle(offset: Animated.Value) {
  Animated.timing(offset, {
    toValue: 0,
    duration: 200,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: true,
  }).start();
}

/** Material dialog, for decisions that must interrupt and for naming something. */
export function Dialog({
  visible,
  onDismiss,
  onShow,
  title,
  body,
  children,
  actions,
}: {
  visible: boolean;
  onDismiss: () => void;
  /** Called once it is on screen; only then can a text field open the keyboard. */
  onShow?: () => void;
  title: string;
  body?: string;
  children?: ReactNode;
  actions: ReactNode;
}) {
  const rise = useRise(visible, 16);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss} onShow={onShow} statusBarTranslucent>
      {/* Padding keeps a dialog with a text field above the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={styles.dialogScrim}>
        <Animated.View style={[styles.dialog, rise]} accessibilityViewIsModal>
          <Text style={[type.headline, { color: color.text }]} accessibilityRole="header">
            {title}
          </Text>
          {body && <Text style={[type.bodySmall, styles.dialogBody]}>{body}</Text>}
          {children}
          <View style={styles.dialogActions}>{actions}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetWrap: { flex: 1, justifyContent: "flex-end" },
  sheetScrim: { backgroundColor: color.scrim },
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
