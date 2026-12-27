/** Arguments of `removeTrackingParameters`. */
export type RemoveTrackingParametersArgumentsType = {
    /** A full URL or a relative reference. */
    url: string;
    /**
     * More parameter names to remove, such as `ref`. Case is ignored.
     *
     * @defaultValue []
     */
    extraParameters?: readonly string[];
};
