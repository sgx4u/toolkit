/**
 * `true` when two types are identical, `false` otherwise.
 *
 * `any` equals only `any`, and `readonly` and `?` count. An intersection is
 * not identical to the flat object with the same properties.
 *
 * @example
 * type Same = IsEqual<{ a?: 1 }, { a: 1 }>;
 * // false
 *
 * @see {@link IsAny}
 * @see {@link IsNever}
 */
export type IsEqual<First, Second> =
    (<Probe>() => Probe extends First ? 1 : 2) extends <
        Probe,
    >() => Probe extends Second ? 1 : 2
        ? true
        : false;
