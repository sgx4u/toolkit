import type { HttpFactType } from "../../extract/extract-file-facts/extract-file-facts.type.js";

/** One HTTP route, and the declarations that answer it. */
export type GraphRouteType = {
    /** Such as `route:POST /bookmarks`. */
    id: string;

    http: HttpFactType;

    /** The file of the first handler. */
    file: string;

    /** The handlers' ids, in the order of the facts. */
    handlers: string[];
};
