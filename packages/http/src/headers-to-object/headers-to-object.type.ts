import type { HeaderSourceType } from "../get-rate-limit-reset/get-rate-limit-reset.type.js";

/** Headers: a `Headers` object, `[name, value]` pairs, a `Map`, or a record. */
export type HeadersInputType =
    HeaderSourceType | Iterable<readonly [string, string]>;
