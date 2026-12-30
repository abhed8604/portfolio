/**
 * The bridge between the page (React) and the 3D stage.
 * Components call `updateStage`; the stage reads `stageState` when it draws.
 */
export type MailPhase = "writing" | "sending" | "sent";

export interface PostcardDraft {
  /** How much of each part is filled in, 0 to 1. */
  name: number;
  email: number;
  message: number;
  /** True once the form could be sent, which puts the stamp on. */
  ready: boolean;
}

export interface StageState {
  /** Section in the middle of the screen, and how far through its steps the visitor is. */
  chapter: string;
  step: number;
  mail: MailPhase;
  draft: PostcardDraft;
}

export const EMPTY_DRAFT: PostcardDraft = { name: 0, email: 0, message: 0, ready: false };

export const stageState: StageState = { chapter: "top", step: 0, mail: "writing", draft: EMPTY_DRAFT };

const listeners = new Set<() => void>();

export function updateStage(change: Partial<StageState>) {
  Object.assign(stageState, change);
  listeners.forEach((listener) => listener());
}

export function onStageChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
