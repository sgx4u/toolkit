/**
 * The deepest nesting that is read or written: the lists and maps of YAML, the
 * tables and arrays of TOML, and the elements of XML, whose root is at depth 1.
 */
export const maximumDepth = 500;
