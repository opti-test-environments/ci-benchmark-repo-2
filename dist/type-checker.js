// Complex runtime type checking system with advanced TypeScript patterns
// Complex recursive validator
export class ComplexTypeValidator {
    schema;
    constructor(schema) {
        this.schema = schema;
    }
    validate(value) {
        return this.safeParse(value).success;
    }
    parse(value) {
        const result = this.safeParse(value);
        if (!result.success) {
            throw new Error(result.error);
        }
        return result.data;
    }
    safeParse(value) {
        try {
            return this.validateInternal(value, []);
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }
    validateInternal(value, path) {
        const { type, required = true, nullable = false, default: defaultValue, constraints, transform, custom } = this.schema;
        // Handle null/undefined
        if (value === null) {
            if (nullable)
                return { success: true, data: value };
            if (defaultValue !== undefined)
                return { success: true, data: defaultValue };
            return { success: false, error: `Value cannot be null`, path };
        }
        if (value === undefined) {
            if (!required)
                return { success: true, data: value };
            if (defaultValue !== undefined)
                return { success: true, data: defaultValue };
            return { success: false, error: `Value is required`, path };
        }
        // Transform if needed
        let processedValue = transform ? transform(value) : value;
        // Type-specific validation
        const typeValidation = this.validateType(processedValue, type, path);
        if (!typeValidation.success)
            return typeValidation;
        processedValue = typeValidation.data;
        // Constraints validation
        if (constraints) {
            const constraintValidation = this.validateConstraints(processedValue, constraints, path);
            if (!constraintValidation.success)
                return constraintValidation;
        }
        // Custom validation
        if (custom) {
            const customResult = custom(processedValue);
            if (customResult !== true) {
                return {
                    success: false,
                    error: typeof customResult === 'string' ? customResult : 'Custom validation failed',
                    path
                };
            }
        }
        return { success: true, data: processedValue };
    }
    validateType(value, type, path) {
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
                    const elementValidator = new ComplexTypeValidator({ type: type.element });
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
                const validatedObject = {};
                const properties = type.properties;
                for (const [key, propType] of Object.entries(properties)) {
                    const propValidator = new ComplexTypeValidator({ type: propType });
                    const propResult = propValidator.safeParse(value[key]);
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
    validateConstraints(value, constraints, path) {
        const { min, max, pattern, enum: enumValues, length, minLength, maxLength } = constraints;
        if (typeof value === 'number') {
            if (min !== undefined && value < min) {
                return { success: false, error: `Value ${value} is less than minimum ${min}`, path };
            }
            if (max !== undefined && value > max) {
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
        if (enumValues && !enumValues.includes(value)) {
            return { success: false, error: `Value ${value} is not in allowed values: ${enumValues.join(', ')}`, path };
        }
        return { success: true, data: value };
    }
}
// Complex type registry for runtime validation
export class TypeRegistry {
    validators = new Map();
    schemas = new Map();
    register(name, schema) {
        this.schemas.set(name, schema);
        this.validators.set(name, new ComplexTypeValidator(schema));
    }
    validate(name, value) {
        const validator = this.validators.get(name);
        return validator ? validator.validate(value) : false;
    }
    parse(name, value) {
        const validator = this.validators.get(name);
        if (!validator) {
            throw new Error(`No validator registered for type ${String(name)}`);
        }
        return validator.parse(value);
    }
    safeParse(name, value) {
        const validator = this.validators.get(name);
        if (!validator) {
            return {
                success: false,
                error: `No validator registered for type ${String(name)}`
            };
        }
        return validator.safeParse(value);
    }
    getSchema(name) {
        return this.schemas.get(name);
    }
    createCompositeValidator(composition) {
        const compositeSchema = {
            type: {
                type: 'object',
                properties: Object.entries(composition).reduce((acc, [key, typeName]) => {
                    const schema = this.getSchema(typeName);
                    if (schema) {
                        acc[key] = schema.type;
                    }
                    return acc;
                }, {})
            }
        };
        return new ComplexTypeValidator(compositeSchema);
    }
}
// Factory function for type checker
export function initializeTypeChecker() {
    const registry = new TypeRegistry();
    return {
        registry,
        createValidator: (schema) => new ComplexTypeValidator(schema),
        validate: (schema, value) => {
            const validator = new ComplexTypeValidator(schema);
            return validator.safeParse(value);
        }
    };
}
// Complex utility functions for schema creation
export function createStringSchema(constraints) {
    return {
        type: 'string',
        constraints
    };
}
export function createNumberSchema(constraints) {
    return {
        type: 'number',
        constraints
    };
}
export function createArraySchema(elementSchema) {
    return {
        type: {
            type: 'array',
            element: elementSchema.type
        }
    };
}
export function createObjectSchema(properties) {
    const typeProperties = {};
    for (const [key, schema] of Object.entries(properties)) {
        typeProperties[key] = schema.type;
    }
    return {
        type: {
            type: 'object',
            properties: typeProperties
        }
    };
}
//# sourceMappingURL=type-checker.js.map