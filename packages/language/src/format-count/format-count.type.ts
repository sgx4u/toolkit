import type { LocaleType } from "@sgx4u/string";

/** Arguments of {@link formatCount}. */
export type FormatCountArgumentsType = {
    /** The English noun to inflect. */
    text: string;
    /** How many things the phrase names. */
    count: number;
    /**
     * A language tag used to format the number. The noun is always
     * inflected with English rules. A tag `Intl` refuses is ignored.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
};
