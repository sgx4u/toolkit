import type { SearchQueryTermType } from "../parse-search-query/parse-search-query.type.js";
import type { SearchFieldValueType } from "../types/search-field.type.js";

export type MatchesSearchQueryArgumentsType = {
    /** The terms of the query, as `parseSearchQuery` reads them. */
    terms: readonly SearchQueryTermType[];
    /** Text that a term without a field is looked for in, with `fields`. */
    text?: string;
    /**
     * The values of the item by field name. A term with a field looks only in
     * that one, and a term without looks in all of them and in `text`. Names
     * are compared without case.
     *
     * @defaultValue `{}`
     */
    fields?: Readonly<Record<string, SearchFieldValueType>>;
};
