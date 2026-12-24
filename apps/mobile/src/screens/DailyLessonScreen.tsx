import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { formatDateLabel } from "@random-knowledge/shared/date";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import { getStreakStatus } from "@random-knowledge/shared/streak";
import { planSummary } from "@random-knowledge/shared/plan-summary";
import { useAuth } from "../lib/auth-context";
import { useIsTablet } from "../lib/layout";
import { radius, useTheme } from "../lib/theme";
import { useDailyLesson } from "../hooks/useDailyLesson";
import { LessonPhase } from "../components/LessonPhase";
import { CategoriesSavedModal } from "../components/CategoriesSavedModal";
import { CategoryPicker } from "../components/CategoryPicker";
import { HeaderMenu } from "../components/HeaderMenu";
import { StreakStatus } from "../components/StreakStatus";
import { TodayHome } from "../components/TodayHome";
import { Card } from "../components/ui";

interface Props {
  onFlowChange: (inFlow: boolean) => void;
  onOpenReview: () => void;
  onOpenNote: (id: string) => void;
  refreshKey: number;
}

type State = ReturnType<typeof useDailyLesson>;

/** The category picker when it is open: for a new account, or when editing from the menu. */
function useCategoryEditing({ phase, selectedCategories, actions }: State) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const canEdit = ["prereview", "lesson", "quiz", "done"].includes(phase);

  const picker = (phase === "categories" || (canEdit && editing)) && (
    <CategoryPicker
      selectedCategories={selectedCategories}
      onSave={async (categories) => {
        await actions.saveCategories(categories);
        setEditing(false);
        setSaved(true);
      }}
      onCancel={phase === "categories" ? undefined : () => setEditing(false)}
    />
  );

  return {
    editing,
    picker,
    showSetting: canEdit && !editing,
    modal: <CategoriesSavedModal visible={saved} categories={selectedCategories} onClose={() => setSaved(false)} />,
    edit: () => {
      setEditing(true);
      setSaved(false);
    },
  };
}

/** Whether a lesson has been opened from the home screen, and opening one. */
function useStarted({ plan, actions }: State, { refreshKey, onFlowChange }: Props) {
  const [started, setStarted] = useState(false);
  const { retryPlan: refreshPlan } = actions;

  useEffect(() => {
    // Coming back to Today: a changed daily goal may call for more lessons.
    if (refreshKey > 0) refreshPlan();
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    onFlowChange(started);
  }, [started, onFlowChange]);

  const open = (key: string) => void actions.openLesson(key).then(() => setStarted(true));
  return {
    started,
    open,
    start: () => {
      const { next } = planSummary(plan);
      if (next) open(next.key);
    },
    leave: () => setStarted(false),
  };
}

export function DailyLessonScreen(props: Props) {
  const { user, signOut } = useAuth();
  const state = useDailyLesson(user);
  const categories = useCategoryEditing(state);
  const flow = useStarted(state, props);
  const onHome = !flow.started && !!state.lesson && ["prereview", "lesson", "done"].includes(state.phase);

  if (onHome && user) return <Home uid={user.uid} state={state} categories={categories} flow={flow} screen={props} />;

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Card>
        <LessonHeader state={state} categories={categories} onBack={flow.started ? flow.leave : undefined} onSignOut={signOut} />
        {categories.modal}
        {categories.picker}
        <LessonPhase state={state} uid={user?.uid} />
        <Streak state={state} />
      </Card>
    </ScrollView>
  );
}

type Categories = ReturnType<typeof useCategoryEditing>;

function Home({ uid, state, categories, flow, screen }: { uid: string; state: State; categories: Categories; flow: ReturnType<typeof useStarted>; screen: Props }) {
  const tablet = useIsTablet();
  return (
    <ScrollView contentContainerStyle={tablet && !categories.editing ? styles.bleed : styles.scroll}>
      {categories.modal}
      {categories.editing ? (
        <Card>{categories.picker}</Card>
      ) : (
        <TodayHome
          uid={uid}
          date={state.date}
          plan={state.plan}
          streak={state.streak}
          refreshKey={screen.refreshKey}
          onStart={flow.start}
          onOpen={flow.open}
          onRetry={state.actions.retryPlan}
          onOpenReview={screen.onOpenReview}
          onOpenNote={screen.onOpenNote}
        />
      )}
    </ScrollView>
  );
}

/** The way back to Today, the menu, the date and streak, sign out, and the lesson's category. */
function LessonHeader({ state: { phase, date, lesson, streak, selectedCategories }, categories, onBack, onSignOut }: { state: State; categories: Categories; onBack?: () => void; onSignOut: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.header, { borderColor: theme.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.headerActions}>
          {onBack && phase !== "quiz" && (
            <Text onPress={onBack} style={{ color: theme.accent, fontSize: 14, fontWeight: "800" }}>‹ Today</Text>
          )}
          <HeaderMenu showCategoriesSetting={categories.showSetting} categoryCount={selectedCategories.length} onEditCategories={categories.edit} />
          <DateAndStreak date={date} count={getStreakStatus(streak, date).count} />
        </View>
        <Text onPress={onSignOut} style={{ color: theme.fgMuted, fontSize: 12, fontWeight: "500", textDecorationLine: "underline" }}>
          Sign out
        </Text>
      </View>
      {lesson?.category && (
        <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
          <Text style={{ color: theme.accent, fontSize: 12, fontWeight: "800" }}>Today’s lesson: {CATEGORIES[lesson.category]}</Text>
        </View>
      )}
    </View>
  );
}

function DateAndStreak({ date, count }: { date: string; count: number }) {
  const theme = useTheme();
  return (
    <View style={styles.dateRow}>
      <Text style={{ color: theme.fgMuted, fontSize: 13 }}>{formatDateLabel(date)}</Text>
      {count > 0 && (
        <View style={styles.streakBadge} accessibilityLabel={`${count} ${count === 1 ? "day" : "days"} streak`}>
          <SymbolView name="flame.fill" size={13} tintColor={theme.accent} />
          <Text style={{ color: theme.accent, fontSize: 12, fontWeight: "600" }}>{count}</Text>
        </View>
      )}
    </View>
  );
}

function Streak({ state: { phase, streak, date } }: { state: State }) {
  if (phase !== "lesson" && phase !== "done") return null;
  return (
    <View style={styles.streak}>
      <StreakStatus streak={streak} date={date} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
  bleed: { paddingBottom: 24 },
  header: { borderBottomWidth: 1, paddingBottom: 14, marginBottom: 20 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  streakBadge: { flexDirection: "row", alignItems: "center", gap: 2 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 14 },
  badge: { alignSelf: "flex-start", borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4, marginTop: 14 },
  streak: { marginTop: 20 },
});
