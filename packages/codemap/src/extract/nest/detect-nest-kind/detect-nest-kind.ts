import type { ClassDeclaration } from "ts-morph";
import type { NestKindType } from "../../extract-file-facts/extract-file-facts.type.js";
import { readNestDecoratorName } from "../read-nest-decorator/read-nest-decorator.js";

/**
 * The Nest kind of a class: `nest-module` for `@Module()`, `nest-controller`
 * for `@Controller()`, `nest-provider` for `@Injectable()`, and `nest-dto` for
 * an undecorated-by-Nest class a route takes through `@Body()`, `@Query()` or
 * `@Param()`.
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
