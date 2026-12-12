import type { describeCronExpression } from "../describe-cron-expression/describe-cron-expression.js";
import type { doesCronMatch } from "../does-cron-match/does-cron-match.js";
import type { getNextCronRuns } from "../get-next-cron-runs/get-next-cron-runs.js";
import type { getPreviousCronRuns } from "../get-previous-cron-runs/get-previous-cron-runs.js";
import type { isValidCronExpression } from "../is-valid-cron-expression/is-valid-cron-expression.js";
import type { parseCronExpression } from "../parse-cron-expression/parse-cron-expression.js";
import type {
    BoundFunctionsType,
    DateTimeConfigType,
} from "../types/date-time-config.type.js";

/** Cron functions with one config's defaults already applied. */
export type CronInstanceType<Config extends DateTimeConfigType> =
    BoundFunctionsType<
        {
            describeCronExpression: typeof describeCronExpression;
            doesCronMatch: typeof doesCronMatch;
            getNextCronRuns: typeof getNextCronRuns;
            getPreviousCronRuns: typeof getPreviousCronRuns;
            isValidCronExpression: typeof isValidCronExpression;
            parseCronExpression: typeof parseCronExpression;
        },
        Config
    >;
