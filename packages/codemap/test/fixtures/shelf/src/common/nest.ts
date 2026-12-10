// Stand-ins for the NestJS decorators, so the fixture needs no Nest install.
// They do nothing at runtime. tsconfig.json maps `@nestjs/common` to this
// file, so the fixture imports them exactly as a Nest app does.

type ClassDecoratorType = (
    target: abstract new (...args: never[]) => unknown,
) => void;
type MethodDecoratorType = (
    target: object,
    key: string | symbol,
    descriptor: PropertyDescriptor,
) => void;
type ParameterDecoratorType = (
    target: object,
    key: string | symbol | undefined,
    index: number,
) => void;

export interface ModuleOptions {
    controllers?: unknown[];
    providers?: unknown[];
    imports?: unknown[];
    exports?: unknown[];
}

export function Module(_options: ModuleOptions): ClassDecoratorType {
    return () => undefined;
}

export function Controller(_path?: string): ClassDecoratorType {
    return () => undefined;
}

export function Injectable(): ClassDecoratorType {
    return () => undefined;
}

export function Get(_path?: string): MethodDecoratorType {
    return () => undefined;
}

export function Post(_path?: string): MethodDecoratorType {
    return () => undefined;
}

export function Patch(_path?: string): MethodDecoratorType {
    return () => undefined;
}

export function Delete(_path?: string): MethodDecoratorType {
    return () => undefined;
}

export function HttpCode(_status: number): MethodDecoratorType {
    return () => undefined;
}

export function Body(): ParameterDecoratorType {
    return () => undefined;
}

export function Param(_name: string): ParameterDecoratorType {
    return () => undefined;
}

export function Query(): ParameterDecoratorType {
    return () => undefined;
}
