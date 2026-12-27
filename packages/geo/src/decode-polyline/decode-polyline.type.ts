/** Arguments of {@link decodePolyline}. */
export type DecodePolylineArgumentsType = {
    /** The encoded polyline. */
    polyline: string;
    /**
     * Decimal places it was written with, from 0 to 10.
     *
     * @defaultValue 5
     */
    precision?: number;
};
