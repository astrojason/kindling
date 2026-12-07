import { describe, expect, it, vi } from "vitest";
import type OpenAI from "openai";
import { generateSourcedLesson } from "./lesson-generation";

function fixture() {
  const research = {
    status: "completed", output_text: "Research notes with supporting citations.", usage: { total_tokens: 100 },
    output: [
      { type: "web_search_call", status: "completed" },
      { type: "message", content: [{ type: "output_text", annotations: [
        { type: "url_citation", url: "https://museum.example/topic", title: "Museum" },
        { type: "url_citation", url: "https://university.example/topic", title: "University" },
      ] }] },
    ],
  };
  const draft = {
    title: "A sourced lesson", body: ["First paragraph.", "Second paragraph.", "Third paragraph."],
    wikiQuery: "topic research evidence", youtubeQuery: "topic explanation demonstration",
    paragraphSources: [[1], [2], [1, 2]],
    quiz: Array.from({ length: 3 }, () => ({ question: "What happened?", options: ["A", "B", "C", "D"], correctIndex: 0, explanation: "The lesson explains A." })),
    // Structured output: fixed keys, so the model can only ever return two questions of three options.
    preQuiz: Object.fromEntries(["first", "second"].map((key) => [key, { question: `Which do you expect (${key})?`, options: { a: "A", b: "B", c: "C" }, correctIndex: 0, explanation: "The lesson explains A." }])) as Record<string, { question: string; options: Record<string, string>; correctIndex: number; explanation: string }>,
  };
  const extras = {
    diagram: { title: "How it works", subtitle: "Four parts", labels: ["One", "Two", "Three", "Four"].map((term) => ({ term, note: `${term} note.` })), principles: ["P1", "P2", "P3"] },
    games: {
      pairs: ["a", "b", "c", "d"].map((term, i) => ({ term, meaning: `meaning ${i}` })),
      order: { prompt: "Put the steps in order", items: ["first", "second", "third", "fourth"] },
      trueFalse: [{ statement: "S1", isTrue: true }, { statement: "S2", isTrue: false }, { statement: "S3", isTrue: true }, { statement: "S4", isTrue: false }],
    },
  };
  const response = (value: unknown) => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(value) } }], usage: { total_tokens: 50 } });
  const search = vi.fn().mockResolvedValue(research);
  const chat = vi.fn().mockImplementationOnce(async () => response(draft)).mockResolvedValue(response({ supported: true, issues: [] }));
  const client = { responses: { create: search }, chat: { completions: { create: chat } } } as unknown as OpenAI;
  const onTokens = vi.fn().mockResolvedValue(undefined);
  const generate = () => generateSourcedLesson(client, { category: "nature", recentTitles: [], model: "writer", researchModel: "researcher", onTokens });
  return { research, draft, extras, search, chat, onTokens, generate, response };
}

describe("source-backed lesson generation", () => {
  it("requires web research, reviews the draft, and uses tool-provided source URLs", async () => {
    const f = fixture();
    const lesson = await f.generate();
    expect(f.search).toHaveBeenCalledWith(expect.objectContaining({ tool_choice: "required", tools: [{ type: "web_search" }] }));
    expect(f.chat).toHaveBeenCalledTimes(2);
    expect(lesson.sources?.map((s) => s.url)).toEqual(["https://museum.example/topic", "https://university.example/topic"]);
    expect(f.onTokens.mock.calls.map(([count]) => count)).toEqual([100, 50, 50]);
  });

  it("keeps LaTeX math in the body for the app to render", async () => {
    const f = fixture();
    f.draft.body[0] = String.raw`Odds are \(\frac{364}{365}\approx 0.997\).`;
    const lesson = await f.generate();
    expect(lesson.body[0]).toBe(String.raw`Odds are \(\frac{364}{365}\approx 0.997\).`);
  });

  it("keeps the simpler pre-review questions the writer produced, as two questions of three options", async () => {
    const f = fixture();
    const lesson = await f.generate();
    expect(lesson.preQuiz).toEqual(["first", "second"].map((key) => ({ question: `Which do you expect (${key})?`, options: ["A", "B", "C"], correctIndex: 0, explanation: "The lesson explains A." })));
  });

  it("asks for the draft with a strict schema, so stray fields can't leak into the pre-review questions", async () => {
    const f = fixture();
    await f.generate();
    const format = f.chat.mock.calls[0][0].response_format;
    expect(format.type).toBe("json_schema");
    expect(format.json_schema.strict).toBe(true);
    const preQuiz = format.json_schema.schema.properties.preQuiz;
    expect(preQuiz.required).toEqual(["first", "second"]);
    expect(preQuiz.properties.first.properties.options.required).toEqual(["a", "b", "c"]);
  });

  it("drops malformed pre-review questions with a warning rather than failing the whole lesson", async () => {
    const f = fixture();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    f.draft.preQuiz.first.options = { a: "A", b: "A", c: "C" };
    const lesson = await f.generate();
    expect(lesson.preQuiz).toBeUndefined();
    expect(lesson.quiz).toHaveLength(3);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/pre-review/i), expect.anything());
    warn.mockRestore();
  });

  it("keeps a valid diagram and mini-game data", async () => {
    const f = fixture();
    Object.assign(f.draft, f.extras);
    const lesson = await f.generate();
    expect(lesson.diagram).toEqual(f.extras.diagram);
    expect(lesson.games).toEqual(f.extras.games);
  });

  it("drops a malformed diagram or game with a warning instead of failing the lesson", async () => {
    const f = fixture();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    Object.assign(f.draft, { diagram: { ...f.extras.diagram, labels: [] }, games: { ...f.extras.games, pairs: [{ term: "a" }], order: { prompt: "p", items: ["only"] } } });
    const lesson = await f.generate();
    expect(lesson.diagram).toBeUndefined();
    expect(lesson.games?.pairs).toBeUndefined();
    expect(lesson.games?.order).toBeUndefined();
    expect(lesson.games?.trueFalse).toEqual(f.extras.games.trueFalse);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/diagram/i), expect.anything());
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/game/i), expect.anything());
    warn.mockRestore();
  });

  it("rejects unsourced research without falling back to model memory", async () => {
    const f = fixture();
    f.research.output = [];
    await expect(f.generate()).rejects.toThrow(/sources/i);
    expect(f.chat).not.toHaveBeenCalled();
  });

  it("rejects invented source references", async () => {
    const f = fixture();
    f.draft.paragraphSources[0] = [999];
    await expect(f.generate()).rejects.toThrow(/source/i);
    expect(f.chat).toHaveBeenCalledTimes(1);
  });

  it("rejects a paragraph with no supporting reference", async () => {
    const f = fixture();
    f.draft.paragraphSources[1] = [];
    await expect(f.generate()).rejects.toThrow(/source/i);
  });

  it("rejects LaTeX written outside its delimiters anywhere in the lesson, so it never shows as raw backslashes", async () => {
    const f = fixture();
    f.draft.quiz[1].options[2] = String.raw`U, V, \Sigma`;
    await expect(f.generate()).rejects.toThrow(/math/i);
  });

  it("rejects math whose backslashes were escaped twice, which would show as raw LaTeX", async () => {
    const f = fixture();
    f.draft.body[0] = String.raw`The frequency is \\(\\omega_0 = \\sqrt{k/m}\\) here.`;
    await expect(f.generate()).rejects.toThrow(/math/i);
  });

  it("rejects citation markers written into the text, since the app adds its own source links", async () => {
    const f = fixture();
    f.draft.body[0] = "Water seeks its own level. ([1],[2])";
    await expect(f.generate()).rejects.toThrow(/citation/i);
  });

  it("asks for delimited math in the quiz, warm-up, diagram and games, not just the body", async () => {
    const f = fixture();
    await f.generate();
    expect(f.chat.mock.calls[0][0].messages[0].content).toMatch(/math anywhere in the lesson/i);
  });

  it("rejects malformed quizzes", async () => {
    const f = fixture();
    f.draft.quiz[0].correctIndex = 4;
    await expect(f.generate()).rejects.toThrow(/quiz/i);
  });

  it("blocks a draft flagged by review and still accounts for its tokens", async () => {
    const f = fixture();
    f.chat.mockResolvedValue(f.response({ supported: false, issues: ["Invented anecdote"] }));
    await expect(f.generate()).rejects.toThrow(/source review/i);
    expect(f.onTokens).toHaveBeenCalledTimes(3);
  });

  it("rejects an incomplete research response", async () => {
    const f = fixture();
    f.research.status = "incomplete";
    await expect(f.generate()).rejects.toThrow(/research/i);
    expect(f.chat).not.toHaveBeenCalled();
  });

  it("rejects a malformed review instead of assuming approval", async () => {
    const f = fixture();
    f.chat.mockResolvedValue(f.response({ supported: "true" }));
    await expect(f.generate()).rejects.toThrow(/source review/i);
  });
});

describe("finding a second publisher", () => {
  const cite = (url: string, title: string) => ({ type: "url_citation", url, title });
  const researchWith = (text: string, ...citations: ReturnType<typeof cite>[]) => ({
    status: "completed", output_text: text, usage: { total_tokens: 100 },
    output: [{ type: "web_search_call", status: "completed" }, { type: "message", content: [{ type: "output_text", annotations: citations }] }],
  });

  it("does not search again when two publishers already back the research", async () => {
    const f = fixture();
    await f.generate();
    expect(f.search).toHaveBeenCalledTimes(1);
  });

  it("searches again for an independent source when research rests on one publisher, and merges the results", async () => {
    const f = fixture();
    f.search
      .mockResolvedValueOnce(researchWith("First-pass notes.", cite("https://museum.example/topic", "Museum")))
      .mockResolvedValueOnce(researchWith("Second-pass notes.", cite("https://university.example/topic", "University")));
    const lesson = await f.generate();
    expect(f.search).toHaveBeenCalledTimes(2);
    expect(f.search.mock.calls[1][0]).toMatchObject({ model: "researcher", tool_choice: "required", tools: [{ type: "web_search" }] });
    expect(f.search.mock.calls[1][0].input).toContain("First-pass notes.");
    expect(f.search.mock.calls[1][0].input).toContain("https://museum.example/topic");
    expect(lesson.sources?.map((s) => s.url)).toEqual(["https://museum.example/topic", "https://university.example/topic"]);
    expect(f.chat.mock.calls[0][0].messages[1].content).toContain("Second-pass notes.");
    expect(f.onTokens.mock.calls.map(([count]) => count)).toEqual([100, 100, 50, 50]);
  });

  it("counts subdomains of one publisher as a single source", async () => {
    const f = fixture();
    f.search
      .mockResolvedValueOnce(researchWith("Notes.", cite("https://en.wikipedia.org/wiki/A", "A"), cite("https://simple.wikipedia.org/wiki/A", "A simple")))
      .mockResolvedValueOnce(researchWith("More.", cite("https://university.example/topic", "University")));
    f.draft.paragraphSources = [[1], [3], [1, 3]];
    await f.generate();
    expect(f.search).toHaveBeenCalledTimes(2);
  });

  it("gives up without drafting when the follow-up still finds only one publisher", async () => {
    const f = fixture();
    f.search.mockResolvedValue(researchWith("Notes.", cite("https://museum.example/topic", "Museum")));
    await expect(f.generate()).rejects.toThrow(/corroborating/i);
    expect(f.search).toHaveBeenCalledTimes(2);
    expect(f.chat).not.toHaveBeenCalled();
    expect(f.onTokens.mock.calls.map(([count]) => count)).toEqual([100, 100]);
  });

  it("requires the lesson itself to reference two publishers, not two subdomains of one", async () => {
    const f = fixture();
    f.search.mockResolvedValue(researchWith("Notes.", cite("https://en.wikipedia.org/wiki/A", "A"), cite("https://university.example/x", "U"), cite("https://simple.wikipedia.org/wiki/A", "S")));
    f.draft.paragraphSources = [[1], [3], [1, 3]];
    await expect(f.generate()).rejects.toThrow(/corroborating/i);
  });
});

describe("lesson validation boundaries", () => {
  it.each([
    { title: "x".repeat(60) },
    { body: ["one", "two"] },
    { body: ["one", " ", "three"] },
    { wikiQuery: "" },
    { youtubeQuery: 123 },
  ])("rejects malformed lesson content: %j", async (invalid) => {
    const f = fixture();
    Object.assign(f.draft, invalid);
    await expect(f.generate()).rejects.toThrow(/format/i);
  });

  it.each([
    { options: ["A", "A", "C", "D"] },
    { options: ["A", "B", "C"] },
    { correctIndex: -1 },
    { correctIndex: 1.5 },
    { question: " " },
    { explanation: null },
  ])("rejects malformed quiz fields: %j", async (invalid) => {
    const f = fixture();
    Object.assign(f.draft.quiz[0], invalid);
    await expect(f.generate()).rejects.toThrow(/quiz/i);
  });

  it("requires two publishers to be referenced in the lesson", async () => {
    const f = fixture();
    f.draft.paragraphSources = [[1], [1], [1]];
    await expect(f.generate()).rejects.toThrow(/corroborating/i);
  });

  it.each(["not a URL", "ftp://university.example/topic", "https://user:password@university.example/topic"])("ignores unsafe or malformed citations: %s", async (url) => {
    const f = fixture();
    f.research.output[1].content![0].annotations[1].url = url;
    await expect(f.generate()).rejects.toThrow(/corroborating/i);
    expect(f.chat).not.toHaveBeenCalled();
  });

  it("deduplicates citations and uses the hostname when the title is empty", async () => {
    const f = fixture();
    const citations = f.research.output[1].content![0].annotations;
    citations[0].title = "";
    citations.push({ ...citations[0] });
    const lesson = await f.generate();
    expect(lesson.sources).toHaveLength(2);
    expect(lesson.sources![0].title).toBe("museum.example");
  });
});
