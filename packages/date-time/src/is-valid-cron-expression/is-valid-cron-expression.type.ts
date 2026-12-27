export type IsValidCronExpressionArgumentsType = {
    /** The cron text. */
    expression: string;
    /**
     * `"optional"` accepts five or six fields. `"required"` accepts six.
     * `"none"` accepts five. A nickname such as `@daily` is accepted in
     * every mode.
     *
     * @defaultValue `"optional"`
     */
    seconds?: "optional" | "required" | "none";
};
