/**
 * The standard namespaces of name-based UUIDs: DNS, URL, OID and X.500.
 *
 * RFC 9562 defines them for `createUuidV5`: a domain name, a URL, an ISO
 * object identifier and an X.500 distinguished name.
 *
 * @example
 * UUID_NAMESPACES.dns // "6ba7b810-9dad-11d1-80b4-00c04fd430c8"
 */
export const UUID_NAMESPACES: Readonly<{
    dns: string;
    url: string;
    oid: string;
    x500: string;
}> = /* @__PURE__ */ Object.freeze({
    dns: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    url: "6ba7b811-9dad-11d1-80b4-00c04fd430c8",
    oid: "6ba7b812-9dad-11d1-80b4-00c04fd430c8",
    x500: "6ba7b814-9dad-11d1-80b4-00c04fd430c8",
});
