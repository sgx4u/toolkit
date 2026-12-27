import type {
    QueryArrayFormatType,
    QueryInputType,
} from "../format-query-string/format-query-string.type.js";

/** Arguments of `buildUrl`. */
export type BuildUrlArgumentsType = {
    /**
     * The start of the URL, such as `https://api.example.com/v1`.
     *
     * @defaultValue ""
     */
    base?: string;
    /**
     * The path to add to the base. With `pathParameters` it is a pattern such
     * as `/users/:id`.
     *
     * @defaultValue ""
     */
    path?: string;
    /** The values of the parameters of `path`. */
    pathParameters?: Readonly<
        Record<string, string | number | null | undefined>
    >;
    /** Parameters added to the query. */
    query?: QueryInputType;
    /** The fragment, with or without `#`. An empty one removes it. */
    hash?: string;
    /**
     * How a list of the query is written.
     *
     * @defaultValue "repeat"
     */
    arrayFormat?: QueryArrayFormatType;
    /** Writes a nested object of the query as `a[b]=1`. */
    nested?: "bracket";
};
