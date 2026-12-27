export type EscapeCsvArgumentsType = {
    /** One CSV field. */
    text: string;
    /**
     * The field separator the field is checked against. An empty delimiter
     * is treated as `","`.
     *
     * @defaultValue `","`
     */
    delimiter?: string;
};
