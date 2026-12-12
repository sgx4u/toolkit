import { describeCronExpression } from "../describe-cron-expression/describe-cron-expression.js";
import { doesCronMatch } from "../does-cron-match/does-cron-match.js";
import { getNextCronRuns } from "../get-next-cron-runs/get-next-cron-runs.js";
import { getPreviousCronRuns } from "../get-previous-cron-runs/get-previous-cron-runs.js";
import { isValidCronExpression } from "../is-valid-cron-expression/is-valid-cron-expression.js";
import { parseCronExpression } from "../parse-cron-expression/parse-cron-expression.js";
import type { DateTimeConfigType } from "../types/date-time-config.type.js";
import {
    bindDateTimeConfig,
    freezeDateTimeConfig,
} from "../utils/config.util.js";
import type { CronInstanceType } from "./create-cron.type.js";

/**
 * Builds cron functions with the same config as `createDateTime`.
 *
 * @param config - Defaults for every call. Omit it to keep the built-in defaults.
 * @throws {@link TypeError} When a config field has the wrong type.
 * @throws {@link RangeError} When a zone, locale, weekday, or other setting is unusable.
 * @example
 * const cron = createCron({ timeZone: "UTC" });
 * cron.getNextCronRuns({ schedule: "0 9 * * *", now: "2026-11-26T08:00:00Z" });
 */
export function createCron<
    const Config extends DateTimeConfigType = DateTimeConfigType,
>(config?: Config): CronInstanceType<Config> {
    const frozen = freezeDateTimeConfig({ config, functionName: "createCron" });
    return bindDateTimeConfig({
        config: frozen,
        functions: {
            describeCronExpression,
            doesCronMatch,
            getNextCronRuns,
            getPreviousCronRuns,
            isValidCronExpression,
            parseCronExpression,
        },
    }) as CronInstanceType<Config>;
}
