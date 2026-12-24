import type { User } from "@firebase/auth";
import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { todayStr } from "@random-knowledge/shared/date";
import { getStreakStatus } from "@random-knowledge/shared/streak";
import type { StatsData, StreakData } from "@random-knowledge/shared/types";
import { GOAL_CHOICES, levelFor, xpIntoLevel, XP_PER_LEVEL } from "@random-knowledge/shared/xp";
import { DeleteAccountLink } from "../components/DeleteAccountLink";
import { ErrorBox } from "../components/ErrorBox";
import { ResetDataLink } from "../components/ResetDataLink";
import { LoadingView } from "../components/LoadingView";
import { CategorySettings } from "../components/settings/CategorySettings";
import { DiscoverSettings } from "../components/settings/DiscoverSettings";
import { PreReviewSetting } from "../components/settings/PreReviewSetting";
import { SpeedReadSetting } from "../components/settings/SpeedReadSetting";
import { Button, Card } from "../components/ui";
import { useAuth } from "../lib/auth-context";
import { getStats, getStreak, setGoalMinutes } from "../lib/firestore";
import { radius, useTheme } from "../lib/theme";
import { canManageAccess } from "@random-knowledge/shared/auth-guard";
import { version } from "../../package.json";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const LINKS = [
  { title: "Support", path: "/support" },
  { title: "Privacy policy", path: "/privacy" },
  { title: "Terms of service", path: "/terms" },
];

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

type ProfileData = { stats: StatsData; streak: StreakData };

/** Level, streak and daily goal of the signed-in user, read again after a data reset. */
function useProfile(user: User | null, onError: (error: string) => void) {
  const [data, setData] = useState<ProfileData | null>(null);
  const [goal, setGoal] = useState<number | null>(null);
  const [loadKey, setLoadKey] = useState(0);

  useEffect(() => {
    if (!user) return;
    Promise.all([getStats(user.uid), getStreak(user.uid)])
      .then(([stats, streak]) => {
        setData({ stats, streak });
        setGoal(stats.goalMinutes);
      })
      .catch((err) => {
        console.error("Failed to load the profile:", err);
        onError(message(err, "Could not load your profile."));
      });
  }, [user, loadKey, onError]);

  return { data, goal, setGoal, reload: () => setLoadKey((n) => n + 1) };
}

export function ProfileScreen({ onDataReset }: { onDataReset: () => void }) {
  const { user, claims, signOut } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const profile = useProfile(user, setError);

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Card style={styles.stack}>
        {!profile.data && !error && <LoadingView text="Loading your profile" />}
        {profile.data && user && <Progress user={user} data={profile.data} goal={profile.goal} onGoal={profile.setGoal} onError={setError} />}
        {user && <UserSettings user={user} />}
        <Links manageAccess={canManageAccess(claims)} onError={setError} />
        <SignOutButton signOut={signOut} onError={setError} />
        <Account
          uid={user?.uid}
          onReset={() => {
            profile.reload();
            onDataReset();
          }}
        />
        {error && <ErrorBox message={error} />}
        <Version />
      </Card>
    </ScrollView>
  );
}

function Progress({ user, data, goal, onGoal, onError }: { user: User; data: ProfileData; goal: number | null; onGoal: (minutes: number) => void; onError: (error: string | null) => void }) {
  return (
    <>
      <LevelRow name={user.displayName} xp={data.stats.xp} />
      <View style={styles.tiles}>
        <Tile value={getStreakStatus(data.streak, todayStr()).count} label="Day streak" />
        <Tile value={data.streak.longest || 0} label="Personal best" />
      </View>
      <GoalPicker uid={user.uid} goal={goal} onGoal={onGoal} onError={onError} />
    </>
  );
}

function LevelRow({ name, xp }: { name: string | null; xp: number }) {
  const theme = useTheme();
  const fraction = xpIntoLevel(xp) / XP_PER_LEVEL;
  return (
    <View style={styles.levelRow}>
      <View style={[styles.level, { backgroundColor: theme.accent }]}>
        <Text style={{ color: theme.accentFg, fontSize: 24, fontWeight: "800" }}>{levelFor(xp)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: theme.fgStrong, fontSize: 20, fontWeight: "800" }}>{name ?? "Your profile"}</Text>
        <Text style={{ color: theme.fgMuted, fontSize: 14 }}>Level {levelFor(xp)} · {xp} points</Text>
        <View style={[styles.track, { backgroundColor: theme.accentSoft }]}>
          <View style={[styles.fill, { backgroundColor: theme.accent, flex: fraction }]} />
          <View style={{ flex: 1 - fraction }} />
        </View>
      </View>
    </View>
  );
}

function GoalPicker({ uid, goal, onGoal, onError }: { uid: string; goal: number | null; onGoal: (minutes: number) => void; onError: (error: string | null) => void }) {
  const theme = useTheme();
  const [saving, setSaving] = useState<number | null>(null);
  const [saved, setSaved] = useState<number | null>(null);

  async function choose(minutes: number) {
    setSaving(minutes);
    setSaved(null);
    onError(null);
    try {
      await setGoalMinutes(uid, minutes);
      onGoal(minutes);
      setSaved(minutes);
    } catch (err) {
      console.error("Failed to save the daily goal:", err);
      onError(message(err, "Could not save your daily goal."));
    } finally {
      setSaving(null);
    }
  }

  return (
    <View>
      <Text style={{ color: theme.fgStrong, fontSize: 16, fontWeight: "800", marginBottom: 8 }}>Daily goal</Text>
      <View style={styles.goals}>
        {GOAL_CHOICES.map((minutes) => (
          <GoalChoice key={minutes} minutes={minutes} selected={goal === minutes} saving={saving} onPress={() => void choose(minutes)} />
        ))}
      </View>
      {saved !== null && (
        <Text accessibilityRole="alert" style={{ color: theme.success, fontSize: 13, fontWeight: "700", marginTop: 8 }}>
          ✓ Daily goal saved: {saved} minutes.
        </Text>
      )}
    </View>
  );
}

function GoalChoice({ minutes, selected, saving, onPress }: { minutes: number; selected: boolean; saving: number | null; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      disabled={saving !== null}
      onPress={onPress}
      style={[styles.goal, { backgroundColor: selected ? theme.accent : theme.accentSoft, opacity: saving !== null ? 0.6 : 1 }]}
    >
      <Text style={{ color: selected ? theme.accentFg : theme.accent, fontWeight: "800", fontSize: 13 }}>
        {saving === minutes ? "Saving…" : `${minutes} min`}
      </Text>
    </Pressable>
  );
}

function UserSettings({ user }: { user: User }) {
  // Stable, since the Discover keyword suggestions reload when it changes.
  const getToken = useCallback(() => user.getIdToken(), [user]);
  return (
    <>
      <PreReviewSetting uid={user.uid} />
      <SpeedReadSetting uid={user.uid} />
      <CategorySettings uid={user.uid} />
      <DiscoverSettings uid={user.uid} getToken={getToken} />
    </>
  );
}

function Links({ manageAccess, onError }: { manageAccess: boolean; onError: (error: string) => void }) {
  const theme = useTheme();
  if (!API_BASE_URL) return null;
  const links = manageAccess ? [{ title: "Manage access", path: "/admin/access" }, ...LINKS] : LINKS;
  return (
    <View style={{ gap: 8 }}>
      {links.map((link) => (
        <Pressable key={link.path} accessibilityRole="link" onPress={() => void Linking.openURL(`${API_BASE_URL}${link.path}`).catch((err) => onError(message(err, `Could not open ${link.title}.`)))}
          style={[styles.link, { backgroundColor: theme.surfaceRaised }]}>
          <Text style={{ color: theme.fgStrong, fontWeight: "700", fontSize: 14 }}>{link.title}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function SignOutButton({ signOut, onError }: { signOut: () => Promise<void>; onError: (error: string | null) => void }) {
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    onError(null);
    try {
      await signOut();
    } catch (err) {
      console.error("Sign out failed:", err);
      onError(message(err, "Could not sign out."));
      setSigningOut(false);
    }
  }

  return <Button title={signingOut ? "Signing out…" : "Sign out"} variant="secondary" disabled={signingOut} onPress={() => void handleSignOut()} />;
}

function Account({ uid, onReset }: { uid: string | undefined; onReset: () => void }) {
  const theme = useTheme();
  return (
    <View>
      <Text style={{ color: theme.fgMuted, fontSize: 11, fontWeight: "700", letterSpacing: 0.5, marginBottom: 8 }}>ACCOUNT</Text>
      <View style={{ gap: 12, alignItems: "flex-start" }}>
        {uid && <ResetDataLink uid={uid} onReset={onReset} />}
        <DeleteAccountLink />
      </View>
    </View>
  );
}

function Version() {
  const theme = useTheme();
  return <Text style={{ color: theme.fgMuted, fontSize: 11, textAlign: "center" }}>Kindling {version}</Text>;
}

function Tile({ value, label }: { value: number; label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.tile, { backgroundColor: theme.accentSoft }]}>
      <Text style={{ color: theme.accent, fontSize: 24, fontWeight: "800" }}>{value}</Text>
      <Text style={{ color: theme.fgMuted, fontSize: 12, fontWeight: "700" }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  stack: { gap: 22 },
  levelRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  level: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  track: { flexDirection: "row", height: 8, borderRadius: 4, marginTop: 8, overflow: "hidden" },
  fill: { borderRadius: 4 },
  tiles: { flexDirection: "row", gap: 12 },
  tile: { flex: 1, alignItems: "center", borderRadius: radius.sm, padding: 12 },
  goals: { flexDirection: "row", gap: 8 },
  goal: { flex: 1, borderRadius: radius.pill, paddingVertical: 10, alignItems: "center" },
  link: { borderRadius: radius.sm, paddingHorizontal: 16, paddingVertical: 14 },
});
