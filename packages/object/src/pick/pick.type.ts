/** The arguments of `pick`. */
export type PickArgumentsType<
    Source extends object,
    Key extends keyof Source,
> = {
    /** The object to copy from. */
    object: Source;
    /** The keys to keep. */
    keys: readonly Key[];
};
