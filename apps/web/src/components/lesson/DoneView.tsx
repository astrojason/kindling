import { DeepLinks } from "@/components/lesson/DeepLinks";
import { ExplainBack } from "@/components/lesson/ExplainBack";
import { LessonBody } from "@/components/lesson/LessonBody";
import { LessonGame } from "@/components/lesson/LessonGame";
import { QuizReview } from "@/components/lesson/QuizReview";
import { ResultsSummary } from "@/components/lesson/ResultsSummary";
import { TopicPreference } from "@/components/lesson/TopicPreference";
import { ShareLessonButton } from "@/components/share/ShareButton";
import type { DailyProgress, Lesson } from "@/lib/types";

/** A finished lesson on a phone: the lesson again, the score, what to do next, the bonus game and the answers. */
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
  return (
    <div>
      <LessonBody lesson={lesson} />
      <div className="py-6 text-center">
        <ResultsSummary lesson={lesson} progress={progress} earnedXp={earnedXp} rewardError={rewardError} />
        <ExplainBack lesson={lesson} />
        <div className="flex justify-center">
          <DeepLinks lesson={lesson} />
        </div>
        <div className="mb-5"><ShareLessonButton lesson={lesson} date={date} /></div>
        <TopicPreference category={lesson.category} onMore={onMore} onLess={onLess} />
      </div>
      <LessonGame uid={uid} lesson={lesson} date={date} progress={progress} />
      {progress.answers && <QuizReview lesson={lesson} answers={progress.answers} />}
    </div>
  );
}
