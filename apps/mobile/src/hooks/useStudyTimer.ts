import { Alert } from "react-native";
import { useStudyTimer as useSharedStudyTimer } from "@random-knowledge/shared/hooks/use-study-timer";
import { addStats } from "../lib/firestore";

// An alert outlives the screen that was being timed.
const onError = (message: string) => Alert.alert("Study time not recorded", message);

export const useStudyTimer = (uid: string, maxSegmentSeconds: number) => useSharedStudyTimer({ uid, maxSegmentSeconds, now: Date.now, addStats, onError });
