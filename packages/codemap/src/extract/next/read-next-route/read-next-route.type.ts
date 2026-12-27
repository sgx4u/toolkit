import type { NextKindType } from "../../extract-file-facts/extract-file-facts.type.js";

/** What an App Router file is, and the route its folder serves. */
export type NextRouteType = {
    kind: NextKindType;

    /** Such as `/bookmarks/[id]`; `/` for the root. */
    route: string;
};
