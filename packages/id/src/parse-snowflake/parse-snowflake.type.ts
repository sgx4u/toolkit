/** Arguments of {@link parseSnowflake}. */
export type ParseSnowflakeArgumentsType = {
    /** The id, as a `bigint` or as decimal text. */
    id: bigint | string;
    /**
     * The time the ids count from, in milliseconds since 1970: 1420070400000
     * for Discord, 1288834974657 for X, or the one the factory was given.
     */
    epoch: number;
};

/** The parts of a snowflake id. */
export type SnowflakeType = {
    /** When the id was made. */
    timestamp: Date;
    /**
     * The 10 bits after the time, from 0 to 1023. Discord splits them into a
     * worker (the high 5) and a process (the low 5).
     */
    workerId: number;
    /** The counter, from 0 to 4095. */
    sequence: number;
};
