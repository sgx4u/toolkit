import type { DocFileType } from "../find-doc-files/find-doc-files.type.js";
import type { FrontmatterResultType } from "../read-frontmatter/read-frontmatter.type.js";

/** One docs file with its content. */
export type DocType = DocFileType & {
    /** The whole page, with `\n` line endings and no byte order mark. */
    text: string;

    /** `text` with its code blanked by `maskCode`; offsets are the same. */
    maskedText: string;

    /** The docs folder the page is in, relative to the repository root. */
    docsPath: string;
    frontmatter: FrontmatterResultType;
};
