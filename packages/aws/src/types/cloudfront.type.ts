/** The key pair and the limits of a CloudFront signature. */
export type CloudFrontSigningType = {
    /**
     * The id of the public key in CloudFront, such as `K2JCJMDEHXQW5F`:
     * letters and digits.
     */
    keyPairId: string;
    /**
     * The private key of that public key as PEM text, RSA or ECDSA P-256,
     * without a passphrase: `PRIVATE KEY` (PKCS#8), `RSA PRIVATE KEY` or
     * `EC PRIVATE KEY`. Its line breaks must be real ones, not `\n` written
     * as two characters.
     */
    privateKey: string;
    /**
     * When access ends, as a `Date` or as milliseconds (not seconds) since
     * 1970, between the years 1973 and 9999. It is rounded down to a second.
     */
    expiresAt: Date | number;
    /**
     * When access begins, written as `expiresAt` is and before it. Giving it
     * makes a custom policy.
     *
     * @defaultValue access begins at once
     */
    startsAt?: Date | number;
    /**
     * The IPv4 addresses that have access, as CIDR: `192.0.2.0/24`, or
     * `192.0.2.10/32` for one address. Giving it makes a custom policy.
     * CloudFront cannot limit IPv6 addresses.
     *
     * @defaultValue every address
     */
    ipRange?: string;
};
