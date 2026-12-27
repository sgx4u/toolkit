/** The arguments of `formatCellReference`. */
export type FormatCellReferenceArgumentsType = {
    /**
     * The position of the row counted from 0, as in `rows`: a whole number up
     * to 1,048,575.
     */
    row: number;
    /**
     * The position of the column counted from 0, which is column A: a whole
     * number up to 16,383.
     */
    column: number;
};
