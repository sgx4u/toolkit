export type GetOrderKeyBetweenArgumentsType = {
    /**
     * Key of the item that will sit just before the new one. Omit it to place
     * the new item at the start of the list. Text that is not an order key
     * throws.
     */
    before?: string;
    /**
     * Key of the item that will sit just after the new one. Omit it to place
     * the new item at the end of the list. Text that is not an order key
     * throws.
     */
    after?: string;
};
