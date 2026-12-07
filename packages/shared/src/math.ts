export type MathSegment = { type: "text"; value: string } | { type: "math"; value: string; display: boolean };

const MATH_SPAN = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g;

/** Splits lesson text into plain text and LaTeX math (`\( … \)` inline, `\[ … \]` display). */
export function splitMath(text: string): MathSegment[] {
  const segments: MathSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(MATH_SPAN)) {
    if (match.index > last) segments.push({ type: "text", value: text.slice(last, match.index) });
    segments.push({ type: "math", value: (match[1] ?? match[2]).trim(), display: match[2] !== undefined });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ type: "text", value: text.slice(last) });
  return segments;
}

/** Whether `text` has a LaTeX command (like `\\Sigma`) outside the `\\( \\)` / `\\[ \\]` delimiters, where nothing would render it. */
export function hasBareLatex(text: string): boolean {
  return /\\[A-Za-z]+/.test(text.replace(MATH_SPAN, ""));
}

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", theta: "θ", lambda: "λ", mu: "μ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Pi: "Π", Phi: "Φ", Omega: "Ω",
};

/** Whether `text` has backslashes escaped twice (`\\\\(` for `\\(`), so the delimiters and commands would show as raw LaTeX. */
export function hasDoubledBackslash(text: string): boolean {
  return /\\\\[()[\]A-Za-z]/.test(text);
}

/** Whether `text` has a source marker like `[1]` written into it, which would repeat the app's own source links. Math and indexing like `a[1]` don't count. */
export function hasCitationMarker(text: string): boolean {
  return /(^|[\s(.,;:])\[[1-9]\d*\]/.test(text.replace(MATH_SPAN, ""));
}

/** Plain-text form of LaTeX in `text`, for read-aloud and for surfaces that can't render math. */
export function plainMath(text: string): string {
  return text
    .replace(/\\(?:sum|Sigma)\b/g, "Σ")
    .replace(/\\([A-Za-z]+)\b/g, (whole, name: string) => GREEK[name] ?? whole)
    .replace(/\\[()[\]]/g, "")
    .replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, "$1")
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2")
    .replace(/\s*\\cdots\s*/g, " × … × ")
    .replace(/\s*\\(?:cdot|times)\s*/g, " × ")
    .replace(/\s*\\approx\s*/g, " ≈ ")
    .replace(/\s*\\leq?\s*/g, " ≤ ")
    .replace(/\s*\\geq?\s*/g, " ≥ ");
}
