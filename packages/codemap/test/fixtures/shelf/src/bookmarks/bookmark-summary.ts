import type { ReactNode } from "react";
import { toWords } from "./index";
import type { Bookmark } from "./index";

/** A short label for a bookmark: the first three words of its title. */
export function summarise(bookmark: Bookmark): string {
    return toWords(bookmark.title).slice(0, 3).join(" ");
}

/** What a summary renders as. */
export type SummaryNode = ReactNode;
