import type { MessageCatalogType } from "../types/message.type.js";

/** The arguments of `getMessage`. */
export type GetMessageArgumentsType = {
    /** A catalog for each locale, by its BCP 47 tag. */
    catalogs: Readonly<Record<string, MessageCatalogType>>;
    /** The key of the message: as it stands in the catalog, or a dotted path. */
    key: string;
    /** The locale the user wants. */
    locale: string;
    /** The locale to try when `locale` and its parents have no message. */
    fallbackLocale?: string;
};

/** A message and the locale of the catalog it came from. */
export type GetMessageResultType = { message: string; locale: string };
