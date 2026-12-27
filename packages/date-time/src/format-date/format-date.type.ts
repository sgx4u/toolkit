import type { DateInputType } from "../types/date-input.type.js";
import type {
    LocaleOptionsType,
    TimeZoneOptionsType,
} from "../types/options.type.js";

export type FormatDateArgumentsType = TimeZoneOptionsType &
    LocaleOptionsType & {
        /** The instant to format. */
        date: DateInputType;
        /**
         * A pattern such as `yyyy-MM-dd HH:mm`. The tokens are:
         *
         * - era `G`, `GGGG`; year `y`, `yy`, `yyyy`; quarter `Q` to `QQQQ`
         * - month `M` to `MMMMM`, and on its own `L` to `LLLL`; ISO week `w`,
         *   `ww`, and its year `Y`, `YYYY`
         * - day `d`, `dd`; day of the year `D`, `DDD`; weekday `E`, `EEE`,
         *   `EEEE`, `EEEEE`, and its number in the locale `e`, `ee`
         * - `a` for AM or PM; hour `H`, `HH` (0 to 23), `h`, `hh` (1 to 12),
         *   `K`, `KK` (0 to 11), `k`, `kk` (1 to 24)
         * - minute `m`, `mm`; second `s`, `ss`; its fraction `S`, `SS`, `SSS`
         * - offset `X` to `XXX`, `x` to `xxx`, `O`, `OOOO`; zone name `z`,
         *   `zzzz`; IANA zone `VV`
         */
        pattern: string;
    };
