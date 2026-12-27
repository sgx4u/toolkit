/** Arguments of {@link createSnowflakeFactory}. */
export type CreateSnowflakeFactoryArgumentsType = {
    /**
     * The number of this process or server, from 0 to 1023. Two that run at
     * once need different numbers, or their ids can be the same.
     */
    workerId: number;
    /**
     * The time the ids count from, in milliseconds since 1970. Pick one for the
     * application and never change it; `parseSnowflake` needs the same value.
     */
    epoch: number;
    /**
     * Gives the time in milliseconds since 1970.
     *
     * @defaultValue `Date.now`
     */
    now?: () => number;
};
