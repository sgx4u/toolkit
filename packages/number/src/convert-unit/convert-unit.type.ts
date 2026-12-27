import type { SameKindUnitType, UnitType } from "../types/unit.type.js";

export type ConvertUnitArgumentsType<From extends UnitType = UnitType> = {
    /** The measure, in the unit `from`. */
    value: number;
    /** The unit of `value`. */
    from: From;
    /** The unit to write it in, one that measures the same thing as `from`. */
    to: SameKindUnitType<From>;
};
