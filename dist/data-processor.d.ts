import { z } from 'zod';
import { Observable } from 'rxjs';
export interface DataProcessor<T, U = T, V = U> {
    input: T;
    intermediate: U;
    output: V;
    transform: (input: T) => U;
    validate: (intermediate: U) => V;
    process: (input: T) => Promise<V>;
}
export type SchemaValidation<T> = T extends string ? z.ZodString : T extends number ? z.ZodNumber : T extends boolean ? z.ZodBoolean : T extends Date ? z.ZodDate : T extends Array<infer U> ? z.ZodArray<SchemaValidation<U>> : T extends Record<string, any> ? z.ZodObject<{
    [K in keyof T]: SchemaValidation<T[K]>;
}> : z.ZodUnknown;
export type ObservableMap<T extends Record<string, any>> = {
    [K in keyof T]: Observable<T[K]>;
};
export type CombinedObservable<T extends Record<string, any>> = Observable<{
    [K in keyof T]: T[K];
}>;
export type TransformationPipeline<T, Steps extends readonly any[]> = Steps extends readonly [
    infer First,
    ...infer Rest
] ? First extends (input: T) => infer Output ? Rest extends readonly any[] ? TransformationPipeline<Output, Rest> : Output : never : T;
export declare class ComplexDataProcessor<TInput extends Record<string, any>, TOutput = TInput> implements DataProcessor<TInput, Partial<TInput>, TOutput> {
    transform: (input: TInput) => Partial<TInput>;
    validate: (intermediate: Partial<TInput>) => TOutput;
    input: TInput;
    intermediate: Partial<TInput>;
    output: TOutput;
    private readonly inputSubject;
    private readonly outputSubject;
    private readonly errorSubject;
    readonly input$: Observable<TInput>;
    readonly output$: Observable<TOutput>;
    readonly error$: Observable<Error>;
    constructor(transform: (input: TInput) => Partial<TInput>, validate: (intermediate: Partial<TInput>) => TOutput);
    private setupPipeline;
    process(input: TInput): Promise<TOutput>;
    private simulateComplexProcessing;
    private processNestedObject;
    private processArray;
    private processPrimitive;
    createSchema<T extends Record<string, any>>(data: T): z.ZodObject<{
        [K in keyof T]: SchemaValidation<T[K]>;
    }>;
    private inferZodType;
    createTransformationPipeline<TSteps extends readonly Function[]>(...steps: TSteps): (input: TInput) => TransformationPipeline<TInput, TSteps>;
}
export declare function createComplexDataProcessor<TInput extends Record<string, any> = Record<string, any>, TOutput = TInput>(transform?: (input: TInput) => Partial<TInput>, validate?: (intermediate: Partial<TInput>) => TOutput): ComplexDataProcessor<TInput, TOutput>;
export type ProcessorResult<T> = T extends ComplexDataProcessor<infer Input, infer Output> ? {
    input: Input;
    output: Output;
} : never;
export type ProcessorChain<T extends readonly ComplexDataProcessor<any, any>[]> = T extends readonly [
    ComplexDataProcessor<infer Input, infer Inter>,
    ...infer Rest
] ? Rest extends readonly ComplexDataProcessor<any, any>[] ? [ComplexDataProcessor<Input, Inter>, ...ProcessorChain<Rest>] : [ComplexDataProcessor<Input, Inter>] : [];
export interface ProcessorRegistry<T extends Record<string, ComplexDataProcessor<any, any>>> {
    processors: T;
    get<K extends keyof T>(key: K): T[K];
    chain<K extends keyof T>(keys: K[]): ProcessorChain<T[K][]>;
}
//# sourceMappingURL=data-processor.d.ts.map