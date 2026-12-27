/**
 * Parcel carrier `getParcelCarrier` can name.
 *
 * The value is present only when the tracking number passes that
 * carrier's format and, where the format has one, its check digit.
 * `"postal"` is the postal operator of the country that ends an international
 * postal number, for every country but the United States.
 */
export type ParcelCarrierType =
    "ups" | "fedex" | "usps" | "dhl" | "amazon" | "postal";
