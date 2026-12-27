import type {
    MessageCatalogType,
    MessageValueType,
} from "../types/message.type.js";

/** The dotted keys of a catalog, such as `"cart.title"`. */
export type MessageKeyType<CatalogType> = string extends keyof CatalogType
    ? string
    : {
          [Key in keyof CatalogType & string]: CatalogType[Key] extends string
              ? Key
              : `${Key}.${MessageKeyType<CatalogType[Key]>}`;
      }[keyof CatalogType & string];

/** A problem that a translation met and went past. */
export type TranslationProblemType = {
    /** What went wrong. */
    type: "missing-key" | "invalid-message" | "format-error";
    /** The key that was asked for. */
    key: string;
    /** The catalog of the message, or the translator's locale for a missing key. */
    locale: string;
    /** Why, in words. */
    reason: string;
};

/** The arguments of `createTranslator`. */
export type CreateTranslatorArgumentsType = {
    /** A catalog for each locale, by its BCP 47 tag. */
    catalogs: Readonly<Record<string, MessageCatalogType>>;
    /** The locale the user wants. */
    locale: string;
    /** The locale to try when `locale` and its parents cannot give a message. */
    fallbackLocale?: string;
    /**
     * The time zone of dates and times.
     *
     * @defaultValue the runtime's time zone
     */
    timeZone?: string;
    /** Is told of each missing key, invalid message and failed format. */
    onIssue?: (issue: TranslationProblemType) => void;
};

/** What `createTranslator` returns. */
export type TranslatorType<KeyType extends string = string> = {
    /** The locale the translator was made for. */
    locale: string;
    /** `true` when `getMessage` finds a message for the key. */
    has: (key: KeyType) => boolean;
    /** The message as text, or the key when it cannot be written. */
    translate: (
        key: KeyType,
        values?: Readonly<Record<string, MessageValueType>>,
        tags?: Readonly<Record<string, (children: string) => string>>,
    ) => string;
    /** The message as parts, or `[key]` when it cannot be written. */
    translateParts: <NodeType>(
        key: KeyType,
        values?: Readonly<Record<string, MessageValueType | NoInfer<NodeType>>>,
        tags?: Readonly<
            Record<string, (children: (string | NodeType)[]) => NodeType>
        >,
    ) => (string | NodeType)[];
};
