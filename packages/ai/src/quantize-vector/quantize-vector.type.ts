/** A vector stored as 8-bit integers. */
export type QuantizedVectorType = {
    /** One whole number from -127 through 127 for each number of the vector. */
    values: Int8Array;
    /** What one step of `values` is worth. `0` for a zero vector. */
    scale: number;
};
