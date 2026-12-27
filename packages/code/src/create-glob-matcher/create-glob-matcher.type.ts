import type { MatchesGlobArgumentsType } from "../matches-glob/matches-glob.type.js";

/** Arguments of {@link createGlobMatcher}: those of {@link matchesGlob} without the path. */
export type CreateGlobMatcherArgumentsType = Omit<
    MatchesGlobArgumentsType,
    "path"
>;
