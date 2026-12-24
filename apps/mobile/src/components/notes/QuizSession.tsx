import { View, Text } from "react-native";
import type { Note } from "@random-knowledge/shared/notes";
import { MAX_TURN_SECONDS, useQuizSession } from "@random-knowledge/shared/use-quiz-session";
import { useStudyTimer } from "../../hooks/useStudyTimer";
import { followUpsAvailable, streamChat } from "../../lib/chat";
import { addStats } from "../../lib/firestore";
import * as notes from "../../lib/notes-firestore";
import { useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { LoadingView } from "../LoadingView";
import { Button, LinkText } from "../ui";
import { Field } from "./Field";
import { FollowUpBox } from "./FollowUpBox";
import { QuizThread } from "./QuizThread";
import { RatingPanel } from "./RatingPanel";

const platform = { notes, addStats, streamChat, followUpsAvailable };

function TurnError({ message, onRetry }: { message: string; onRetry: (() => void) | null }) {
  return (
    <View style={{ marginTop: 8 }}>
      <ErrorBox message={message} />
      {onRetry && <View style={{ marginTop: 10 }}><Button title="Retry" variant="secondary" onPress={onRetry} /></View>}
    </View>
  );
}

function AnswerBox({ value, onChange, streaming, onSend }: { value: string; onChange: (text: string) => void; streaming: boolean; onSend: () => void }) {
  return (
    <View style={{ marginTop: 14 }}>
      <Field label="Your answer" value={value} onChangeText={onChange} editable={!streaming} multiline placeholder="Answer in your own words…" />
      <Button title={streaming ? "Thinking…" : "Send"} onPress={onSend} disabled={streaming || !value.trim()} />
    </View>
  );
}

/** The recall-coach quiz about one note (see useQuizSession; the web's QuizSession has the tests). */
export function QuizSession({ uid, note, getToken, onBack, onFinished }: { uid: string; note: Note; getToken: () => Promise<string>; onBack: () => void; onFinished: (notice: string) => void }) {
  const theme = useTheme();
  const study = useStudyTimer(uid, MAX_TURN_SECONDS);
  const quiz = useQuizSession(platform, { uid, note, getToken, study, onRated: onFinished });
  const rating = quiz.phase === "rating";

  return (
    <View>
      <LinkText title={`← ${note.title}`} onPress={onBack} />
      <Text style={{ color: theme.accent, fontSize: 11, fontWeight: "800", letterSpacing: 0.5, marginTop: 12 }}>QUIZ · {note.tag.toUpperCase()}</Text>
      {quiz.phase === "loading" && !quiz.error && <LoadingView text="Opening your session" />}
      <QuizThread messages={quiz.messages} streaming={quiz.streaming} streamText={quiz.streamText} />
      {quiz.error && <TurnError message={quiz.error} onRetry={quiz.retry} />}
      {quiz.phase === "chat" && <AnswerBox value={quiz.input} onChange={quiz.setInput} streaming={quiz.streaming} onSend={() => void quiz.send(quiz.input)} />}
      {rating && <RatingPanel rating={quiz.rating} saving={quiz.saving} streaming={quiz.streaming} onChoose={quiz.setChosen} onSave={(value) => void quiz.saveRating(value)} />}
      {rating && <FollowUpBox state={quiz.followUps} busy={quiz.streaming || quiz.saving} onAsk={(question) => quiz.send(question, true)} />}
    </View>
  );
}
