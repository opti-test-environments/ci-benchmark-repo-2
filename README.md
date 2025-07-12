# TypeScript Complex Types Benchmark

A TypeScript project designed to stress-test CI performance through complex type-checking operations.

## Overview

This project demonstrates the performance impact of complex TypeScript type operations in CI/CD pipelines. It features deeply nested generic types, conditional types, template literal types, and recursive type transformations that challenge the TypeScript compiler's type-checking capabilities.

## Project Structure

```
src/
├── index.ts              # Main application with complex type usage
├── complex-types.ts      # Advanced TypeScript type utilities
├── data-processor.ts     # Generic data processing with complex types
├── event-system.ts       # Type-safe event system with advanced patterns
└── type-checker.ts       # Runtime type validation system

tests/
└── complex-types.test.ts # Tests that exercise complex type operations
```

## Key Features

- **Recursive Type Utilities**: `DeepReadonly`, `DeepPartial`, `DeepRequired`
- **Conditional Types**: Complex branching logic based on type analysis
- **Template Literal Types**: Route pattern parsing and string manipulation
- **Advanced Generics**: Higher-order types and type-level computations
- **Mapped Types**: Dynamic key transformation and property mapping
- **Tuple Manipulation**: Head, Tail, Reverse, and Zip operations
- **Runtime Type System**: Validation schemas with complex type inference

## CI Performance Characteristics

### Bottleneck: TypeScript Type-Checking (2+ minutes)

This repository is specifically designed to create a **type-checking bottleneck** in CI pipelines. The TypeScript compiler must:

1. **Resolve Complex Generics**: Process deeply nested generic types with multiple constraints
2. **Perform Type Inference**: Analyze complex conditional types and template literals
3. **Validate Type Relationships**: Check compatibility across recursive type transformations
4. **Generate Declaration Files**: Create type definitions for complex generic structures

### CI Workflow Steps

1. **Checkout** (5-10s) - Standard repository checkout
2. **Node.js Setup** (10-15s) - Install Node.js and configure environment
3. **Dependencies Install** (30-45s) - Install TypeScript and related packages
4. **Linting** (15-30s) - ESLint with TypeScript-aware rules
5. **Type-Checking** ⏱️ **2-3 minutes** - The main bottleneck
6. **Build** (45-60s) - Compile TypeScript with declaration generation
7. **Tests** (30-45s) - Run tests that exercise complex types

### Why Type-Checking is Slow

The project includes:

- **50+ complex type definitions** with recursive structures
- **Deeply nested generic constraints** (5+ levels deep)
- **Complex conditional types** with multiple branches
- **Template literal pattern matching** for route parsing
- **Higher-order type functions** that transform other types
- **Extensive use of mapped types** with key manipulation
- **Type-level computations** that stress the compiler

## Usage

```bash
# Install dependencies
npm install

# Run type-checking (slow step)
npm run typecheck

# Build the project
npm run build

# Run tests
npm test

# Lint the code
npm run lint
```

## Type Examples

```typescript
// Complex recursive type
type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends Record<string, any>
    ? DeepReadonly<T[P]>
    : T[P];
};

// Complex conditional type
type ComplexConditional<T> = T extends string
  ? T extends `${infer Start}${infer Rest}`
    ? Start extends 'a' | 'e' | 'i' | 'o' | 'u'
      ? `vowel_${Start}_${ComplexConditional<Rest>}`
      : `consonant_${Start}_${ComplexConditional<Rest>}`
    : 'empty'
  : T extends number
  ? 'number_type'
  : 'other_type';

// Template literal route parsing
type RoutePattern<T extends string> = T extends `${infer Prefix}/:${infer Param}/${infer Suffix}`
  ? { prefix: Prefix; param: Param; suffix: RoutePattern<Suffix> }
  : { prefix: T; param: never; suffix: never };
```

## Performance Impact

The TypeScript compiler's type-checking phase becomes the primary bottleneck due to:

- **Memory usage**: Complex types require significant memory for type analysis
- **CPU usage**: Recursive type resolution is computationally expensive
- **Compilation time**: The compiler must analyze and validate extensive type relationships
- **Incremental compilation**: Complex types often invalidate the incremental cache

This makes the project ideal for testing CI optimization strategies focused on type-checking performance.

## License

MIT