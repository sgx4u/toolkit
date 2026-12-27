/** Mean radius of the earth in meters, used by every spherical calculation. */
export const earthRadius = 6_371_008.8;

/** Equatorial radius of the WGS 84 ellipsoid in meters. */
export const wgs84Radius = 6_378_137;

/** Flattening of the WGS 84 ellipsoid. */
export const wgs84Flattening: number = /* @__PURE__ */ (() =>
    1 / 298.257223563)();
