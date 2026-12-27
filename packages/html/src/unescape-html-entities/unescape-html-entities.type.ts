import type { HtmlEntityLevelType } from "../types/html-entity-level.type.js";

export type UnescapeHtmlEntitiesArgumentsType = {
    /** The text that may contain character references. */
    text: string;
    /**
     * Which named characters are recognized. Numeric references are
     * recognized at every level.
     *
     * @defaultValue `"html5"`
     */
    level?: HtmlEntityLevelType;
};
