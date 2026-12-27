import { describe, expect, it } from "vitest";
import { matchCsvHeader } from "./match-csv-header.js";

describe("matchCsvHeader", () => {
    const columns = [
        { name: "firstName", aliases: ["given name"], isRequired: true },
        { name: "email", aliases: ["mail", "first_name", ""] },
        { name: "phone" },
    ];

    it("ignores case, spaces, _ and - and reads aliases", () => {
        expect(
            matchCsvHeader({
                header: ["\uFEFF MAIL ", "Given-Name", "", "first name"],
                columns,
            }),
        ).toEqual({
            indexes: { email: 0, firstName: 1 },
            missing: [],
            unknown: [{ header: "", index: 2 }],
            duplicates: [{ header: "first name", index: 3, name: "firstName" }],
        });
    });

    it("lists only required columns as missing", () => {
        expect(matchCsvHeader({ header: [], columns }).missing).toEqual([
            "firstName",
        ]);
    });
});
