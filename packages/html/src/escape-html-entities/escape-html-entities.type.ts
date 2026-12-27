import type { HtmlEntityLevelType } from "../types/html-entity-level.type.js";

export type EscapeHtmlEntitiesArgumentsType = {
    /** The text to escape. */
    text: string;
    /**
     * Which named-character set to use.
     *
     * @defaultValue `"html5"`
     */
    level?: HtmlEntityLevelType;
};
