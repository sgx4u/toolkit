export type IsUrlArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * When `true`, the protocol must be `http` or `https` and the hostname
     * must be a domain name that ends with a label of at least two letters,
     * as Zod's `httpUrl` requires.
     *
     * @defaultValue false
     */
    requireHttp?: boolean;
};
