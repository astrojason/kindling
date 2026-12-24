import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { formatDateLabel } from "@random-knowledge/shared/date";
import { CATEGORIES } from "@random-knowledge/shared/categories";
import { getStreakStatus } from "@random-knowledge/shared/streak";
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

export function DailyLessonScreen({ onFlowChange, onOpenReview, onOpenNote, refreshKey }: { onFlowChange: (inFlow: boolean) => void; onOpenReview: () => void; onOpenNote: (id: string) => void; refreshKey: number }) {
  const theme = useTheme();
  const { user, signOut } = useAuth();
  const tablet = useIsTablet();
  const state = useDailyLesson(user);
  const { phase, date, lesson, streak, selectedCategories, actions } = state;
  const [editingCategories, setEditingCategories] = useState(false);
  const [categoriesSaved, setCategoriesSaved] = useState(false);
  const [started, setStarted] = useState(false);
  const canEditCategories = ["prereview", "lesson", "quiz", "done"].includes(phase);
  const showCategoryPicker = phase === "categories" || (canEditCategories && editingCategories);
  const showCategoriesSetting = canEditCategories && !editingCategories;
  const streakCount = getStreakStatus(streak, date).count;
  const showHome = !started && !!user && !!lesson && ["prereview", "lesson", "done"].includes(phase);

  const { retryPlan: refreshPlan } = actions;
  useEffect(() => {
    // Coming back to Today: a changed daily goal may call for more lessons.
    if (refreshKey > 0) refreshPlan();
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    onFlowChange(started);
  }, [started, onFlowChange]);

  const picker = showCategoryPicker && (
    <CategoryPicker
      selectedCategories={selectedCategories}
      onSave={async (categories) => {
        await actions.saveCategories(categories);
        setEditingCategories(false);
        setCategoriesSaved(true);
      }}
      onCancel={phase === "categories" ? undefined : () => setEditingCategories(false)}
    />
  );

  if (showHome) {
    return (
      <ScrollView contentContainerStyle={tablet && !editingCategories ? styles.bleed : styles.scroll}>
        <CategoriesSavedModal visible={categoriesSaved} categories={selectedCategories} onClose={() => setCategoriesSaved(false)} />
        {editingCategories ? (
          <Card>{picker}</Card>
        ) : (
          <TodayHome
            uid={user.uid}
            date={date}
            plan={state.plan}
            streak={streak}
            refreshKey={refreshKey}
            onStart={() => {
              const next = state.plan.find((item) => item.status === "ready" && !item.done);
              if (next) void actions.openLesson(next.key).then(() => setStarted(true));
            }}
            onOpen={(key) => void actions.openLesson(key).then(() => setStarted(true))}
            onRetry={actions.retryPlan}
            onOpenReview={onOpenReview}
            onOpenNote={onOpenNote}
          />
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Card>
        <View style={[styles.header, { borderColor: theme.border }]}>
          <View style={styles.headerRow}>
            <View style={styles.headerActions}>
              {started && phase !== "quiz" && (
                <Text onPress={() => setStarted(false)} style={{ color: theme.accent, fontSize: 14, fontWeight: "800" }}>‹ Today</Text>
              )}
              <HeaderMenu
                showCategoriesSetting={showCategoriesSetting}
                categoryCount={selectedCategories.length}
                onEditCategories={() => {
                  setEditingCategories(true);
                  setCategoriesSaved(false);
                }}
              />
              <View style={styles.dateRow}>
                <Text style={{ color: theme.fgMuted, fontSize: 13 }}>{formatDateLabel(date)}</Text>
                {streakCount > 0 && (
                  <View style={styles.streakBadge} accessibilityLabel={`${streakCount} ${streakCount === 1 ? "day" : "days"} streak`}>
                    <SymbolView name="flame.fill" size={13} tintColor={theme.accent} />
                    <Text style={{ color: theme.accent, fontSize: 12, fontWeight: "600" }}>{streakCount}</Text>
                  </View>
                )}
              </View>
            </View>
            <Text onPress={signOut} style={{ color: theme.fgMuted, fontSize: 12, fontWeight: "500", textDecorationLine: "underline" }}>
              Sign out
            </Text>
          </View>
          {lesson?.category && (
            <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
              <Text style={{ color: theme.accent, fontSize: 12, fontWeight: "800" }}>Today’s lesson: {CATEGORIES[lesson.category]}</Text>
            </View>
          )}
        </View>

        <CategoriesSavedModal visible={categoriesSaved} categories={selectedCategories} onClose={() => setCategoriesSaved(false)} />

        {picker}

        <LessonPhase state={state} uid={user?.uid} />

        {(phase === "lesson" || phase === "done") && (
          <View style={styles.streak}>
            <StreakStatus streak={streak} date={date} />
          </View>
        )}

      </Card>
    </ScrollView>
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
