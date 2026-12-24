import { View } from "react-native";
import type { ArticleStage } from "@random-knowledge/shared/use-article-card";
import { Button } from "../ui";

const BUSY_LABELS: Partial<Record<ArticleStage, string>> = { "marking-read": "Marking it read…", fetching: "Fetching the article…", marking: "Marking read…", deleting: "Deleting…" };

interface Props {
  stage: ArticleStage;
  working: boolean;
  onMakeNote: () => void;
  onMarkRead: () => void;
  onSkip: () => void;
  onDelete: () => void;
}

/** The buttons under a suggested article, each showing its own progress. */
export function ArticleActions({ stage, working, onMakeNote, onMarkRead, onSkip, onDelete }: Props) {
  const label = (idle: string, ...busy: ArticleStage[]) => (busy.includes(stage) ? BUSY_LABELS[stage]! : idle);
  return (
    <View style={{ marginTop: 12, gap: 10 }}>
      <Button title={label("Make a note", "marking-read", "fetching")} onPress={onMakeNote} disabled={working} />
      <Button title={label("Mark as read", "marking")} variant="secondary" onPress={onMarkRead} disabled={working} />
      <Button title="Skip" variant="secondary" onPress={onSkip} disabled={working} />
      <Button title={label("Delete", "deleting")} variant="secondary" onPress={onDelete} disabled={working} />
    </View>
  );
}
