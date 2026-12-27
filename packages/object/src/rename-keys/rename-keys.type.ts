/** The arguments of `renameKeys`. */
export type RenameKeysArgumentsType<Source extends object, Names> = {
    /** The object to copy. */
    object: Source;
    /** The new name of each key to rename, keyed by its current name. */
    keys: Names;
};

/**
 * The object `renameKeys` returns. When a name is not one exact literal, such as a `string`, a union
 * or a name that can be missing, the keys are not known: it is a record of the source values.
 */
export type RenamedObjectType<Source extends object, Names> = false extends {
    [Key in keyof Source & keyof Names]: IsExactNameType<Names[Key]>;
}[keyof Source & keyof Names]
    ? Record<string, Source[keyof Source]>
    : {
          [
              Key in keyof Source as Key extends keyof Names
                  ? Names[Key] extends string
                      ? Names[Key]
                      : Key
                  : Key
          ]: Source[Key];
      };

/** `true` for one literal string, and `false` for a `string`, a pattern, a union or `undefined`. */
type IsExactNameType<Name, Whole = Name> = Name extends string
    ? [Whole] extends [Name]
        ? Record<never, never> extends Record<Name, true>
            ? false
            : true
        : false
    : false;
