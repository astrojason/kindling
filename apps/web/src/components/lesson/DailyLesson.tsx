"use client";

import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/Toast";
import { Card } from "@/components/lesson/Card";
import { CategoryPicker } from "@/components/lesson/CategoryPicker";
import { DesktopLesson } from "@/components/lesson/DesktopLesson";
import { Header } from "@/components/lesson/Header";
import { AppColumn } from "@/components/nav/AppColumn";
import { TabBar } from "@/components/nav/TabBar";
import { TodayHome } from "@/components/today/TodayHome";
import { StreakStatus } from "@/components/lesson/StreakStatus";
import { LessonPhase, type LessonState } from "@/components/lesson/LessonPhase";
import { routeNotice, useLessonRoute } from "@/components/lesson/LessonRouteNotice";
import { useAuth } from "@/lib/auth-context";
import { lessonHref, lessonRoute } from "@/lib/lesson-route";
import { getStreakStatus } from "@/lib/streak";
import { useDailyLesson } from "@/lib/useDailyLesson";
import { useIsDesktop } from "@/lib/useIsDesktop";

/**
 * The Today tab. Without `?lesson=` in the URL it is the Today home; with it, that lesson of today's plan (so each
 * lesson can be linked to, reloaded and reached with Back). A lesson from another day goes to its saved page.
 */
export function DailyLesson() {
  const { user } = useAuth();
  const state = useDailyLesson(user);
  const { phase, date, lesson, streak, actions } = state;
  const router = useRouter();
  const route = lessonRoute(useSearchParams().get("lesson"), { phase, date, plan: state.plan, currentKey: state.lessonKey });
  const desktop = useIsDesktop();
  const [editingCategories, setEditingCategories] = useState(false);
  useLessonRoute(route, actions.openLesson, router);

  const showHome = route.kind === "home" && !!user && !!lesson && HOME_PHASES.includes(phase);
  const showBack = route.kind !== "home" && phase !== "quiz";
  const streakCount = getStreakStatus(streak, date).count;

  const picker = showCategoryPicker(phase, editingCategories) && (
    <SavingCategoryPicker state={state} editing={editingCategories} onDone={() => setEditingCategories(false)} />
  );
  const notice = routeNotice(route, actions.retryPlan);

  if (showHome) {
    return <HomeBranch state={state} uid={user.uid} picker={editingCategories ? picker : null} />;
  }

  const layout = { state, uid: user?.uid, picker, notice, editing: editingCategories, onEditCategories: () => setEditingCategories(true), showBack, streakCount };
  return desktop ? <DesktopBranch {...layout} /> : <PhoneBranch {...layout} />;
}

interface LayoutProps {
  state: LessonState;
  uid?: string;
  picker: ReactNode;
  notice: ReactNode;
  editing: boolean;
  onEditCategories: () => void;
  showBack: boolean;
  streakCount: number;
}

function DesktopBranch({ state, uid, picker, notice, editing, onEditCategories, showBack, streakCount }: LayoutProps) {
  const { phase, selectedCategories } = state;
  return (
    <AppColumn sidebar={false} bleed>
      <DesktopLesson
        state={state} uid={uid} streakCount={streakCount} showBack={showBack}
        content={picker || notice || (LESSON_PHASES.includes(phase) ? null : <LessonPhase state={state} uid={uid} />)}
        title={picker ? (phase === "categories" ? "What would you like to learn?" : "Your topics") : undefined}
        menu={{ show: SETTINGS_PHASES.includes(phase) && !editing, categoryCount: selectedCategories.length, onEdit: onEditCategories }}
      />
    </AppColumn>
  );
}

function PhoneBranch({ state, uid, picker, notice, editing, onEditCategories, showBack, streakCount }: LayoutProps) {
  const router = useRouter();
  const { phase, date, lesson, streak, selectedCategories } = state;
  return (
    <AppColumn sidebar={false} reading>
      <Card>
        <Header
          date={date}
          streakCount={streakCount}
          category={lesson?.category}
          showCategoriesSetting={SETTINGS_PHASES.includes(phase) && !editing}
          categoryCount={selectedCategories.length}
          onEditCategories={onEditCategories}
          onBack={showBack ? () => router.push("/") : undefined}
        />

        {picker}

        {notice ?? <LessonPhase state={state} uid={uid} />}

        {!notice && (phase === "lesson" || phase === "done") && (
          <div className="mt-6">
            <StreakStatus streak={streak} date={date} />
          </div>
        )}
      </Card>
    </AppColumn>
  );
}

/** The category picker wired to save: first-run choice or editing from a lesson. */
function SavingCategoryPicker({ state, editing, onDone }: { state: LessonState; editing: boolean; onDone: () => void }) {
  const toast = useToast();
  const initial = state.phase === "categories";
  return (
    <CategoryPicker
      key={initial ? "initial" : "edit"}
      selectedCategories={state.selectedCategories}
      onSave={async (categories) => {
        await state.actions.saveCategories(categories);
        onDone();
        toast("Categories saved for future lessons.");
      }}
      onCancel={initial || !editing ? undefined : onDone}
    />
  );
}

/** The Today home: the plan, or the category picker while it is being edited. */
function HomeBranch({ state, uid, picker }: { state: LessonState; uid: string; picker: ReactNode }) {
  const router = useRouter();
  return (
    <>
      <AppColumn bleed={!picker}>
        {picker ? <Card>{picker}</Card> : (
          <TodayHome
            uid={uid} date={state.date} plan={state.plan} streak={state.streak}
            onStart={() => {
              const next = state.plan.find((item) => item.status === "ready" && !item.done);
              if (next) router.push(lessonHref(next.key));
            }}
            onOpen={(key) => router.push(lessonHref(key))}
            onRetry={state.actions.retryPlan}
          />
        )}
      </AppColumn>
      <TabBar />
    </>
  );
}

const HOME_PHASES: string[] = ["prereview", "lesson", "done"];
const LESSON_PHASES: string[] = ["prereview", "lesson", "quiz", "done"];

const SETTINGS_PHASES: string[] = ["prereview", "lesson", "quiz", "done"];

function showCategoryPicker(phase: string, editing: boolean): boolean {
  return phase === "categories" || (SETTINGS_PHASES.includes(phase) && editing);
}
