import type { GenericFactType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { StaleNoteType } from "../describe-stale-note/describe-stale-note.type.js";
import type { UsesType } from "../list-uses/list-uses.type.js";

/** One input, parameter or prop: its name and type from the code, its meaning from the note. */
export type DetailsFieldType = {
    name: string;
    type?: string;
    optional?: true;

    /** The constraint of the generic parameter a prop's type uses. */
    constraint?: string;
    text?: string;
};

/** What the right sidebar shows of one node, as plain text. */
export type DetailsType = {
    id: string;
    title: string;

    /** The kind in plain words, such as `route handler`. */
    kind: string;

    /** The path, with the line of a declaration. */
    location?: string;

    /** What is wrong with the note: one sentence per reason. */
    notice: string[];

    /** Why the note is stale and what to do, when it is. */
    stale?: StaleNoteType;

    summary?: string;

    /** The HTTP method and path, or the page's route. */
    address?: string;

    fields: { heading: "Inputs" | "Props"; items: DetailsFieldType[] };

    /** The generic parameters, with their constraint and default. */
    generics: readonly GenericFactType[];

    /** What comes back: the return type and the note's text. */
    output?: { type?: string; text?: string };

    /** The type of a constant. */
    type?: string;

    rules: readonly string[];
} & UsesType;
