import type { BlockNameType } from "../replace-block/replace-block.type.js";

/** One generated block with the content it must have. */
export type GeneratedBlockType = {
    /** The page that holds it, relative to the docs folder, with `/`. */
    path: string;
    name: BlockNameType;

    /** The Markdown below the block's first line. */
    content: string;
};
