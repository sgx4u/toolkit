export type AllocateByWeightsArgumentsType = {
    /**
     * How many units to split, a safe integer. A negative total is split as
     * its absolute value and each part is then negated, so the parts still add
     * up to `total`.
     */
    total: number;
    /**
     * One weight per part. Each weight is a finite number of at least 0. A
     * weight of 0 gets 0. The array is not mutated.
     */
    weights: readonly number[];
};
