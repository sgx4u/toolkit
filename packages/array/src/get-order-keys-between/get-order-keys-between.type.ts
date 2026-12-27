export type GetOrderKeysBetweenArgumentsType = {
    /** How many keys to return, a whole number of at least 0. */
    count: number;
    /**
     * Key of the item that will sit just before the new ones. Omit it to place
     * them at the start of the list. Text that is not an order key throws.
     */
    before?: string;
    /**
     * Key of the item that will sit just after the new ones. Omit it to place
     * them at the end of the list. Text that is not an order key throws.
     */
    after?: string;
};
