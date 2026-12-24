import { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { DiscoverFeed } from "../components/discover/DiscoverFeed";
import { ErrorBox } from "../components/ErrorBox";
import { LoadingView } from "../components/LoadingView";
import { EditNote } from "../components/notes/EditNote";
import { NewNote } from "../components/notes/NewNote";
import { NoteDetail } from "../components/notes/NoteDetail";
import { NotesList } from "../components/notes/NotesList";
import { QuizSession } from "../components/notes/QuizSession";
import { Card } from "../components/ui";
import { useNote } from "../hooks/useNote";
import { useNotes } from "../hooks/useNotes";
import { useAuth } from "../lib/auth-context";
import { useIsTablet } from "../lib/layout";
import { radius, useTheme } from "../lib/theme";

export type NotesRoute = { name: "list" } | { name: "new" } | { name: "detail"; id: string } | { name: "edit"; id: string } | { name: "quiz"; id: string } | { name: "discover" };

interface RouteProps {
  uid: string;
  route: NotesRoute;
  notice: string | null;
  getToken: () => Promise<string>;
  go: (next: NotesRoute, message?: string | null) => void;
}

/** Whatever the route shows besides the list. */
function NotesPage({ uid, route, notice, getToken, go }: RouteProps) {
  const toList = () => go({ name: "list" });
  const toNote = (id: string) => (message: string) => go({ name: "detail", id }, message);
  switch (route.name) {
    case "list":
      return null;
    case "new":
      return <NewNote uid={uid} getToken={getToken} onSaved={(id, message) => toNote(id)(message)} onCancel={toList} />;
    case "discover":
      return <DiscoverFeed uid={uid} getToken={getToken} onBack={toList} onSaved={(id, message) => toNote(id)(message)} />;
    case "detail":
      return <DetailRoute uid={uid} id={route.id} notice={notice} onBack={toList} onEdit={() => go({ name: "edit", id: route.id })} onQuiz={() => go({ name: "quiz", id: route.id })} onDeleted={(message) => go({ name: "list" }, message)} />;
    case "quiz":
      return <QuizRoute uid={uid} id={route.id} getToken={getToken} onBack={() => go({ name: "detail", id: route.id })} onFinished={toNote(route.id)} />;
    case "edit":
      return <EditRoute uid={uid} id={route.id} onSaved={toNote(route.id)} onCancel={() => go({ name: "detail", id: route.id })} />;
  }
}

/** On a tablet: the list stays on the left, with the chosen page beside it. */
function SplitNotes({ list, page }: { list: ReactNode; page: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.split}>
      <ScrollView style={[styles.listPane, { borderColor: theme.border }]} contentContainerStyle={styles.scroll}>
        <Card>{list}</Card>
      </ScrollView>
      <ScrollView style={styles.detailPane} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Card>{page}</Card>
      </ScrollView>
    </View>
  );
}

function NothingChosen({ notice }: { notice: string | null }) {
  const theme = useTheme();
  return (
    <>
      {notice && <Notice text={notice} />}
      <Text style={{ color: theme.fgMuted, textAlign: "center", paddingVertical: 48 }}>Choose a note on the left, or capture a new one.</Text>
    </>
  );
}

function Notice({ text }: { text: string }) {
  const theme = useTheme();
  return <Text accessibilityRole="alert" style={[styles.notice, { backgroundColor: theme.accentSoft, color: theme.accent }]}>{text}</Text>;
}

/** The Notes tab: the library, and from it a note, its editor and the capture form. */
export function NotesScreen({ initialRoute = { name: "list" }, initialNotice = null }: { initialRoute?: NotesRoute; initialNotice?: string | null }) {
  const { user } = useAuth();
  const tablet = useIsTablet();
  const [route, setRoute] = useState<NotesRoute>(initialRoute);
  const [notice, setNotice] = useState<string | null>(initialNotice);
  if (!user) return null;

  function go(next: NotesRoute, message: string | null = null) {
    setNotice(message);
    setRoute(next);
  }

  const onList = route.name === "list";
  const page = <NotesPage uid={user.uid} route={route} notice={notice} getToken={() => user.getIdToken()} go={go} />;
  const list = <ListRoute uid={user.uid} notice={tablet ? null : notice} onOpen={(id) => go({ name: "detail", id })} onCapture={() => go({ name: "new" })} onDiscover={() => go({ name: "discover" })} />;

  if (tablet) return <SplitNotes list={list} page={onList ? <NothingChosen notice={notice} /> : page} />;

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Card>{onList ? list : page}</Card>
    </ScrollView>
  );
}

function ListRoute({ uid, notice, onOpen, onCapture, onDiscover }: { uid: string; notice: string | null; onOpen: (id: string) => void; onCapture: () => void; onDiscover: () => void }) {
  const { notes, error } = useNotes(uid);
  if (notes === null && !error) return <LoadingView text="Loading notes" />;
  return <NotesList notes={notes ?? []} error={error} notice={notice} onOpen={onOpen} onCapture={onCapture} onDiscover={onDiscover} />;
}

function useLoadedNote(uid: string, id: string) {
  const theme = useTheme();
  const { note, error, loading } = useNote(uid, id);
  const status = loading ? <LoadingView text="Loading note" /> : error ? <ErrorBox message={error} /> : !note ? <Text style={{ color: theme.fgMuted, textAlign: "center", paddingVertical: 24 }}>That note isn&apos;t in your notes.</Text> : null;
  return { note, status };
}

function DetailRoute({ uid, id, notice, onBack, onEdit, onQuiz, onDeleted }: { uid: string; id: string; notice: string | null; onBack: () => void; onEdit: () => void; onQuiz: () => void; onDeleted: (message: string) => void }) {
  const { note, status } = useLoadedNote(uid, id);
  if (!note) return status;
  return (
    <>
      {notice && <Notice text={notice} />}
      <NoteDetail uid={uid} note={note} onBack={onBack} onEdit={onEdit} onQuiz={onQuiz} onDeleted={onDeleted} />
    </>
  );
}

function QuizRoute({ uid, id, getToken, onBack, onFinished }: { uid: string; id: string; getToken: () => Promise<string>; onBack: () => void; onFinished: (message: string) => void }) {
  const { note, status } = useLoadedNote(uid, id);
  if (!note) return status;
  return <QuizSession uid={uid} note={note} getToken={getToken} onBack={onBack} onFinished={onFinished} />;
}

function EditRoute({ uid, id, onSaved, onCancel }: { uid: string; id: string; onSaved: (message: string) => void; onCancel: () => void }) {
  const { note, status } = useLoadedNote(uid, id);
  if (!note) return status;
  return <EditNote uid={uid} note={note} onSaved={onSaved} onCancel={onCancel} />;
}

const styles = StyleSheet.create({
  split: { flex: 1, flexDirection: "row" },
  listPane: { width: 380, flexGrow: 0, borderRightWidth: 1 },
  detailPane: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32 },
  notice: { borderRadius: radius.sm, padding: 10, fontSize: 13, fontWeight: "700", marginBottom: 12 },
});
