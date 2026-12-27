import { readCoordinate } from "../utils/assert.util.js";
import type { CreateMapLinkArgumentsType } from "./create-map-link.type.js";

/** What a provider needs to write one link. */
type LinkType = {
    latitude: string;
    longitude: string;
    label: string | undefined;
    isDirections: boolean;
};

/** How each provider writes its links. */
const linkWriters: Record<
    CreateMapLinkArgumentsType["provider"],
    (link: LinkType) => string
> = {
    google: writeGoogleLink,
    apple: writeAppleLink,
    openStreetMap: writeOpenStreetMapLink,
};

/**
 * Writes the web address that opens a place in Google Maps, Apple Maps or
 * OpenStreetMap, for an "Open in Maps" or "Get directions" button.
 *
 * Coordinates are written with up to 7 decimal places.
 *
 * @throws {RangeError} When the place is not a coordinate.
 * @example
 * createMapLink({ provider: "google", coordinate: { latitude: 48.8584, longitude: 2.2945 } }) // "https://www.google.com/maps/search/?api=1&query=48.8584%2C2.2945"
 * createMapLink({ provider: "apple", coordinate: { latitude: 48.8584, longitude: 2.2945 }, label: "Eiffel Tower" }) // "https://maps.apple.com/?ll=48.8584%2C2.2945&q=Eiffel+Tower"
 * @see {@link formatCoordinate} Writes the place as text.
 */
export function createMapLink({
    provider,
    coordinate,
    label,
    mode = "show",
}: CreateMapLinkArgumentsType): string {
    const { latitude, longitude } = readCoordinate(coordinate, {
        functionName: "createMapLink",
        argument: "coordinate",
    });

    return linkWriters[provider]({
        latitude: writeDegrees(latitude),
        longitude: writeDegrees(longitude),
        label,
        isDirections: mode === "directions",
    });
}

/** Writes degrees with up to 7 decimals, never in exponent form. */
function writeDegrees(degrees: number): string {
    const text = degrees.toFixed(7).replace(/0+$/, "").replace(/\.$/, "");

    return text === "-0" ? "0" : text;
}

/** A Google Maps URL, which has no place for a label. */
function writeGoogleLink({
    latitude,
    longitude,
    isDirections,
}: LinkType): string {
    const place = `${latitude},${longitude}`;
    const api = "1";

    return isDirections
        ? `https://www.google.com/maps/dir/?${new URLSearchParams({ api, destination: place }).toString()}`
        : `https://www.google.com/maps/search/?${new URLSearchParams({ api, query: place }).toString()}`;
}

/** An Apple Maps link, where `q` names the marker at `ll`. */
function writeAppleLink({
    latitude,
    longitude,
    label,
    isDirections,
}: LinkType): string {
    const place = `${latitude},${longitude}`;
    const query: Record<string, string> = isDirections
        ? { daddr: place }
        : { ll: place, q: label || place };

    return `https://maps.apple.com/?${new URLSearchParams(query).toString()}`;
}

/** An OpenStreetMap link: a marker, or the directions page. */
function writeOpenStreetMapLink({
    latitude,
    longitude,
    isDirections,
}: LinkType): string {
    const query: Record<string, string> = isDirections
        ? { to: `${latitude},${longitude}` }
        : { mlat: latitude, mlon: longitude };
    const path = isDirections ? "directions" : "";
    const view = isDirections ? "" : `#map=16/${latitude}/${longitude}`;

    return `https://www.openstreetmap.org/${path}?${new URLSearchParams(query).toString()}${view}`;
}
