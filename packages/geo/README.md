<div align="center">
<h1 align="center">⚙️ @sgx4u/geo ⚙️</h1>

<h3 align="center">Measures distances and areas on the earth, finds the nearest place, and encodes points and paths.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/geo` is 36 functions for places on the earth: how far, in which direction, inside which area, which one is nearest, and how to store a point or a path compactly. Every function is a named export of one entry point, so a bundler keeps only the ones you import. Its one dependency is `@sgx4u/number`.

It does not geocode, route or draw maps, and it has no geographic data. To convert a length from one unit to another, use `convertUnit` of [`@sgx4u/number`](https://github.com/sgx4u/toolkit/tree/production/packages/number#readme).

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/geo       # pnpm
npm install @sgx4u/geo    # npm
yarn add @sgx4u/geo       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    encodeGeohash,
    getDistance,
    isPointInPolygon,
    sortByDistance,
} from "@sgx4u/geo";

const london = { latitude: 51.5007, longitude: -0.1246 };
const paris = { latitude: 48.8584, longitude: 2.2945 };

const distance = getDistance({ from: london, to: paris, unit: "kilometer" });
// about 340.5

new Intl.NumberFormat("en-GB", {
    style: "unit",
    unit: "kilometer",
    maximumFractionDigits: 1,
}).format(distance);
// "340.5 km"

encodeGeohash({ coordinate: paris, length: 7 });
// "u09tunq"

const shops = [
    { name: "Paris", at: paris },
    { name: "London", at: london },
];

sortByDistance({
    items: shops,
    coordinate: { latitude: 51.4545, longitude: -0.9781 },
    getCoordinate: (shop) => shop.at,
    maximumDistance: 100,
    unit: "kilometer",
}).map(({ item }) => item.name);
// ["London"]

isPointInPolygon({
    coordinate: paris,
    polygon: [
        { latitude: 48, longitude: 2 },
        { latitude: 49, longitude: 2 },
        { latitude: 49, longitude: 3 },
    ],
});
// true
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Named fields.** A place is `{ latitude, longitude }` in degrees. Longitude comes first only inside GeoJSON.
- **Meters.** Distances are meters unless you give a `unit`: `"kilometer"`, `"mile"`, `"nautical-mile"`, `"foot"` or `"yard"`. Areas are square meters.
- **Unit names.** They are the names `Intl.NumberFormat` uses with `style: "unit"`, so a unit goes straight into it. `Intl` has no nautical mile, so write that label yourself.
- **A sphere by default.** The earth has the mean radius 6,371,008.8 m. `getDistance` and `getPathLength` take `accurate: true` to measure on the WGS 84 ellipsoid.
- **The antimeridian.** A box that crosses it has `west` greater than `east`. A longitude outside -180 to 180 is wrapped, except in a box and where outside data is checked or read.
- **Clear errors.** A latitude outside -90 to 90, a coordinate or box side that is not a finite number, or a negative radius throws a `RangeError` that names the function and the argument.
- **Text from outside.** A reader of text or GeoJSON gives `undefined` for input it cannot read.
- **Nothing is mutated.**

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/FUNCTIONS.md) lists all 36 in one table; `pnpm functions` writes it and these lines.

<h3 id="coordinates">Coordinates</h3>

Check, read and write a place.

- [`isValidCoordinate`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/is-valid-coordinate/is-valid-coordinate.ts) — Checks that a value from outside is a coordinate: an object with a latitude from -90 to 90 and a longitude from -180 to 180.
- [`parseCoordinate`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/parse-coordinate/parse-coordinate.ts) — Reads a coordinate typed or pasted as text, in decimal degrees or in degrees, minutes and seconds.
- [`formatCoordinate`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/format-coordinate/format-coordinate.ts) — Writes a coordinate as text, latitude first, such as `48.858400, 2.294500` or `48°51′30.2″N, 2°17′40.2″E`.

<h3 id="distance">Distance and direction</h3>

How far apart two places are and which way one lies from the other.

- [`getDistance`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-distance/get-distance.ts) — Measures the shortest distance between two places over the surface of the earth.
- [`getBearing`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-bearing/get-bearing.ts) — Gives the compass direction to set out in from one place to reach another by the shortest way.
- [`getCompassDirection`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-compass-direction/get-compass-direction.ts) — Names the compass direction nearest to a bearing, such as `NNE`.
- [`getDestinationPoint`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-destination-point/get-destination-point.ts) — Gives the place reached by setting out on a bearing and following the great circle for a distance.
- [`getMidpoint`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-midpoint/get-midpoint.ts) — Gives the place halfway along the great circle between two places.
- [`getIntermediatePoint`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-intermediate-point/get-intermediate-point.ts) — Gives the place a share of the way along the great circle from one place to another, as for a marker that moves between them.

<h3 id="paths">Paths</h3>

Work with a route or a recorded track.

- [`getPathLength`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-path-length/get-path-length.ts) — Adds up the distances between the points of a path, such as a recorded run.
- [`getPointAlongPath`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-point-along-path/get-point-along-path.ts) — Gives the place at a distance from the start of a path, with the direction of travel there.
- [`getNearestPointOnPath`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-nearest-point-on-path/get-nearest-point-on-path.ts) — Finds the place on a path nearest to a given place, how far off it is and how far along the path it lies.
- [`simplifyPath`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/simplify-path/simplify-path.ts) — Removes the points of a path that change its shape by less than a tolerance, by the Douglas-Peucker method.

<h3 id="areas">Areas</h3>

Boxes, centres and polygons.

- [`getBoundingBox`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-bounding-box/get-bounding-box.ts) — Gives the smallest box of latitudes and longitudes that holds every place, as for fitting a map to its markers.
- [`getBoundingBoxAround`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-bounding-box-around/get-bounding-box-around.ts) — Gives the smallest box that holds a circle on the earth, as a first filter for a "within this radius" query.
- [`isInBoundingBox`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/is-in-bounding-box/is-in-bounding-box.ts) — Tells whether a place is inside a box, its edges included.
- [`expandBoundingBox`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/expand-bounding-box/expand-bounding-box.ts) — Grows a box so that it holds every place within a distance of it, as for a margin round a map view.
- [`doBoundingBoxesIntersect`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/do-bounding-boxes-intersect/do-bounding-boxes-intersect.ts) — Tells whether two boxes share a place, so that an area, a tile or a route can be seen in a map view.
- [`getCenter`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-center/get-center.ts) — Gives the centre of some places: the mean of their directions from the middle of the earth.
- [`getPolygonArea`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-polygon-area/get-polygon-area.ts) — Gives the area of a polygon on the surface of the earth, in square meters.
- [`isPointInPolygon`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/is-point-in-polygon/is-point-in-polygon.ts) — Tells whether a place is inside a polygon, such as a delivery zone.

<h3 id="search">Search</h3>

Find and group records by where they are.

- [`findNearest`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/find-nearest/find-nearest.ts) — Finds the item nearest to a place, with its distance.
- [`sortByDistance`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/sort-by-distance/sort-by-distance.ts) — Orders items by their distance from a place, nearest first, and gives each with its distance.
- [`clusterCoordinates`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/cluster-coordinates/cluster-coordinates.ts) — Groups nearby items by a grid on the screen, so a map can show one marker with a count instead of many on top of each other.

<h3 id="geohash">Geohash</h3>

Store a place as text and query it in any database.

- [`encodeGeohash`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/encode-geohash/encode-geohash.ts) — Writes a place as a geohash, a short text where nearby places usually share their first characters.
- [`decodeGeohash`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/decode-geohash/decode-geohash.ts) — Reads a geohash as the middle and the box of its cell.
- [`getGeohashNeighbors`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-geohash-neighbors/get-geohash-neighbors.ts) — Gives the eight geohashes around a geohash, of the same length.
- [`getGeohashRanges`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/get-geohash-ranges/get-geohash-ranges.ts) — Gives the ranges of geohash text to query so that a circle is covered, for a "near me" search in a database that only has a sorted index.

<h3 id="formats">Formats and maps</h3>

Polylines, GeoJSON, map tiles and map links.

- [`encodePolyline`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/encode-polyline/encode-polyline.ts) — Writes a path in the encoded polyline format of Google Maps, a short text for storing or sending a route.
- [`decodePolyline`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/decode-polyline/decode-polyline.ts) — Reads the path of an encoded polyline, as a directions service sends it.
- [`toGeoJsonPolygon`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/to-geo-json-polygon/to-geo-json-polygon.ts) — Writes a polygon as a GeoJSON geometry that follows RFC 7946.
- [`toGeoJsonFeatureCollection`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/to-geo-json-feature-collection/to-geo-json-feature-collection.ts) — Writes records as a GeoJSON `FeatureCollection` of points, the form map libraries such as MapLibre, Mapbox, Leaflet and Google Maps load.
- [`fromGeoJsonGeometry`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/from-geo-json-geometry/from-geo-json-geometry.ts) — Reads a GeoJSON `Point`, `LineString`, `Polygon` or `MultiPolygon` into `{ latitude, longitude }` coordinates.
- [`coordinateToTile`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/coordinate-to-tile/coordinate-to-tile.ts) — Gives the Web Mercator map tile that holds a place, the numbering of OpenStreetMap and Google Maps.
- [`tileToBoundingBox`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/tile-to-bounding-box/tile-to-bounding-box.ts) — Gives the box of latitudes and longitudes a Web Mercator map tile covers.
- [`createMapLink`](https://github.com/sgx4u/toolkit/blob/release/geo/v1/packages/geo/src/create-map-link/create-map-link.ts) — Writes the web address that opens a place in Google Maps, Apple Maps or OpenStreetMap, for an "Open in Maps" or "Get directions" button.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
