import { DiagramView } from "@/components/lesson/DiagramView";
import { MathText } from "@/components/lesson/MathText";
import { ReadAloudButton } from "@/components/lesson/ReadAloudButton";
import type { Lesson } from "@/lib/types";

/** The lesson's paragraphs, each followed by links to the sources behind it. */
export function LessonParagraphs({ lesson, className = "mb-1 max-w-[62ch] font-heading text-[16.5px] font-medium leading-relaxed text-fg" }: { lesson: Lesson; className?: string }) {
  return (
    <div className={className}>
      {lesson.body.map((paragraph, i) => (
        <p key={i} className="mb-3.5">
          <MathText text={paragraph} />
          {lesson.paragraphSources?.[i]?.map((id) => {
            const source = lesson.sources?.[id - 1];
            return source ? (
              <a key={id} href={source.url} target="_blank" rel="noopener noreferrer" title={source.title} aria-label={`Source ${id}: ${source.title}`} className="ml-1 text-xs font-semibold text-accent underline">
                [{id}]
              </a>
            ) : null;
          })}
        </p>
      ))}
    </div>
  );
}

/** The numbered source list, or a note that the lesson predates source checks. */
export function LessonSources({ lesson, className = "my-4 border-t border-border pt-3" }: { lesson: Lesson; className?: string }) {
  if (!lesson.sources?.length) return <p className="my-3 text-xs text-fg-muted">This saved lesson predates source checks and has no source references.</p>;
  return (
    <div className={className}>
      <h2 className="mb-2 text-xs font-semibold text-fg-muted">Sources</h2>
      <ol className="list-inside list-decimal space-y-1 text-xs text-accent">
        {lesson.sources.map((source) => (
          <li key={source.url}>
            <a href={source.url} target="_blank" rel="noopener noreferrer" className="break-words underline">{source.title}</a>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function LessonBody({ lesson }: { lesson: Lesson }) {
  return (
    <div>
      <h1 className="mb-4 max-w-[34ch] font-heading text-[26px] font-extrabold leading-snug text-fg-strong">
        {lesson.title}
      </h1>
      <ReadAloudButton lesson={lesson} />
      <LessonParagraphs lesson={lesson} />
      {lesson.diagram && <DiagramView diagram={lesson.diagram} />}
      <LessonSources lesson={lesson} />
    </div>
  );
}
