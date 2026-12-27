/** The arguments of `removeEmptyValues`. */
export type RemoveEmptyValuesArgumentsType<Source extends object> = {
    /** The object to copy. */
    object: Source;
    /**
     * Whether nested plain objects and arrays are cleaned too.
     *
     * @defaultValue `false`
     */
    deep?: boolean;
};
