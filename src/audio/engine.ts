import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from "expo-audio";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";

import { ambientLevel, takeDueBell } from "@/core/playback";
import { buildSchedule, type BellEvent, type SoundId, type TimerSettings } from "@/core/schedule";
import {
  createSession,
  sessionClock,
  sessionReducer,
  type SessionAction,
  type SessionClock,
  type SessionState,
} from "@/core/session";

import { ambientSource, BELL_SOUNDS, bellSource, localUri } from "./sounds";

/** Volume of each sound, 0 to 1, relative to the device volume. */
export type Gains = { start: number; interval: number; ambient: number; end: number };

export type SessionSetup = {
  timer: TimerSettings;
  /** null plays the inaudible loop that keeps the clock running. */
  ambient: SoundId | null;
  gains: Gains;
};

export type EngineSnapshot = { state: SessionState; clock: SessionClock };

/**
 * Status updates from the loop player are the session clock: they keep coming while the
 * phone is locked, unlike JS timers. See docs/background-audio.md.
 */
const UPDATE_INTERVAL_MS = 250;
/** The backup notification fires this long after the ending bell is due. */
const BACKUP_GRACE_MS = 3_000;
/** Ambient fade-out after Finish or a stop in overtime (the screen is on, so a timer is fine). */
const FINISH_FADE_MS = 3_000;

/**
 * Runs one meditation session: the loop player, the bells, the session state machine and
 * the ending-bell backup notification. Create one per session, call start(), and dispose()
 * when the session screen closes.
 */
export class SessionEngine {
  private state: SessionState | null = null;
  private readonly schedule: BellEvent[];
  private played = 0;
  private loop: AudioPlayer | null = null;
  private loopUri = "";
  private bells: Partial<Record<BellEvent["kind"], AudioPlayer>> = {};
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private backupId: string | null = null;
  /** Bumped on every backup change, so a slow schedule call can't outlive a cancel. */
  private backupGen = 0;
  private listeners = new Set<(snapshot: EngineSnapshot) => void>();
  private last: EngineSnapshot | null = null;

  constructor(private readonly setup: SessionSetup) {
    this.schedule = buildSchedule(setup.timer);
  }

  subscribe(listener: (snapshot: EngineSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The snapshot last sent to listeners; stable between updates (for useSyncExternalStore). */
  current(): EngineSnapshot | null {
    return this.last;
  }

  snapshot(now = Date.now()): EngineSnapshot | null {
    return this.state ? { state: this.state, clock: sessionClock(this.state, now) } : null;
  }

  async start(): Promise<void> {
    await setAudioModeAsync({
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
      playsInSilentMode: true,
    });

    const { timer, gains } = this.setup;
    const bellIds = { start: timer.startBell, interval: timer.intervalBell, end: timer.endBell };
    for (const kind of ["start", "interval", "end"] as const) {
      const id = bellIds[kind];
      if (!id) continue;
      const player = createAudioPlayer({ uri: await localUri(bellSource(id)) });
      player.volume = gains[kind];
      this.bells[kind] = player;
    }

    this.loopUri = await localUri(ambientSource(this.setup.ambient));
    const loop = createAudioPlayer({ uri: this.loopUri }, { updateInterval: UPDATE_INTERVAL_MS });
    loop.loop = true;
    loop.volume = this.setup.ambient === null ? 1 : gains.ambient;
    loop.addListener("playbackStatusUpdate", (status) => this.onLoopStatus(status));
    // Lock-screen controls run the media foreground service that keeps us alive while locked.
    loop.setActiveForLockScreen(true, { title: "Meditation", artist: "Meditation Timer" });
    this.loop = loop;

    this.state = createSession(timer, Date.now());
    loop.play();
    this.emit();
    await this.scheduleBackup();
  }

  pause(): void {
    this.dispatch({ type: "pause", now: Date.now() });
    this.loop?.pause();
    void this.cancelBackup();
  }

  /** Resumes after a pause, or goes back to the session from the stop dialog. */
  resume(): void {
    this.dispatch({ type: "resume", now: Date.now() });
    if (this.isRunning()) {
      this.loop?.play();
      void this.scheduleBackup();
    }
  }

  stop(): void {
    this.dispatch({ type: "stop", now: Date.now() });
    switch (this.state?.phase) {
      case "cancelled":
        this.endAudio();
        break;
      case "confirmStop":
        // Silence while the user decides; resume() picks up again.
        this.loop?.pause();
        void this.cancelBackup();
        break;
      case "summary":
        this.fadeOutAndEnd();
        break;
    }
  }

  keep(): void {
    this.dispatch({ type: "keep" });
    this.endAudio();
  }

  discard(): void {
    this.dispatch({ type: "discard" });
    this.endAudio();
  }

  /** Finish from overtime: fade out the ambient sound and open the summary. */
  finish(): void {
    this.dispatch({ type: "finish", now: Date.now() });
    if (this.state?.phase === "summary") this.fadeOutAndEnd();
  }

  confirm(countOvertime: boolean): void {
    this.dispatch({ type: "confirm", countOvertime });
  }

  dispose(): void {
    this.endAudio();
    for (const player of Object.values(this.bells)) if (player) freePlayer(player);
    this.bells = {};
    this.listeners.clear();
  }

  private onLoopStatus(status: AudioStatus): void {
    if (!this.loop || !this.state) return;
    if (status.error) {
      // Seen on a Pixel with a pure-silence loop: restart from the local file.
      console.warn(`Loop player error, restarting: ${status.error}`);
      this.loop.replace({ uri: this.loopUri });
      this.loop.play();
      return;
    }
    this.dispatch({ type: "tick", now: Date.now() });
  }

  private dispatch(action: SessionAction): void {
    if (!this.state) return;
    this.state = sessionReducer(this.state, action);
    if (this.isRunning()) this.playDue();
    this.emit();
  }

  /** Rings any bell that is due and applies the cap fade-out to the ambient sound. */
  private playDue(): void {
    if (!this.state) return;
    const { elapsedMs } = sessionClock(this.state, Date.now());

    const { bell, played } = takeDueBell(this.schedule, this.played, elapsedMs);
    this.played = played;
    if (bell) {
      const player = this.bells[bell.kind];
      if (player) {
        void player.seekTo(0);
        player.play();
      }
      if (bell.kind === "end") void this.cancelBackup();
    }

    if (this.loop && this.setup.ambient !== null) {
      this.loop.volume = this.setup.gains.ambient * ambientLevel(this.setup.timer, elapsedMs);
    }
  }

  private isRunning(): boolean {
    const s = this.state;
    if (!s || s.pausedAt !== null) return false;
    return s.phase === "warmup" || s.phase === "running" || s.phase === "overtime";
  }

  private fadeOutAndEnd(): void {
    const loop = this.loop;
    if (!loop || this.fadeTimer) return;
    const from = loop.volume;
    const startedAt = Date.now();
    this.fadeTimer = setInterval(() => {
      const t = (Date.now() - startedAt) / FINISH_FADE_MS;
      if (t >= 1) this.endAudio();
      else loop.volume = from * (1 - t);
    }, 50);
  }

  /** Stops and frees the loop player. Bell players stay until dispose(), so a ringing bell finishes. */
  private endAudio(): void {
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    this.fadeTimer = null;
    void this.cancelBackup();
    if (this.loop) {
      this.loop.pause();
      this.loop.setActiveForLockScreen(false);
      freePlayer(this.loop);
      this.loop = null;
    }
  }

  private emit(): void {
    const snapshot = this.snapshot();
    this.last = snapshot;
    if (snapshot) for (const listener of this.listeners) listener(snapshot);
  }

  /** Schedules the ending-bell backup for when the meditation will end, from now. */
  private async scheduleBackup(): Promise<void> {
    await this.cancelBackup();
    const gen = this.backupGen;
    if (!this.state || !this.setup.timer.endBell) return;
    const clock = sessionClock(this.state, Date.now());
    if (clock.phase !== "warmup" && clock.phase !== "running") return;

    const { warmupSec, durationSec } = this.setup.timer;
    const endsInMs = (warmupSec + durationSec) * 1000 - clock.elapsedMs;
    const channelId = await backupChannel(this.setup.timer.endBell);
    if (!channelId) return;

    const id = await Notifications.scheduleNotificationAsync({
      content: { title: "Meditation finished", body: "Your meditation time is up.", sound: `${this.setup.timer.endBell}.mp3` },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: Date.now() + endsInMs + BACKUP_GRACE_MS,
        channelId,
      },
    });
    if (gen === this.backupGen) this.backupId = id;
    else await Notifications.cancelScheduledNotificationAsync(id); // cancelled meanwhile
  }

  private async cancelBackup(): Promise<void> {
    this.backupGen++;
    const id = this.backupId;
    this.backupId = null;
    if (id) await Notifications.cancelScheduledNotificationAsync(id);
  }
}

/**
 * remove() only unregisters a player. Without release() the native player and its Android
 * media session stay open until garbage collection.
 */
function freePlayer(player: AudioPlayer): void {
  player.remove();
  player.release();
}

let notificationsSetUp: Promise<boolean> | null = null;

/**
 * A development app can lack a newly added bell file, and its channel then keeps the default sound
 * even after a release is installed over it. So the release has channels of its own.
 */
const CHANNEL_PREFIX = __DEV__ ? "session-end-" : "ending-bell-";

/**
 * The channel that rings the given bell, or null without notification permission. Android fixes
 * a channel's sound when it is created, so there is one per bell, made when first needed.
 */
async function backupChannel(bell: SoundId): Promise<string | null> {
  const id = `${CHANNEL_PREFIX}${bell}`;
  await Notifications.setNotificationChannelAsync(id, {
    name: `Session end: ${BELL_SOUNDS[bell]?.label ?? bell}`,
    importance: AndroidImportance.HIGH,
    sound: `${bell}.mp3`,
  });
  // Only now: Android 13+ shows the permission question once the app has a channel.
  return (await notificationsReady()) ? id : null;
}

/** Asks for notification permission, once per app run. */
function notificationsReady(): Promise<boolean> {
  notificationsSetUp ??= (async () => {
    // If the backup fires while the app is open, the audio clock has stalled: still ring.
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldSetBadge: false,
      }),
    });
    // From before the backup had the bell's own sound.
    await Notifications.deleteNotificationChannelAsync("session-end");
    if (!__DEV__) {
      // Left by a development app this release was installed over.
      await Promise.all(
        Object.keys(BELL_SOUNDS).map((bell) => Notifications.deleteNotificationChannelAsync(`session-end-${bell}`)),
      );
    }
    const { granted } = await Notifications.requestPermissionsAsync();
    return granted;
  })();
  return notificationsSetUp;
}
