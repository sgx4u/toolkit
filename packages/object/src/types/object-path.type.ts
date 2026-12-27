/** One key or array index of a path. */
export type PathSegmentType = string | number;

/** A path as text, such as `"a.b[0].c"` or `"a.b.0.c"`, or as a list of its segments. */
export type ObjectPathType = string | readonly PathSegmentType[];
