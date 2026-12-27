/**
 * Directives of a Content Security Policy by name, as `defaultSrc` or
 * `default-src`. A list holds the sources; `true` writes a directive that
 * takes none, such as `upgradeInsecureRequests`.
 */
export type ContentSecurityPolicyType = Readonly<
    Record<string, readonly string[] | boolean | undefined>
>;
