const STEPS: { phase: string; label: string }[] = [
  { phase: "prereview", label: "Warm up" },
  { phase: "lesson", label: "Read" },
  { phase: "quiz", label: "Quiz" },
  { phase: "done", label: "Results" },
];

/** Where the reader is in a lesson (warm up, read, quiz, results), as a row of steps on the desktop lesson's banner. */
export function LessonSteps({ phase }: { phase: string }) {
  const current = STEPS.findIndex((step) => step.phase === phase);
  if (current < 0) return null;
  return (
    <ol aria-label="Lesson steps" className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
      {STEPS.map((step, i) => (
        <li key={step.label} aria-current={i === current ? "step" : undefined} className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 ${i === current ? "bg-white text-hero-to" : i < current ? "bg-white/25" : "bg-white/10 opacity-80"}`}>
          <span className={`flex size-6 items-center justify-center rounded-full text-xs ${i === current ? "bg-hero-to text-hero-fg" : "bg-white/20"}`}>{i < current ? "✓" : i + 1}</span>
          {step.label}
        </li>
      ))}
    </ol>
  );
}
