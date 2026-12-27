/** The parameter one segment of a pattern gives. */
type PathSegmentParameterType<Segment extends string> =
    Segment extends `:${infer Name}?`
        ? { [Key in Name]?: string }
        : Segment extends `:${infer Name}`
          ? { [Key in Name]: string }
          : Segment extends "*"
            ? { "*": string }
            : unknown;

/** The parameters of all segments of a pattern. */
type PathSegmentsParameterType<Pattern extends string> =
    Pattern extends `${infer Head}/${infer Rest}`
        ? PathSegmentParameterType<Head> & PathSegmentsParameterType<Rest>
        : PathSegmentParameterType<Pattern>;

/** The parameters a path pattern such as `/users/:id` gives. */
export type PathParametersType<Pattern extends string> = string extends Pattern
    ? Record<string, string>
    : {
          [
              Key in keyof PathSegmentsParameterType<Pattern>
          ]: PathSegmentsParameterType<Pattern>[Key];
      };

/** Arguments of `matchPathPattern`. */
export type MatchPathPatternArgumentsType<Pattern extends string> = {
    /**
     * Segments after `/`: text, `:name` for one segment, `:name?` for one that
     * may be missing and a last `*` for the rest of the path.
     */
    pattern: Pattern;
    /** The path, or a URL whose path is read. */
    path: string;
};
