/** One table as a grid: the header and every row have the same length. */
export type HtmlTableType = {
    /** The text of the `caption`, left out when there is none. */
    caption?: string;

    /**
     * The text of each column heading, from `thead` or a first row made only of
     * `th`. `[]` when the table has neither.
     */
    header: string[];

    /** The text of the cells of each other row. */
    rows: string[][];
};
