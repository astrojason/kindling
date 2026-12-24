import type { Game } from "./games";
import type { CreateNoteInput } from "./notes";
import type { DailyProgress, Lesson } from "./types";

/** Props of the views that exist on both web and mobile. */
export interface DoneViewProps {
  lesson: Lesson;
  date: string;
  progress: DailyProgress;
  onMore: () => Promise<void>;
  onLess: () => Promise<void>;
  uid?: string;
  earnedXp?: number | null;
  rewardError?: string | null;
}

export interface NoteFormProps {
  initial?: Partial<CreateNoteInput>;
  existingTags?: string[];
  submitLabel?: string;
  onSubmit: (input: CreateNoteInput) => Promise<void>;
  onCancel: () => void;
}

export interface GameViewProps {
  uid: string;
  date: string;
  game: Game;
  played: boolean;
  onPlayed: () => void;
}

export interface CategoryPickerProps<Key> {
  selectedCategories: Key[];
  onSave: (categories: Key[]) => Promise<void>;
  onCancel?: () => void;
  /** Changing an existing choice (not the first-run one): different wording and button. Defaults to true when there is a cancel. */
  editing?: boolean;
  /** Sits inside a settings screen: a section-sized heading and no divider under it. */
  compact?: boolean;
}

export type SavedSpeed = { loading: boolean; data: number | null; error: string | null };

export interface ArticleCategoriesProps {
  articleId: number;
  title: string;
  categories: string[];
  getToken: () => Promise<string>;
  onRemoved: (category: string, notice: string) => void;
}
