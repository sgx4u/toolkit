export type ParameterDecoratorType = (
    target: object,
    key: string | symbol | undefined,
    index: number,
) => void;
