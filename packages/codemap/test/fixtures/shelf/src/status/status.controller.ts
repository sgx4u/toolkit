import { Controller, Get, Param } from "@nestjs/common";

/** Answers status checks; it has no route prefix. */
@Controller()
export class StatusController {
    @Get(":id")
    show(@Param("id") id: string): string {
        return `ok ${id}`;
    }
}
