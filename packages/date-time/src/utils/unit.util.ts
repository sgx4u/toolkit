import type { CalendarUnitType, TimeUnitType } from "../types/time.type.js";
import { CALENDAR_UNITS } from "../constants/time.constant.js";

/** Whether `unit` is measured on the calendar rather than as elapsed time. */
export function isCalendarUnit(unit: TimeUnitType): unit is CalendarUnitType {
    return (CALENDAR_UNITS as readonly string[]).includes(unit);
}
