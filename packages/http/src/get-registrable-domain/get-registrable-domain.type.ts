/** Arguments of `getRegistrableDomain`. */
export type GetRegistrableDomainArgumentsType = {
    /** A URL or a host, such as `"https://shop.example.com/a"`. */
    url: string;
    /**
     * Ignores the private part of the list, so `user.github.io` gives
     * `github.io`, the domain registered with the registry. Do not use it to
     * decide what may share cookies or data.
     *
     * @defaultValue false
     */
    ignorePrivateSuffixes?: boolean;
};
