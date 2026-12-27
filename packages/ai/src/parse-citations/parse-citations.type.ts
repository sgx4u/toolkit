import type { PromptDocumentType } from "../format-documents/format-documents.type.js";

/** Arguments of `parseCitations`. */
export type ParseCitationsArgumentsType<
    DocumentType extends PromptDocumentType = PromptDocumentType,
> = {
    /** The reply of the model. */
    text: string;
    /** The list `formatDocuments` was given. */
    documents: readonly DocumentType[];
};

/** One citation marker of a reply. */
export type CitationType<
    DocumentType extends PromptDocumentType = PromptDocumentType,
> = {
    /** Where the marker starts in the text. */
    start: number;
    /** Where it ends, not included. */
    end: number;
    /** The numbers written in it. */
    numbers: number[];
    /** The documents those numbers name; a number with none is skipped. */
    documents: DocumentType[];
};
