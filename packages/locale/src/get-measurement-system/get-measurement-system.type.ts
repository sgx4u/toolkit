/** The units and paper a country uses by default. */
export type MeasurementSystemType = {
    /** Unit of distances on the road. */
    distance: "kilometer" | "mile";
    /** Unit of the weather. */
    temperature: "celsius" | "fahrenheit";
    /** Size of everyday printing. */
    paperSize: "a4" | "letter";
};
