export interface TypeValidator<T = any> {
    validate(value: unknown): value is T;
    parse(value: unknown): T;
    safeParse(value: unknown): {
        success: true;
        data: T;
    } | {
        success: false;
        error: string;
    };
}
export type RuntimeType<T> = T extends string ? 'string' : T extends number ? 'number' : T extends boolean ? 'boolean' : T extends Date ? 'date' : T extends Array<infer U> ? {
    type: 'array';
    element: RuntimeType<U>;
} : T extends Record<string, any> ? {
    type: 'object';
    properties: {
        [K in keyof T]: RuntimeType<T[K]>;
    };
} : T extends null ? 'null' : T extends undefined ? 'undefined' : 'unknown';
export interface ValidationSchema<T> {
    type: RuntimeType<T>;
    required?: boolean;
    nullable?: boolean;
    default?: T;
    constraints?: ValidationConstraints<T>;
    transform?: (value: any) => T;
    custom?: (value: T) => boolean | string;
}
export interface ValidationConstraints<T> {
    min?: T extends number ? number : T extends string ? number : never;
    max?: T extends number ? number : T extends string ? number : never;
    pattern?: T extends string ? RegExp : never;
    enum?: T extends string | number ? T[] : never;
    length?: T extends string | any[] ? number : never;
    minLength?: T extends string | any[] ? number : never;
    maxLength?: T extends string | any[] ? number : never;
}
export type ValidationResult<T> = {
    success: true;
    data: T;
    warnings?: string[];
} | {
    success: false;
    error: string;
    path?: string[];
};
export type ValidationMap<T extends Record<string, any>> = {
    [K in keyof T]: ValidationSchema<T[K]>;
};
export declare class ComplexTypeValidator<T> implements TypeValidator<T> {
    private schema;
    constructor(schema: ValidationSchema<T>);
    validate(value: unknown): value is T;
    parse(value: unknown): T;
    safeParse(value: unknown): ValidationResult<T>;
    private validateInternal;
    private validateType;
    private validateConstraints;
}
export declare class TypeRegistry<TTypes extends Record<string, any> = Record<string, any>> {
    private validators;
    private schemas;
    register<K extends keyof TTypes>(name: K, schema: ValidationSchema<TTypes[K]>): void;
    validate<K extends keyof TTypes>(name: K, value: unknown): value is TTypes[K];
    parse<K extends keyof TTypes>(name: K, value: unknown): TTypes[K];
    safeParse<K extends keyof TTypes>(name: K, value: unknown): ValidationResult<TTypes[K]>;
    getSchema<K extends keyof TTypes>(name: K): ValidationSchema<TTypes[K]> | undefined;
    createCompositeValidator<TComposite extends Partial<TTypes>>(composition: {
        [K in keyof TComposite]: keyof TTypes;
    }): ComplexTypeValidator<TComposite>;
}
export declare function initializeTypeChecker(): {
    registry: TypeRegistry;
    createValidator: <T>(schema: ValidationSchema<T>) => ComplexTypeValidator<T>;
    validate: <T>(schema: ValidationSchema<T>, value: unknown) => ValidationResult<T>;
};
export declare function createStringSchema(constraints?: ValidationConstraints<string>): ValidationSchema<string>;
export declare function createNumberSchema(constraints?: ValidationConstraints<number>): ValidationSchema<number>;
export declare function createArraySchema<T>(elementSchema: ValidationSchema<T>): ValidationSchema<T[]>;
export declare function createObjectSchema<T extends Record<string, any>>(properties: ValidationMap<T>): ValidationSchema<T>;
//# sourceMappingURL=type-checker.d.ts.map