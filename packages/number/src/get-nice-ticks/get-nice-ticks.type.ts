export type GetNiceTicksArgumentsType = {
    /** The lowest value to cover. */
    start: number;
    /** The highest value to cover, not below `start`. */
    end: number;
    /**
     * About how many steps to cut the range into, a whole number from 1 to
     * 1000. The result may have somewhat more or fewer, so that the steps stay
     * round.
     *
     * @defaultValue `5`
     */
    count?: number;
};
