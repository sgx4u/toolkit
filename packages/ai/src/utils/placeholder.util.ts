/**
 * A `{{name}}` placeholder. A name is ASCII letters, digits and underscores,
 * with single dots or hyphens between them. It is read with `matchAll` and
 * `replace`, which leave no state on the pattern.
 */
export const placeholderPattern: RegExp =
    /\{\{ *([A-Za-z0-9_]+(?:[.-][A-Za-z0-9_]+)*) *\}\}/g;
