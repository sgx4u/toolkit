import { describe, expect, it } from "vitest";
import { createMapLink } from "./create-map-link.js";

const coordinate = { latitude: -33.8568, longitude: 151.2153 };

describe("createMapLink", () => {
    it.each([
        [
            "google",
            "show",
            "https://www.google.com/maps/search/?api=1&query=-33.8568%2C151.2153",
        ],
        [
            "google",
            "directions",
            "https://www.google.com/maps/dir/?api=1&destination=-33.8568%2C151.2153",
        ],
        [
            "apple",
            "show",
            "https://maps.apple.com/?ll=-33.8568%2C151.2153&q=A+%26+B",
        ],
        [
            "apple",
            "directions",
            "https://maps.apple.com/?daddr=-33.8568%2C151.2153",
        ],
        [
            "openStreetMap",
            "show",
            "https://www.openstreetmap.org/?mlat=-33.8568&mlon=151.2153#map=16/-33.8568/151.2153",
        ],
        [
            "openStreetMap",
            "directions",
            "https://www.openstreetmap.org/directions?to=-33.8568%2C151.2153",
        ],
    ] as const)("writes a %s link to %s", (provider, mode, link) => {
        expect(
            createMapLink({ provider, coordinate, label: "A & B", mode }),
        ).toBe(link);
    });

    it("writes tiny, whole and wrapped values plainly", () => {
        expect(
            createMapLink({
                provider: "apple",
                coordinate: { latitude: -1e-9, longitude: 190 },
            }),
        ).toBe("https://maps.apple.com/?ll=0%2C-170&q=0%2C-170");
        expect(
            createMapLink({
                provider: "google",
                coordinate: { latitude: 90, longitude: 1e-7 },
            }),
        ).toContain("query=90%2C0.0000001");
    });

    it("refuses a bad coordinate", () => {
        expect(() =>
            createMapLink({
                provider: "apple",
                coordinate: { latitude: 91, longitude: 0 },
            }),
        ).toThrow("createMapLink: coordinate.latitude");
    });
});
