export type IsCardExpiryArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * The instant whose local year and month the expiry is compared with.
     * An invalid `Date` gives `false`.
     *
     * @defaultValue the current time
     */
    now?: Date;
};
