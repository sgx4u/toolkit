import type { SourceFile } from "ts-morph";
import { readNestDecoratorName } from "../read-nest-decorator/read-nest-decorator.js";
import { resolveClassId } from "../resolve-class-id/resolve-class-id.js";

/** Parameter decorators whose parameter type is a DTO. */
const DTO_PARAMETER_DECORATORS = new Set(["Body", "Query", "Param"]);

/**
 * The ids of every DTO class: a class on the map that a Nest controller
 * method takes as the type (or array element type) of a `@Body()`,
 * `@Query()` or `@Param()` parameter.
 *
 * A DTO is known only from the controllers that use it, which may be in
 * other files, so `update` runs this over every file before extracting.
 * An interface or type alias used the same way is not a DTO: Nest cannot
 * validate it at run time.
 *
 * @param options - The absolute root, every source file, and optionally every listed source path.
 * @returns The DTO class ids.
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
                    const type = parameter.getType();
                    const id = resolveClassId({
                        root,
                        symbol: (
                            type.getArrayElementType() ?? type
                        ).getSymbol(),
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
