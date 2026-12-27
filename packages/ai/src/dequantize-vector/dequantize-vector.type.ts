import type { VectorType } from "../types/vector.type.js";

/** Arguments for {@link dequantizeVector}. */
export type DequantizeVectorArgumentsType = {
    /** The integers {@link quantizeVector} wrote. */
    values: VectorType;
    /** The scale it wrote with them, a finite number of at least 0. */
    scale: number;
};
