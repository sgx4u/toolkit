import type { IcsCalendarEventType, IcsMethodType } from "../types/ics.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    NowOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

export type FormatIcsCalendarArgumentsType = NowOptionsType &
    TimeZoneOptionsType & {
        /** The events to write, in this order. */
        events: readonly IcsCalendarEventType[];
        /**
         * What the text is for. An invitation in a mail needs `"request"`, and
         * the same word in the content type of its part:
         * `text/calendar; method=REQUEST`. Without it, the text is a file to
         * import.
         */
        method?: IcsMethodType;
        /**
         * The `PRODID` property.
         *
         * @defaultValue `"-//sgx4u//date-time//EN"`
         */
        productId?: string;
        /**
         * The instant written as `DTSTAMP`.
         *
         * @defaultValue `Date.now()`, read on each call.
         */
        now?: DateInputType;
    };
