/** An article's summary and keyword chips; each part takes no space when it is empty. */
export function ArticleDetails({ summary, keywords }: { summary: string | null | undefined; keywords: string[] }) {
  return (
    <>
      <div>{summary && <p className="mt-2 text-sm text-fg">{summary}</p>}</div>
      <div>
        {keywords.length > 0 && (
          <p className="mt-2 flex flex-wrap gap-1.5">
            {keywords.map((k) => <span key={k} className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent">{k}</span>)}
          </p>
        )}
      </div>
    </>
  );
}
