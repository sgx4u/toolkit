import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** Which spreadsheet epoch a serial uses. */
export type ExcelDateOptionsType = TimeZoneOptionsType & {
    /**
     * `1900` includes the fictional leap day. `1904` starts at 1904-01-01.
     *
     * @defaultValue `1900`
     */
    dateSystem?: 1900 | 1904;
};

export type ToExcelSerialDateArgumentsType = ExcelDateOptionsType & {
    /** The instant to convert. */
    date: DateInputType;
};
