import type { MessageCatalogType } from "../types/message.type.js";

/** The arguments of `checkTranslations`. */
export type CheckTranslationsArgumentsType = {
    /** A catalog for each locale, by its BCP 47 tag. */
    catalogs: Readonly<Record<string, MessageCatalogType>>;
    /** The locale the others are translated from; a name in `catalogs`. */
    sourceLocale: string;
};

/** A kind of mistake in a translation. */
export type TranslationIssueType =
    | "missing-key"
    | "extra-key"
    | "invalid-message"
    | "missing-argument"
    | "extra-argument"
    | "argument-type"
    | "missing-tag"
    | "extra-tag"
    | "missing-plural-category"
    | "unknown-plural-category"
    | "unknown-select-key";

/** One mistake that `checkTranslations` found. */
export type CheckTranslationsIssueType = {
    type: TranslationIssueType;
    /** The catalog that has the mistake. */
    locale: string;
    /** The dotted key of the message. */
    key: string;
    /** The name or category; the reason for `invalid-message`; else `""`. */
    detail: string;
};
