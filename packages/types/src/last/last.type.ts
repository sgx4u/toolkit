/**
 * The type of the last item of a tuple or an array.
 *
 * It matches what `at(-1)` gives: an array or a tuple that may be empty adds
 * `undefined`, and an empty tuple gives `undefined`. A union is read member by
 * member.
 *
 * @example
 * type Final = Last<["draft", "sent"]>;
 * // "sent"
 *
 * @see {@link TupleOf}
 */
export type Last<Items extends readonly unknown[]> = Items extends unknown
    ? FindLastType<Items, undefined>
    : never;

/** Walks the tuple. `Before` holds what may be last if the rest is empty. */
type FindLastType<
    Items extends readonly unknown[],
    Before,
> = Items extends readonly [...unknown[], infer Item]
    ? Item
    : Items extends readonly [infer Head, ...infer Rest]
      ? FindLastType<Rest, Head>
      : Items extends readonly [(infer Head)?, ...infer Rest]
        ? "0" extends keyof Items
            ? FindLastType<Rest, Before | Head>
            : Items[number] | Before
        : Items[number] | Before;
