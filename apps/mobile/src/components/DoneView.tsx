import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import { gameFor } from "@random-knowledge/shared/games";
import type { DailyProgress, Lesson } from "@random-knowledge/shared/types";
import { useTheme } from "../lib/theme";
import { ErrorBox } from "./ErrorBox";
import { GameView } from "./games/GameView";
import { DeepLinks } from "./DeepLinks";
import { LessonBody } from "./LessonBody";
import { QuizReview } from "./QuizReview";
import { ShareLessonButton } from "./ShareLessonButton";
import { TopicPreference } from "./TopicPreference";

export function DoneView({
  lesson,
  date,
  progress,
  onMore,
  onLess,
  uid,
  earnedXp,
  rewardError,
}: {
  lesson: Lesson;
  date: string;
  progress: DailyProgress;
  onMore: () => Promise<void>;
  onLess: () => Promise<void>;
  uid?: string;
  earnedXp?: number | null;
  rewardError?: string | null;
}) {
  const theme = useTheme();
  const [gamePlayed, setGamePlayed] = useState(!!progress.gamePlayed);
  const game = gameFor(lesson, date);

  return (
    <View>
      <LessonBody lesson={lesson} />
      <View style={styles.summary}>
        <Text style={[styles.score, { color: theme.fgStrong }]}>
          {progress.correct} of {progress.total} today
        </Text>
        {!!earnedXp && <Text style={{ color: theme.accent, fontSize: 14, fontWeight: "800", marginBottom: 8 }}>+{earnedXp} points</Text>}
        {rewardError && <ErrorBox message={rewardError} />}
        <Text style={{ color: theme.fgMuted, fontSize: 13, marginBottom: 16, textAlign: "center" }}>
          Today&apos;s topic: {CATEGORIES[lesson.category]}. Come back tomorrow for the next one.
        </Text>
        <DeepLinks lesson={lesson} />
        <ShareLessonButton lesson={lesson} date={date} />
        <TopicPreference category={lesson.category} onMore={onMore} onLess={onLess} />
      </View>
      {uid && game && <GameView uid={uid} date={date} game={game} played={gamePlayed} onPlayed={() => setGamePlayed(true)} />}
      {progress.answers && <QuizReview lesson={lesson} answers={progress.answers} />}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { alignItems: "center", paddingVertical: 20 },
  score: { fontSize: 22, fontWeight: "800", marginBottom: 6 },
});
