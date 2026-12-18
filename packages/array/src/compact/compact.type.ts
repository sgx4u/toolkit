/**
 * Values `compact` removes. `NaN` and `-0` are removed too; a type cannot name
 * them apart from the other numbers.
 */
export type FalsyType = false | 0 | 0n | "" | null | undefined;
