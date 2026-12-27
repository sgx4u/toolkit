/** Elements that have no content and no end tag. */
export const voidElements: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "area base basefont bgsound br col embed frame hr img input keygen link meta param source track wbr".split(
        " ",
    ),
);

/**
 * Elements whose content is text up to their end tag. `textarea` and
 * `title` also read character references in it.
 */
export const rawTextElements: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "script style textarea title xmp iframe noembed noframes noscript plaintext".split(
        " ",
    ),
);

/** Elements whose content a reader does not see. */
export const hiddenElements: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "script style template noscript title iframe noembed noframes svg".split(
        " ",
    ),
);

/** Elements that start on a line of their own. */
export const blockElements: ReadonlySet<string> = /* @__PURE__ */ new Set(
    /* @__PURE__ */ "address article aside blockquote body br caption center dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html legend li main menu nav ol optgroup option p pre search section summary table tbody tfoot thead tr ul".split(
        " ",
    ),
);
