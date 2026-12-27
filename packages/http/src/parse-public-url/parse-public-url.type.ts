/** Arguments for {@link parsePublicUrl}. */
export type ParsePublicUrlArgumentsType = {
    /** The text to read as an absolute URL. */
    url: string;
    /**
     * The ports a URL may name, from 1 to 65535. A URL without a port has the
     * port of its scheme, 80 or 443.
     *
     * @defaultValue `[80, 443]`
     */
    allowedPorts?: readonly number[] | undefined;
};

/** The URL, or why it is refused. */
export type ParsePublicUrlResultType =
    | { success: true; url: URL }
    | {
          success: false;
          reason:
              | "invalid-url"
              | "scheme"
              | "credentials"
              | "port"
              | "private-address";
      };
