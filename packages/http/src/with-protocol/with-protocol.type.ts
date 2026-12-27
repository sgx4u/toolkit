/** Arguments of `withProtocol`. */
export type WithProtocolArgumentsType = {
    /** The URL, the host or the path to complete. */
    url: string;
    /**
     * The scheme to add, with or without the colon, such as `http`.
     *
     * @defaultValue "https"
     */
    protocol?: string;
};
