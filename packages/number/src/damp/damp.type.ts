export type DampArgumentsType = {
    /** Where the value is now. */
    current: number;
    /** Where it is heading. */
    target: number;
    /** Time it takes to cover about 63% of the distance; 0 jumps there. */
    smoothing: number;
    /** Time since the last step, in the unit of `smoothing`. */
    deltaTime: number;
};
