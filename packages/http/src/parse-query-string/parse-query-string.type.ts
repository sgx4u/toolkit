import type { QueryArrayFormatType } from "../format-query-string/format-query-string.type.js";

/** One value of a parsed query string. */
export type QueryParsedValueType =
    string | number | boolean | QueryParsedValueType[] | QueryParsedType;

/** The names and values of a parsed query string. */
export type QueryParsedType = {
    [name: string]: QueryParsedValueType;
};

/** Arguments of `parseQueryString`. */
export type ParseQueryStringArgumentsType = {
    /** The query string, with or without the leading `?`. */
    text: string;
    /**
     * How lists are written: `bracket` also reads `a[]=1` as a list, and
     * `comma` also splits a value at its commas.
     *
     * @defaultValue "repeat"
     */
    arrayFormat?: QueryArrayFormatType;
    /** Reads `a[b]=1` as a nested object. */
    nested?: "bracket";
    /**
     * Turns a value into a number when the number writes back as the same
     * text, so `007` and a long id stay text.
     *
     * @defaultValue false
     */
    parseNumbers?: boolean;
    /**
     * Turns `true` and `false` into booleans.
     *
     * @defaultValue false
     */
    parseBooleans?: boolean;
    /**
     * The most keys in brackets after a name, a positive integer or
     * `Infinity`. Read only with `nested`. It counts at most 1,000.
     *
     * @defaultValue 5
     */
    maximumDepth?: number;
    /**
     * The most `name=value` pairs, a positive integer or `Infinity`.
     *
     * @defaultValue 1000
     */
    maximumKeys?: number;
};
