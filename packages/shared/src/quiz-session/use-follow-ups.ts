import { useEffect, useRef, useState } from "react";
import { errorText, type FollowUpState, type QuizPlatform } from "./types";

/** Once the assessment is in (`active`), asks once whether follow-up questions are on offer today. */
export function useFollowUpAvailability(platform: Pick<QuizPlatform, "followUpsAvailable">, active: boolean, getToken: () => Promise<string>): FollowUpState {
  const [state, setState] = useState<FollowUpState>({ kind: "checking" });
  const tokenRef = useRef(getToken);
  useEffect(() => {
    tokenRef.current = getToken;
  }, [getToken]);
  useEffect(() => {
    if (!active) return;
    let live = true;
    (async () => {
      try {
        const on = await platform.followUpsAvailable(await tokenRef.current());
        if (live) setState({ kind: on ? "on" : "off" });
      } catch (err) {
        console.error("Could not check whether follow-up questions are available", err);
        if (live) setState({ kind: "error", message: errorText(err) });
      }
    })();
    return () => {
      live = false;
    };
  }, [platform, active]);
  return state;
}

/** The follow-up box's draft. A question that fails comes back to the box, so it is not lost. */
export function useFollowUpDraft(busy: boolean, onAsk: (question: string) => Promise<boolean>) {
  const [text, setText] = useState("");

  async function ask() {
    const question = text.trim();
    if (!question || busy) return;
    setText("");
    if (!(await onAsk(question))) setText(question);
  }

  return { text, setText, ask };
}
