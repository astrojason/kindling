import { useEffect, useRef, useState } from "react";
import { followUpsAvailable } from "@/lib/chat-stream";
import type { FollowUpState } from "./FollowUpBox";

/** Once the assessment is in (`active`), asks once whether follow-up questions are on offer today. */
export function useFollowUpAvailability(active: boolean, getToken: () => Promise<string>): FollowUpState {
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
        const on = await followUpsAvailable(await tokenRef.current());
        if (live) setState({ kind: on ? "on" : "off" });
      } catch (err) {
        console.error("Could not check whether follow-up questions are available", err);
        if (live) setState({ kind: "error", message: err instanceof Error ? err.message : String(err) });
      }
    })();
    return () => {
      live = false;
    };
  }, [active]);
  return state;
}
