import { describe, expect, it } from "vitest";
import { windowsTimeZonesText } from "../data/windows-time-zones.data.js";
import { isValidTimeZone } from "../is-valid-time-zone/is-valid-time-zone.js";
import { getTimeZoneOfWindowsName } from "./get-time-zone-of-windows-name.js";

describe("getTimeZoneOfWindowsName", () => {
    it.each([
        ["India Standard Time", "Asia/Calcutta"],
        ["Eastern Standard Time", "America/New_York"],
        ["W. Europe Standard Time", "Europe/Berlin"],
        ["UTC", "Etc/UTC"],
    ])("maps %s", (name, zone) => {
        expect(getTimeZoneOfWindowsName(name)).toBe(zone);
    });

    it.each(["", "Asia/Kolkata", "india standard time", "toString"])(
        "returns undefined for %j",
        (name) => {
            expect(getTimeZoneOfWindowsName(name)).toBeUndefined();
        },
    );

    it("gives a zone the runtime accepts for every name of the table", () => {
        for (const line of windowsTimeZonesText.split("\n")) {
            const [name] = line.split("=") as [string];
            const zone = getTimeZoneOfWindowsName(name);
            expect(isValidTimeZone(zone as string), name).toBe(true);
        }
    });
});
