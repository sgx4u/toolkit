import type { DateInputType } from "../types/date-input.type.js";

export type GetSeasonArgumentsType = {
    /** The date to classify. */
    date: DateInputType;
    /**
     * The southern hemisphere has the opposite season: it shifts the
     * meteorological seasons by six months and swaps the names of the
     * astronomical ones.
     *
     * @defaultValue `"northern"`
     */
    hemisphere?: "northern" | "southern";
    /**
     * Meteorological seasons follow calendar months. Astronomical seasons
     * follow the equinoxes and solstices.
     *
     * @defaultValue `"meteorological"`
     */
    method?: "meteorological" | "astronomical";
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The season is the wall-clock season in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
