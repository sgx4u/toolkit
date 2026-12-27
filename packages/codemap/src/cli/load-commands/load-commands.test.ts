import { expect, it } from "vitest";
import * as commands from "./load-commands.js";

it("loads the commands that read source files", () => {
    expect(Object.keys(commands).sort()).toEqual([
        "runAckCommand",
        "runBuildCommand",
        "runCheckCommand",
        "runImpactCommand",
        "runOutlineCommand",
        "runShowCommand",
        "runUpdateCommand",
    ]);
});
