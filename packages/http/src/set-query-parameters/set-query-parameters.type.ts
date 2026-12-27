import type {
    QueryArrayFormatType,
    QueryValueType,
} from "../format-query-string/format-query-string.type.js";

/** Arguments of `setQueryParameters`. */
export type SetQueryParametersArgumentsType = {
    /** A full URL or a relative reference. */
    url: string;
    /**
     * The parameters to set. `null`, `undefined` or an empty list removes the
     * parameter.
     */
    parameters: Readonly<
        Record<string, QueryValueType | readonly QueryValueType[]>
    >;
    /**
     * How a list is written. With `bracket`, give the name without
     * `[]`: `a` also replaces `a[]`.
     *
     * @defaultValue "repeat"
     */
    arrayFormat?: QueryArrayFormatType;
};
