/** The arguments of `hashPassword`. */
export type HashPasswordArgumentsType = {
    /** The password as the person typed it. */
    password: string;
    /**
     * The PBKDF2 iteration count, a whole number from 1000 to 10000000. More
     * is slower to guess and slower to check. Lower it only for a runtime that
     * refuses the default, or in tests.
     *
     * @defaultValue 600000
     */
    iterations?: number;
};
