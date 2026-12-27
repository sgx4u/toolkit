import type { ListBookmarksQuery } from "./bookmark.schema";

/** The query string of the bookmark list route, as a class Nest can validate. */
export class ListBookmarksQueryDto implements ListBookmarksQuery {
    tag?: string;
    cursor?: string;
    limit?: number;
}
