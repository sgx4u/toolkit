import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { UsageGraphType } from "../usage-graph/usage-graph.type.js";

/** What `show` and `impact` work on. */
export type QueryType = {
    config: CodemapConfigType;
    facts: FileFactsType[];
    graph: UsageGraphType;

    /** The ids the arguments name, without repeats. */
    targets: string[];

    /** Whether `--json` is given. */
    isJson: boolean;
};
