import type { LookupFunction } from "node:net";

/** Arguments for {@link createPublicLookup}. */
export type CreatePublicLookupArgumentsType = {
    /**
     * What resolves a name, such as a cached lookup. Its answers are checked.
     * It is called with `all: true`.
     *
     * @defaultValue `lookup` of `node:dns`
     */
    lookup?: LookupFunction | undefined;
};
