import { beforeEach, describe, expect, it, vi } from "vitest";
import { note, user } from "./fixtures";
import { flush, render } from "./render";
import { Linking, pressAlert, setWindow } from "./stubs/react-native";

const data = vi.hoisted(() => ({
  getNote: vi.fn(),
  softDeleteNote: vi.fn(),
  decrementNoteCount: vi.fn(),
  getCompletedSessions: vi.fn(),
  getIncompleteSession: vi.fn(),
  createSession: vi.fn(),
  updateSession: vi.fn(),
  updateNoteAfterRating: vi.fn(),
  incrementNotesStats: vi.fn(),
  createNote: vi.fn(),
  updateNote: vi.fn(),
  subscribeToNotes: vi.fn(),
}));
const lists = vi.hoisted(() => ({ notes: [] as unknown[] | null, error: null as string | null }));
const chat = vi.hoisted(() => ({ streamChat: vi.fn(), followUpsAvailable: vi.fn() }));
vi.mock("../src/lib/notes-firestore", () => data);
vi.mock("../src/lib/chat", () => chat);
vi.mock("../src/lib/firestore", () => ({ addStats: vi.fn(), getSpeedReadWpm: vi.fn(async () => 300) }));
vi.mock("../src/lib/api", () => ({ requestJson: vi.fn() }));
vi.mock("../src/lib/auth-context", () => ({ useAuth: () => ({ user }) }));
vi.mock("../src/hooks/useNotes", () => ({ useNotes: () => lists }));
vi.mock("../src/hooks/useExploreTime", () => ({ useExploreTime: () => vi.fn() }));
vi.mock("../src/hooks/useStudyTimer", () => {
  const study = { timer: { start: vi.fn(), pause: vi.fn(), take: () => 0 }, flush: vi.fn(async () => {}) };
  return { useStudyTimer: () => study };
});

const { NotesScreen } = await import("../src/screens/NotesScreen");
const { NotesList } = await import("../src/components/notes/NotesList");
const { NoteDetail } = await import("../src/components/notes/NoteDetail");
const { NewNote } = await import("../src/components/notes/NewNote");
const { PastSessions } = await import("../src/components/notes/PastSessions");
const { FollowUpBox } = await import("../src/components/notes/FollowUpBox");
const { QuizSession } = await import("../src/components/notes/QuizSession");
const { SpeedReader } = await import("../src/components/notes/SpeedReader");
const { useNote } = await import("../src/hooks/useNote");

const session = { id: "s1", completed_at: { toDate: () => new Date("2026-01-05T12:00:00Z") }, self_rating: 4, suggested_rating: null, messages: [{ role: "assistant", content: "What is it?" }, { role: "user", content: "Spacing." }] };

beforeEach(() => {
  vi.clearAllMocks();
  lists.notes = [note(), note({ id: "n2", title: "Tides", tag: "science", last_rating: null, next_review_at: note().created_at })];
  lists.error = null;
  data.getNote.mockResolvedValue(note());
  data.getCompletedSessions.mockResolvedValue([]);
  data.getIncompleteSession.mockResolvedValue(null);
  data.createSession.mockResolvedValue("s9");
  data.createNote.mockResolvedValue("n3");
  chat.followUpsAvailable.mockResolvedValue(true);
});

describe("notes list", () => {
  const actions = { onOpen: vi.fn(), onCapture: vi.fn(), onDiscover: vi.fn() };

  it("searches, filters by tag, sorts and opens", async () => {
    const view = await render(<NotesList notes={lists.notes as never} error={null} notice="Saved." {...actions} />);
    expect(view.text()).toContain("2 notes");
    await view.press("science");
    expect(view.text()).toContain("1 of 2");
    await view.press("strength");
    await view.type("Search notes", "zzz");
    expect(view.text()).toContain("No notes match.");
    await view.type("Search notes", "tid");
    await view.press("Tides");
    expect(actions.onOpen).toHaveBeenCalledWith("n2");
  });

  it("says there is nothing yet, or why it could not load", async () => {
    const empty = await render(<NotesList notes={[]} error={null} notice={null} {...actions} />);
    expect(empty.text()).toContain("No notes yet.");
    const failed = await render(<NotesList notes={[]} error="denied" notice={null} {...actions} />);
    expect(failed.text()).toContain("denied");
  });
});

describe("notes screen", () => {
  it("moves between the list, a note, its editor and capture", async () => {
    const view = await render(<NotesScreen />);
    await view.press("Spacing effect");
    expect(view.text()).toContain("Space your reviews.");
    await view.press("Edit");
    expect(view.text()).toContain("Edit note");
    await view.press("Cancel");
    await view.press("← Notes");
    await view.press("Capture");
    expect(view.text()).toContain("Capture a note");
    await view.press("Cancel");
    expect(view.text()).toContain("2 notes");
  });

  it("starts a quiz from a note", async () => {
    chat.streamChat.mockImplementation(async () => {});
    const view = await render(<NotesScreen initialRoute={{ name: "quiz", id: "n1" }} />);
    expect(view.text()).toContain("QUIZ · MEMORY");
  });

  it("keeps the list beside the note on a tablet", async () => {
    setWindow(1024, 768);
    const view = await render(<NotesScreen initialNotice="Note deleted." />);
    expect(view.text()).toContain("Choose a note on the left");
    expect(view.text()).toContain("Note deleted.");
    await view.press("Spacing effect");
    expect(view.text()).toContain("2 notes");
    expect(view.text()).toContain("Space your reviews.");
  });

  it("shows a note that is missing or unreadable", async () => {
    data.getNote.mockResolvedValueOnce(null);
    const missing = await render(<NotesScreen initialRoute={{ name: "detail", id: "gone" }} />);
    expect(missing.text()).toContain("isn't in your notes");
    data.getNote.mockRejectedValueOnce(new Error("permission denied"));
    const failed = await render(<NotesScreen initialRoute={{ name: "edit", id: "n1" }} />);
    expect(failed.text()).toContain("permission denied");
  });

  it("waits for the notes before listing them", async () => {
    lists.notes = null;
    const view = await render(<NotesScreen />);
    expect(view.text()).toContain("Loading notes");
  });

  it("treats a deleted note as not found", async () => {
    data.getNote.mockResolvedValueOnce(note({ deleted_at: note().created_at }));
    function Probe() {
      const { note: found, loading } = useNote("u1", "n1");
      return <>{loading ? "loading" : found ? found.title : "none"}</>;
    }
    expect((await render(<Probe />)).text()).toBe("none");
  });
});

describe("one note", () => {
  const actions = () => ({ onBack: vi.fn(), onEdit: vi.fn(), onQuiz: vi.fn(), onDeleted: vi.fn() });

  it("opens its source and the speed reader", async () => {
    const view = await render(<NoteDetail uid="u1" note={note()} {...actions()} />);
    await view.press("https://example.com/a");
    expect(Linking.openURL).toHaveBeenCalledWith("https://example.com/a");
    await view.press("Speed read");
    expect(view.text()).toContain("Reading at 300 WPM");
    await view.press("Close");
    expect(view.text()).not.toContain("Reading at");
  });

  it("deletes only after confirming", async () => {
    const props = actions();
    const view = await render(<NoteDetail uid="u1" note={note()} {...props} />);
    await view.press("Delete");
    expect(data.softDeleteNote).not.toHaveBeenCalled();
    pressAlert("Delete");
    await flush();
    expect(data.softDeleteNote).toHaveBeenCalledWith("u1", "n1");
    expect(props.onDeleted).toHaveBeenCalledWith("Note deleted.");
  });

  it("keeps the note when deleting fails, and says so when only the count is stale", async () => {
    data.softDeleteNote.mockRejectedValueOnce(new Error("offline"));
    const props = actions();
    const view = await render(<NoteDetail uid="u1" note={note()} {...props} />);
    await view.press("Delete");
    pressAlert("Delete");
    await flush();
    expect(view.text()).toContain("offline");
    expect(props.onDeleted).not.toHaveBeenCalled();

    data.decrementNoteCount.mockRejectedValueOnce(new Error("quota"));
    await view.press("Delete");
    pressAlert("Delete");
    await flush();
    expect(props.onDeleted).toHaveBeenCalledWith("Note deleted, but its count could not be updated: quota");
  });

  it("opens a past session's transcript", async () => {
    data.getCompletedSessions.mockResolvedValue([session]);
    const view = await render(<PastSessions uid="u1" noteId="n1" />);
    expect(view.text()).not.toContain("Spacing.");
    await view.press("2026");
    expect(view.text()).toContain("Spacing.");
    expect(view.text()).toContain("What is it?");
  });

  it("says why past sessions could not be loaded", async () => {
    data.getCompletedSessions.mockRejectedValue(new Error("denied"));
    const view = await render(<PastSessions uid="u1" noteId="n1" />);
    expect(view.text()).toContain("Could not load past sessions: denied");
  });
});

describe("capture", () => {
  async function fill(view: Awaited<ReturnType<typeof render>>) {
    await view.type("Title", "T");
    await view.type("What did it say?", "W");
    await view.type("Why does it matter?", "Y");
    await view.type("How would you explain it?", "A");
    await view.press("memory");
    await view.press("Save note");
  }

  it("saves the note and counts it", async () => {
    const onSaved = vi.fn();
    const view = await render(<NewNote uid="u1" getToken={user.getIdToken} onSaved={onSaved} onCancel={vi.fn()} />);
    await fill(view);
    expect(onSaved).toHaveBeenCalledWith("n3", "Note saved.");
  });

  it("says so when only the count could not be updated", async () => {
    data.incrementNotesStats.mockRejectedValueOnce(new Error("quota"));
    lists.error = "offline";
    const onSaved = vi.fn();
    const view = await render(<NewNote uid="u1" getToken={user.getIdToken} onSaved={onSaved} onCancel={vi.fn()} />);
    expect(view.text()).toContain("Could not load your existing tags: offline");
    lists.notes = [note()];
    await view.rerender(<NewNote uid="u1" getToken={user.getIdToken} onSaved={onSaved} onCancel={vi.fn()} />);
    await fill(view);
    expect(onSaved).toHaveBeenCalledWith("n3", "Note saved, but its count could not be updated: quota");
  });
});

describe("quiz session", () => {
  it("asks for a rating on a finished, unrated session and saves it", async () => {
    data.getCompletedSessions.mockResolvedValue([{ ...session, self_rating: null, suggested_rating: 4 }]);
    const onFinished = vi.fn();
    const view = await render(<QuizSession uid="u1" note={note()} getToken={user.getIdToken} onBack={vi.fn()} onFinished={onFinished} />);
    await view.press("Rate 5 solid");
    await view.press("Save rating");
    expect(data.updateSession).toHaveBeenCalledWith("u1", "s1", { self_rating: 5 });
    expect(onFinished).toHaveBeenCalled();
  });

  it("shows why a session could not be opened", async () => {
    data.getCompletedSessions.mockRejectedValue(new Error("denied"));
    const view = await render(<QuizSession uid="u1" note={note()} getToken={user.getIdToken} onBack={vi.fn()} onFinished={vi.fn()} />);
    expect(view.text()).toContain("denied");
  });

  it("resumes a conversation and sends an answer, offering a retry when the coach fails", async () => {
    data.getIncompleteSession.mockResolvedValue({ id: "s1", messages: [{ role: "assistant", content: "What is it?" }] });
    chat.streamChat.mockRejectedValue(new Error("busy"));
    const view = await render(<QuizSession uid="u1" note={note()} getToken={user.getIdToken} onBack={vi.fn()} onFinished={vi.fn()} />);
    await view.type("Your answer", "Spacing.");
    await view.press("Send");
    expect(view.text()).toContain("busy");
    await view.press("Retry");
    expect(chat.streamChat).toHaveBeenCalledTimes(2);
  });
});

describe("follow-up box", () => {
  it.each([
    [{ kind: "checking" } as const, "Checking whether"],
    [{ kind: "error", message: "nope" } as const, "nope"],
    [{ kind: "off" } as const, "paused for today"],
  ])("explains %o", async (state, expected) => {
    const view = await render(<FollowUpBox state={state} busy={false} onAsk={vi.fn()} />);
    expect(view.text()).toContain(expected);
  });

  it("sends a question and keeps it when that fails", async () => {
    const onAsk = vi.fn(async () => false);
    const view = await render(<FollowUpBox state={{ kind: "on" }} busy={false} onAsk={onAsk} />);
    await view.type("Follow-up question", "Why?");
    await view.press("Ask");
    expect(onAsk).toHaveBeenCalledWith("Why?");
    expect((view.get("Follow-up question") as HTMLInputElement).value).toBe("Why?");
  });
});

describe("speed reader", () => {
  it("changes speed, plays and restarts", async () => {
    const view = await render(<SpeedReader text="one two three" onClose={vi.fn()} saved={{ loading: false, data: 300, error: null }} />);
    await view.press("Faster");
    await view.press("Slower");
    await view.press("Play");
    expect(view.find("Pause")).toBeDefined();
    await view.press("Restart");
    expect(view.text()).toContain("Reading at 300 WPM");
  });

  it("says when there is nothing to read or the speed did not load", async () => {
    const view = await render(<SpeedReader text="" onClose={vi.fn()} saved={{ loading: false, data: null, error: "denied" }} />);
    expect(view.text()).toContain("Nothing to read.");
    expect(view.text()).toContain("Could not load your saved speed");
  });
});
