import { windowsTimeZonesText } from "../data/windows-time-zones.data.js";

let windowsZones: ReadonlyMap<string, string> | undefined;

/** Looks up the IANA zone of a Windows zone name. The table is read on the first call. */
export function findWindowsTimeZone(name: string): string | undefined {
    windowsZones ??= new Map(
        windowsTimeZonesText
            .split("\n")
            .map((line) => line.split("=") as [string, string]),
    );

    return windowsZones.get(name);
}
