import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SideNav } from "../components/SideNav";
import { TabBar } from "../components/TabBar";
import type { Tab } from "../components/tabs";
import { CONTENT_MAX_WIDTH, READING_MAX_WIDTH, useIsTablet } from "../lib/layout";
import { DailyLessonScreen } from "./DailyLessonScreen";
import { ExploreScreen } from "./ExploreScreen";
import { NotesScreen } from "./NotesScreen";
import { ProfileScreen } from "./ProfileScreen";
import { ReviewScreen } from "./ReviewScreen";

type OpenedNote = { id: string; nonce: number; notice?: string };

/** Which tab is showing, and the note another tab asked Notes to start on. */
function useTabs() {
  const [tab, setTab] = useState<Tab>("today");
  const [todayShown, setTodayShown] = useState(0);
  // A note opened from Today or Review: the Notes tab starts on that note, and remounts (new nonce) for each one.
  const [openedNote, setOpenedNote] = useState<OpenedNote | null>(null);

  function changeTab(next: Tab) {
    if (next === "today" && tab !== "today") setTodayShown((n) => n + 1);
    setOpenedNote(null);
    setTab(next);
  }

  function openNote(id: string, notice?: string) {
    setOpenedNote({ id, nonce: Date.now(), notice });
    setTab("notes");
  }
  return { tab, todayShown, openedNote, changeTab, openNote };
}

type OtherTabProps = { tabs: ReturnType<typeof useTabs>; onDataReset: () => void };

/** Each tab other than Today, which is shown only while chosen. */
const OTHER_TABS: Record<Exclude<Tab, "today">, (props: OtherTabProps) => ReactNode> = {
  explore: ({ tabs }) => <ExploreScreen onOpenNote={tabs.openNote} />,
  notes: ({ tabs: { openedNote } }) => <NotesScreen key={openedNote?.nonce ?? 0} initialRoute={openedNote ? { name: "detail", id: openedNote.id } : undefined} initialNotice={openedNote?.notice} />,
  review: ({ tabs }) => <ReviewScreen onOpenNote={tabs.openNote} />,
  profile: ({ onDataReset }) => <ProfileScreen onDataReset={onDataReset} />,
};

/** The five tabs' screens. Today stays mounted so a lesson in progress survives tab switches. */
function Pages({ tabs, onLesson }: { tabs: ReturnType<typeof useTabs>; onLesson: (inLesson: boolean) => void }) {
  const { tab, todayShown, changeTab, openNote } = tabs;
  // Bumped after a data reset so Today remounts and loads from the now-empty account instead of keeping stale state.
  const [todayResets, setTodayResets] = useState(0);
  return (
    <>
      <View style={{ flex: 1, display: tab === "today" ? "flex" : "none" }}>
        <DailyLessonScreen key={todayResets} onFlowChange={onLesson} refreshKey={todayShown} onOpenReview={() => changeTab("review")} onOpenNote={openNote} />
      </View>
      {tab !== "today" && OTHER_TABS[tab]({ tabs, onDataReset: () => setTodayResets((n) => n + 1) })}
    </>
  );
}

/** How wide the content may be on a tablet: a lesson being read is narrowest, Today uses the whole width. */
function contentWidth(tab: Tab, reading: boolean): number | undefined {
  if (reading) return READING_MAX_WIDTH;
  return tab === "today" ? undefined : CONTENT_MAX_WIDTH;
}

/** The signed-in app: five tabs under a bottom bar (a side navigation column on a tablet). */
export function MainScreen() {
  const tabs = useTabs();
  const [inLesson, setInLesson] = useState(false);
  const reading = tabs.tab === "today" && inLesson;
  const tablet = useIsTablet();
  const { bottom } = useSafeAreaInsets();
  // With no tab bar (a lesson being read) the content itself keeps clear of the home indicator.
  const paddingBottom = reading ? bottom : 0;
  const pages = <Pages tabs={tabs} onLesson={setInLesson} />;

  if (tablet) {
    return (
      <View style={{ flex: 1, flexDirection: "row", paddingBottom }}>
        {!reading && <SideNav active={tabs.tab} onChange={tabs.changeTab} />}
        <View style={{ flex: 1, alignItems: "center" }}>
          <View style={{ flex: 1, width: "100%", maxWidth: contentWidth(tabs.tab, reading) }}>{pages}</View>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, paddingBottom }}>
      {pages}
      {!reading && <TabBar active={tabs.tab} onChange={tabs.changeTab} />}
    </View>
  );
}
