/**
 * How a list is written: `a=1&a=2` (`repeat`), `a[]=1&a[]=2` (`bracket`) or
 * `a=1,2` (`comma`).
 */
export type QueryArrayFormatType = "repeat" | "bracket" | "comma";

/** One value of a query string. `null` and `undefined` are left out. */
export type QueryValueType = string | number | boolean | null | undefined;

/** A value, a list or a nested object to write into a query string. */
export type QueryInputValueType =
    QueryValueType | readonly QueryInputValueType[] | QueryInputType;

/** The names and values to write into a query string. */
export type QueryInputType = {
    readonly [name: string]: QueryInputValueType;
};

/** Arguments of `formatQueryString`. */
export type FormatQueryStringArgumentsType = {
    /** The names and values to write. */
    query: QueryInputType;
    /**
     * How a list is written.
     *
     * @defaultValue "repeat"
     */
    arrayFormat?: QueryArrayFormatType;
    /**
     * Writes a nested object as `a[b]=1`. Without it `query` must be flat.
     */
    nested?: "bracket";
    /**
     * Writes the names in code unit order instead of the order of the object.
     *
     * @defaultValue false
     */
    sortKeys?: boolean;
};
