"use client";

import { useSyncExternalStore } from "react";
import { onStageChange, stageState } from "@/stage/stage-state";

/** The id of the section in the middle of the screen. */
export const useActiveChapter = () =>
  useSyncExternalStore(
    onStageChange,
    () => stageState.chapter,
    () => "top",
  );
