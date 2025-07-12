// Complex runtime type checking system with advanced TypeScript patterns

// Complex type validation interfaces
export interface TypeValidator<T = any> {
  validate(value: unknown): value is T;
  parse(value: unknown): T;
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: string };
}

// Complex runtime type construction
export type RuntimeType<T> = T extends string
  ? 'string'
  : T extends number
  ? 'number'
  : T extends boolean
  ? 'boolean'
  : T extends Date
  ? 'date'
  : T extends Array<infer U>
  ? { type: 'array'; element: RuntimeType<U> }
  : T extends Record<string, any>
  ? { type: 'object'; properties: { [K in keyof T]: RuntimeType<T[K]> } }
  : T extends null
  ? 'null'
  : T extends undefined
  ? 'undefined'
  : 'unknown';

// Complex validation schema types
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

// Complex conditional validation types
export type ValidationResult<T> = 
  | { success: true; data: T; warnings?: string[] }
  | { success: false; error: string; path?: string[] };

export type ValidationMap<T extends Record<string, any>> = {
  [K in keyof T]: ValidationSchema<T[K]>;
};

// Complex recursive validator
export class ComplexTypeValidator<T> implements TypeValidator<T> {
  constructor(private schema: ValidationSchema<T>) {}

  public validate(value: unknown): value is T {
    return this.safeParse(value).success;
  }

  public parse(value: unknown): T {
    const result = this.safeParse(value);
    if (!result.success) {
      throw new Error(result.error);
    }
    return result.data;
  }

  public safeParse(value: unknown): ValidationResult<T> {
    try {
      return this.validateInternal(value, []);
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  private validateInternal(value: unknown, path: string[]): ValidationResult<T> {
    const { type, required = true, nullable = false, default: defaultValue, constraints, transform, custom } = this.schema;

    // Handle null/undefined
    if (value === null) {
      if (nullable) return { success: true, data: value as T };
      if (defaultValue !== undefined) return { success: true, data: defaultValue };
      return { success: false, error: `Value cannot be null`, path };
    }

    if (value === undefined) {
      if (!required) return { success: true, data: value as T };
      if (defaultValue !== undefined) return { success: true, data: defaultValue };
      return { success: false, error: `Value is required`, path };
    }

    // Transform if needed
    let processedValue = transform ? transform(value) : value;

    // Type-specific validation
    const typeValidation = this.validateType(processedValue, type, path);
    if (!typeValidation.success) return typeValidation;

    processedValue = typeValidation.data;

    // Constraints validation
    if (constraints) {
      const constraintValidation = this.validateConstraints(processedValue, constraints, path);
      if (!constraintValidation.success) return constraintValidation;
    }

    // Custom validation
    if (custom) {
      const customResult = custom(processedValue as T);
      if (customResult !== true) {
        return {
          success: false,
          error: typeof customResult === 'string' ? customResult : 'Custom validation failed',
          path
        };
      }
    }

    return { success: true, data: processedValue as T };
  }

  private validateType(value: unknown, type: RuntimeType<T>, path: string[]): ValidationResult<any> {
    if (typeof type === 'string') {
      switch (type) {
        case 'string':
          if (typeof value !== 'string') {
            return { success: false, error: `Expected string, got ${typeof value}`, path };
          }
          return { success: true, data: value };

        case 'number':
          if (typeof value !== 'number' || isNaN(value)) {
            return { success: false, error: `Expected number, got ${typeof value}`, path };
          }
          return { success: true, data: value };

        case 'boolean':
          if (typeof value !== 'boolean') {
            return { success: false, error: `Expected boolean, got ${typeof value}`, path };
          }
          return { success: true, data: value };

        case 'date':
          if (!(value instanceof Date) || isNaN(value.getTime())) {
            return { success: false, error: `Expected valid Date, got ${typeof value}`, path };
          }
          return { success: true, data: value };

        case 'null':
          if (value !== null) {
            return { success: false, error: `Expected null, got ${typeof value}`, path };
          }
          return { success: true, data: value };

        case 'undefined':
          if (value !== undefined) {
            return { success: false, error: `Expected undefined, got ${typeof value}`, path };
          }
          return { success: true, data: value };

        default:
          return { success: true, data: value };
      }
    }

    if (typeof type === 'object') {
      if (type.type === 'array') {
        if (!Array.isArray(value)) {
          return { success: false, error: `Expected array, got ${typeof value}`, path };
        }

        const validatedArray = [];
        for (let i = 0; i < value.length; i++) {
          const elementValidator = new ComplexTypeValidator({ type: type.element } as any);
          const elementResult = elementValidator.safeParse(value[i]);
          if (!elementResult.success) {
            return {
              success: false,
              error: elementResult.error,
              path: [...path, i.toString()]
            };
          }
          validatedArray.push(elementResult.data);
        }

        return { success: true, data: validatedArray };
      }

      if (type.type === 'object') {
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          return { success: false, error: `Expected object, got ${typeof value}`, path };
        }

        const validatedObject: any = {};
        const properties = type.properties as Record<string, any>;

        for (const [key, propType] of Object.entries(properties)) {
          const propValidator = new ComplexTypeValidator({ type: propType } as any);
          const propResult = propValidator.safeParse((value as any)[key]);
          if (!propResult.success) {
            return {
              success: false,
              error: propResult.error,
              path: [...path, key]
            };
          }
          validatedObject[key] = propResult.data;
        }

        return { success: true, data: validatedObject };
      }
    }

    return { success: true, data: value };
  }

  private validateConstraints<U>(
    value: U,
    constraints: ValidationConstraints<U>,
    path: string[]
  ): ValidationResult<U> {
    const { min, max, pattern, enum: enumValues, length, minLength, maxLength } = constraints;

    if (typeof value === 'number') {
      if (min !== undefined && value < (min as number)) {
        return { success: false, error: `Value ${value} is less than minimum ${min}`, path };
      }
      if (max !== undefined && value > (max as number)) {
        return { success: false, error: `Value ${value} is greater than maximum ${max}`, path };
      }
    }

    if (typeof value === 'string') {
      if (pattern && !pattern.test(value)) {
        return { success: false, error: `Value does not match pattern ${pattern}`, path };
      }
      if (minLength !== undefined && value.length < minLength) {
        return { success: false, error: `String length ${value.length} is less than minimum ${minLength}`, path };
      }
      if (maxLength !== undefined && value.length > maxLength) {
        return { success: false, error: `String length ${value.length} is greater than maximum ${maxLength}`, path };
      }
      if (length !== undefined && value.length !== length) {
        return { success: false, error: `String length ${value.length} does not equal required length ${length}`, path };
      }
    }

    if (Array.isArray(value)) {
      if (minLength !== undefined && value.length < minLength) {
        return { success: false, error: `Array length ${value.length} is less than minimum ${minLength}`, path };
      }
      if (maxLength !== undefined && value.length > maxLength) {
        return { success: false, error: `Array length ${value.length} is greater than maximum ${maxLength}`, path };
      }
      if (length !== undefined && value.length !== length) {
        return { success: false, error: `Array length ${value.length} does not equal required length ${length}`, path };
      }
    }

    if (enumValues && !enumValues.includes(value as any)) {
      return { success: false, error: `Value ${value} is not in allowed values: ${enumValues.join(', ')}`, path };
    }

    return { success: true, data: value };
  }
}

// Complex type registry for runtime validation
export class TypeRegistry<TTypes extends Record<string, any> = Record<string, any>> {
  private validators = new Map<keyof TTypes, ComplexTypeValidator<any>>();
  private schemas = new Map<keyof TTypes, ValidationSchema<any>>();

  public register<K extends keyof TTypes>(
    name: K,
    schema: ValidationSchema<TTypes[K]>
  ): void {
    this.schemas.set(name, schema);
    this.validators.set(name, new ComplexTypeValidator(schema));
  }

  public validate<K extends keyof TTypes>(
    name: K,
    value: unknown
  ): value is TTypes[K] {
    const validator = this.validators.get(name);
    return validator ? validator.validate(value) : false;
  }

  public parse<K extends keyof TTypes>(
    name: K,
    value: unknown
  ): TTypes[K] {
    const validator = this.validators.get(name);
    if (!validator) {
      throw new Error(`No validator registered for type ${String(name)}`);
    }
    return validator.parse(value);
  }

  public safeParse<K extends keyof TTypes>(
    name: K,
    value: unknown
  ): ValidationResult<TTypes[K]> {
    const validator = this.validators.get(name);
    if (!validator) {
      return {
        success: false,
        error: `No validator registered for type ${String(name)}`
      };
    }
    return validator.safeParse(value);
  }

  public getSchema<K extends keyof TTypes>(name: K): ValidationSchema<TTypes[K]> | undefined {
    return this.schemas.get(name);
  }

  public createCompositeValidator<TComposite extends Partial<TTypes>>(
    composition: { [K in keyof TComposite]: keyof TTypes }
  ): ComplexTypeValidator<TComposite> {
    const compositeSchema: ValidationSchema<TComposite> = {
      type: {
        type: 'object',
        properties: Object.entries(composition).reduce((acc, [key, typeName]) => {
          const schema = this.getSchema(typeName);
          if (schema) {
            acc[key] = schema.type;
          }
          return acc;
        }, {} as any)
      } as any
    };

    return new ComplexTypeValidator(compositeSchema);
  }
}

// Factory function for type checker
export function initializeTypeChecker(): {
  registry: TypeRegistry;
  createValidator: <T>(schema: ValidationSchema<T>) => ComplexTypeValidator<T>;
  validate: <T>(schema: ValidationSchema<T>, value: unknown) => ValidationResult<T>;
} {
  const registry = new TypeRegistry();

  return {
    registry,
    createValidator: <T>(schema: ValidationSchema<T>) => new ComplexTypeValidator(schema),
    validate: <T>(schema: ValidationSchema<T>, value: unknown) => {
      const validator = new ComplexTypeValidator(schema);
      return validator.safeParse(value);
    }
  };
}

// Complex utility functions for schema creation
export function createStringSchema(constraints?: ValidationConstraints<string>): ValidationSchema<string> {
  return {
    type: 'string',
    constraints
  };
}

export function createNumberSchema(constraints?: ValidationConstraints<number>): ValidationSchema<number> {
  return {
    type: 'number',
    constraints
  };
}

export function createArraySchema<T>(elementSchema: ValidationSchema<T>): ValidationSchema<T[]> {
  return {
    type: {
      type: 'array',
      element: elementSchema.type
    } as any
  };
}

export function createObjectSchema<T extends Record<string, any>>(
  properties: ValidationMap<T>
): ValidationSchema<T> {
  const typeProperties: Record<string, any> = {};
  for (const [key, schema] of Object.entries(properties)) {
    typeProperties[key] = schema.type;
  }

  return {
    type: {
      type: 'object',
      properties: typeProperties
    } as any
  };
}