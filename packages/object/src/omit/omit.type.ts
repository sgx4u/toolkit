/** The arguments of `omit`. */
export type OmitArgumentsType<
    Source extends object,
    Key extends keyof Source,
> = {
    /** The object to copy from. */
    object: Source;
    /** The keys to leave out. */
    keys: readonly Key[];
};
