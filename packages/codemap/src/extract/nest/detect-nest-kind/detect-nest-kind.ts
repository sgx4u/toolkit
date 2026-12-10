import type { ClassDeclaration } from "ts-morph";
import type { NestKindType } from "../../extract-file-facts/extract-file-facts.type.js";
import { readNestDecoratorName } from "../read-nest-decorator/read-nest-decorator.js";

/**
 * The Nest kind of a class: `nest-module` for `@Module()`, `nest-controller`
 * for `@Controller()`, `nest-provider` for `@Injectable()`, and `nest-dto`
 * for an undecorated-by-Nest class a route takes through `@Body()`,
 * `@Query()` or `@Param()`. Any other class has none.
 *
 * Only decorators imported from `@nestjs/common` count, so a class is never
 * given a Nest kind for a decorator of the same name from elsewhere.
 *
 * @param options - The class, its node id, and the ids `findNestDtoIds` found.
 * @returns The Nest kind, or `undefined`.
 */
export function detectNestKind(options: {
    declaration: ClassDeclaration;
    id: string;
    nestDtoIds?: ReadonlySet<string> | undefined;
}): NestKindType | undefined {
    const { declaration, id, nestDtoIds } = options;
    const names = new Set(
        declaration.getDecorators().map(readNestDecoratorName),
    );
    if (names.has("Module")) {
        return "nest-module";
    }
    if (names.has("Controller")) {
        return "nest-controller";
    }
    if (names.has("Injectable")) {
        return "nest-provider";
    }
    return nestDtoIds?.has(id) === true ? "nest-dto" : undefined;
}
