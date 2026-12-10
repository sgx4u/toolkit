import { Controller, Get, Param } from "@nestjs/common";

/** Answers status checks; it has no route prefix. */
@Controller()
export class StatusController {
    @Get(":id")
    show(@Param("id") id: string): { id: string; status: "ok" } {
        return { id, status: "ok" };
    }
}
