import type { User } from "@firebase/auth";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import { formatDateLabel } from "@random-knowledge/shared/date";
import type { DailyProgress, HistoryEntry, Lesson } from "@random-knowledge/shared/types";
import { ErrorBox } from "../ErrorBox";
import { LessonBody } from "../LessonBody";
import { LoadingView } from "../LoadingView";
import { QuizReview } from "../QuizReview";
import { Card } from "../ui";
import { useAuth } from "../../lib/auth-context";
import { useIsTablet } from "../../lib/layout";
import { getHistory, getLesson, getProgress } from "../../lib/firestore";
import { radius, useTheme } from "../../lib/theme";

type Opened = { entry: HistoryEntry; lesson: Lesson; progress: DailyProgress | null };

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** The history, newest first, and the lesson opened from it. */
function usePastLessons(user: User | null) {
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    getHistory(user.uid)
      .then((entries) => setHistory([...entries].reverse()))
      .catch((err) => {
        console.error("Failed to load past lessons:", err);
        setError(message(err, "Could not load your past lessons."));
      });
  }, [user]);

  async function open(entry: HistoryEntry) {
    if (!user) return;
    setOpening(entry.date);
    setError(null);
    try {
      const [lesson, progress] = await Promise.all([getLesson(user.uid, entry.date), getProgress(user.uid, entry.date)]);
      if (!lesson) throw new Error("That lesson isn't in your history.");
      setOpened({ entry, lesson, progress });
    } catch (err) {
      console.error("Failed to open a past lesson:", err);
      setError(message(err, "Could not open that lesson."));
    } finally {
      setOpening(null);
    }
  }

  return { history, opened, opening, error, open, close: () => setOpened(null) };
}

type Past = ReturnType<typeof usePastLessons>;

/** Past lessons, newest first; tap one to read it again with your quiz answers (Explore without an articles account). */
export function PastLessons() {
  const { user } = useAuth();
  const tablet = useIsTablet();
  const past = usePastLessons(user);
  const lessonView = past.opened && <OpenedLesson opened={past.opened} onBack={tablet ? undefined : past.close} />;
  const list = <HistoryList past={past} />;

  if (tablet) return <SplitLessons list={list} lesson={lessonView} />;

  return <ScrollView contentContainerStyle={styles.scroll}>{past.opened ? lessonView : list}</ScrollView>;
}

function OpenedLesson({ opened, onBack }: { opened: Opened; onBack?: () => void }) {
  const theme = useTheme();
  return (
    <Card>
      {onBack && (
        <Pressable accessibilityRole="button" onPress={onBack} style={{ marginBottom: 12 }}>
          <Text style={{ color: theme.accent, fontWeight: "800" }}>‹ Explore</Text>
        </Pressable>
      )}
      <Text style={{ color: theme.fgMuted, fontSize: 12, marginBottom: 8 }}>{CATEGORIES[opened.entry.category]} · {formatDateLabel(opened.entry.date)}</Text>
      <LessonBody lesson={opened.lesson} />
      {opened.progress?.answers && <QuizReview lesson={opened.lesson} answers={opened.progress.answers} />}
    </Card>
  );
}

function HistoryList({ past: { history, opened, opening, error, open } }: { past: Past }) {
  const theme = useTheme();
  return (
    <Card>
      <Text style={[styles.title, { color: theme.fgStrong }]}>Your past lessons</Text>
      {!history && !error && <LoadingView text="Loading your lessons" />}
      {error && <ErrorBox message={error} />}
      {history?.length === 0 && <Text style={{ color: theme.fgMuted }}>Your lesson history will build up here.</Text>}
      {history?.map((entry) => (
        <HistoryRow key={entry.date} entry={entry} selected={opened?.entry.date === entry.date} opening={opening} onOpen={() => void open(entry)} />
      ))}
    </Card>
  );
}

function HistoryRow({ entry, selected, opening, onOpen }: { entry: HistoryEntry; selected: boolean; opening: string | null; onOpen: () => void }) {
  const theme = useTheme();
  const busy = opening === entry.date;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      disabled={opening !== null}
      onPress={onOpen}
      style={[styles.row, { backgroundColor: selected ? theme.accentSoft : theme.surfaceRaised, opacity: opening !== null && !busy ? 0.6 : 1 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "800" }}>{entry.title}</Text>
        <Text style={{ color: theme.fgMuted, fontSize: 12 }}>{formatDateLabel(entry.date)} · {CATEGORIES[entry.category]}</Text>
      </View>
      {busy && <Text style={{ color: theme.fgMuted, fontSize: 12 }}>Opening…</Text>}
    </Pressable>
  );
}

function SplitLessons({ list, lesson }: { list: ReactNode; lesson: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.split}>
      <ScrollView style={[styles.listPane, { borderColor: theme.border }]} contentContainerStyle={styles.scroll}>{list}</ScrollView>
      <ScrollView style={styles.detailPane} contentContainerStyle={styles.scroll}>
        {lesson ?? (
          <Card>
            <Text style={{ color: theme.fgMuted, textAlign: "center", paddingVertical: 48 }}>Choose a lesson on the left to read it again.</Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flex: 1, flexDirection: "row" },
  listPane: { width: 380, flexGrow: 0, borderRightWidth: 1 },
  detailPane: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: "800", marginBottom: 16 },
  row: { flexDirection: "row", alignItems: "center", borderRadius: radius.sm, padding: 14, marginBottom: 8 },
});
