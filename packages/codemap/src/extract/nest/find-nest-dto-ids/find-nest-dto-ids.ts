import type { SourceFile } from "ts-morph";
import { readNestDecoratorName } from "../read-nest-decorator/read-nest-decorator.js";
import { resolveClassId } from "../resolve-class-id/resolve-class-id.js";

/** Parameter decorators whose parameter type is a DTO. */
const DTO_PARAMETER_DECORATORS = new Set(["Body", "Query", "Param"]);

/**
 * The ids of every DTO class: a class on the map that a Nest controller method
 * takes as the type (or array element type) of a `@Body()`, `@Query()` or
 * `@Param()` parameter.
 */
export function findNestDtoIds(options: {
    root: string;
    sourceFiles: readonly SourceFile[];
    sourcePaths?: ReadonlySet<string> | undefined;
}): Set<string> {
    const { root, sourceFiles, sourcePaths } = options;
    const dtoIds = new Set<string>();

    for (const sourceFile of sourceFiles) {
        for (const declaration of sourceFile.getClasses()) {
            const isController = declaration
                .getDecorators()
                .some(
                    (decorator) =>
                        readNestDecoratorName(decorator) === "Controller",
                );
            if (!isController) {
                continue;
            }

            for (const method of declaration.getMethods()) {
                for (const parameter of method.getParameters()) {
                    const isDtoParameter = parameter
                        .getDecorators()
                        .some((decorator) =>
                            DTO_PARAMETER_DECORATORS.has(
                                readNestDecoratorName(decorator) ?? "",
                            ),
                        );
                    if (!isDtoParameter) {
                        continue;
                    }

                    // An optional or nullable type has no symbol of its own.
                    const type = parameter.getType().getNonNullableType();
                    // The index type is the element of a `readonly` array.
                    const element =
                        type.getArrayElementType() ??
                        type.getNumberIndexType() ??
                        type;
                    const id = resolveClassId({
                        root,
                        symbol: element.getNonNullableType().getSymbol(),
                        sourcePaths,
                    });
                    if (id !== undefined) {
                        dtoIds.add(id);
                    }
                }
            }
        }
    }

    return dtoIds;
}
