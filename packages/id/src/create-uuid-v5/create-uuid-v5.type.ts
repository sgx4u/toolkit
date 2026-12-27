/** Arguments of {@link createUuidV5}. */
export type CreateUuidV5ArgumentsType = {
    /**
     * A UUID that says what kind of name this is: one of `UUID_NAMESPACES`, or
     * one the application keeps for itself.
     */
    namespace: string;
    /** The name, hashed as UTF-8. Upper and lower case are different names. */
    name: string;
};
