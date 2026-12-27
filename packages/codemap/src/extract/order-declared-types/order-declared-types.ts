import type { Project } from "ts-morph";
import { ts } from "ts-morph";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { isInNodeModules } from "../../utils/is-in-node-modules.util.js";

/**
 * Makes the type checker meet the project's own classes and interfaces, then
 * its type aliases, in the order of their file paths. It numbers each type when
 * it first meets it, and the numbers decide which of two look-alike types an
 * inferred return keeps, and which class a call on a union of classes goes to.
 * Without this, an unrelated file could change either.
 */
export function orderDeclaredTypes(project: Project): void {
    const program = project.getProgram().compilerObject;
    const checker = program.getTypeChecker();
    const statements = program
        .getSourceFiles()
        .filter(({ fileName }) => !isInNodeModules(fileName))
        .sort((left, right) => compareCodeUnits(left.fileName, right.fileName))
        .flatMap((sourceFile) => [...sourceFile.statements]);

    // An alias resolves the types it names, so it comes after they have numbers.
    const groups = [
        statements.filter(
            (statement) =>
                ts.isClassDeclaration(statement) ||
                ts.isInterfaceDeclaration(statement),
        ),
        statements.filter((statement) => ts.isTypeAliasDeclaration(statement)),
    ];
    for (const declaration of groups.flat()) {
        const { name } = declaration as ts.DeclarationStatement;
        const symbol =
            name === undefined ? undefined : checker.getSymbolAtLocation(name);
        if (symbol !== undefined) {
            checker.getDeclaredTypeOfSymbol(symbol);
        }
    }
}
