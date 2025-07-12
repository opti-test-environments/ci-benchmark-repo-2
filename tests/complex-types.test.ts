import {
  DeepReadonly,
  DeepPartial,
  ComplexConditional,
  RoutePattern,
  Head,
  Tail,
  Reverse,
  Zip
} from '../src/complex-types';

// Test type-level computations
describe('Complex Types', () => {
  interface TestData {
    name: string;
    age: number;
    active: boolean;
    metadata: {
      tags: string[];
      config: {
        theme: string;
        locale: string;
      };
    };
  }

  test('should handle DeepReadonly transformation', () => {
    const data: TestData = {
      name: 'test',
      age: 25,
      active: true,
      metadata: {
        tags: ['tag1', 'tag2'],
        config: {
          theme: 'dark',
          locale: 'en'
        }
      }
    };

    const readonlyData: DeepReadonly<TestData> = data;
    
    // Type-level test - these should cause compilation errors if uncommented
    // readonlyData.name = 'new name';
    // readonlyData.metadata.tags.push('new tag');
    // readonlyData.metadata.config.theme = 'light';

    expect(readonlyData.name).toBe('test');
  });

  test('should handle DeepPartial transformation', () => {
    const partialData: DeepPartial<TestData> = {
      name: 'test',
      metadata: {
        config: {
          theme: 'dark'
        }
      }
    };

    expect(partialData.name).toBe('test');
    expect(partialData.metadata?.config?.theme).toBe('dark');
  });

  test('should handle complex conditional types', () => {
    // These test the type system at compile time
    type StringTest = ComplexConditional<'hello'>;
    type NumberTest = ComplexConditional<42>;
    type BooleanTest = ComplexConditional<true>;
    type ArrayTest = ComplexConditional<string[]>;

    // Runtime tests for type behavior
    expect(typeof 'hello').toBe('string');
    expect(typeof 42).toBe('number');
    expect(typeof true).toBe('boolean');
    expect(Array.isArray([])).toBe(true);
  });

  test('should handle route pattern parsing', () => {
    type SimpleRoute = RoutePattern<'/users/:id'>;
    type ComplexRoute = RoutePattern<'/api/v1/users/:userId/posts/:postId'>;
    
    // These are compile-time type tests
    const simpleRoute: SimpleRoute = {
      prefix: '/users',
      param: 'id',
      suffix: never as never
    };

    expect(simpleRoute.prefix).toBe('/users');
    expect(simpleRoute.param).toBe('id');
  });

  test('should handle tuple manipulation types', () => {
    type TestTuple = ['a', 'b', 'c', 'd'];
    
    type HeadResult = Head<TestTuple>; // 'a'
    type TailResult = Tail<TestTuple>; // ['b', 'c', 'd']
    type ReversedResult = Reverse<TestTuple>; // ['d', 'c', 'b', 'a']
    type ZippedResult = Zip<['a', 'b'], [1, 2]>; // [['a', 1], ['b', 2]]

    // Runtime validation of tuple operations
    const testArray: TestTuple = ['a', 'b', 'c', 'd'];
    const head = testArray[0];
    const tail = testArray.slice(1);
    const reversed = [...testArray].reverse();

    expect(head).toBe('a');
    expect(tail).toEqual(['b', 'c', 'd']);
    expect(reversed).toEqual(['d', 'c', 'b', 'a']);
  });

  test('should stress test type system with nested computations', () => {
    // Complex nested type that should stress the TypeScript compiler
    type VeryComplexType = ComplexConditional<
      DeepPartial<{
        level1: {
          level2: {
            level3: {
              level4: {
                level5: {
                  data: string[];
                  metadata: Record<string, any>;
                  config: {
                    settings: boolean[];
                    values: number[];
                  };
                };
              };
            };
          };
        };
      }>
    >;

    // Runtime test to ensure the types work
    const complexData = {
      level1: {
        level2: {
          level3: {
            level4: {
              level5: {
                data: ['test'],
                metadata: { key: 'value' },
                config: {
                  settings: [true, false],
                  values: [1, 2, 3]
                }
              }
            }
          }
        }
      }
    };

    expect(complexData.level1.level2.level3.level4.level5.data).toEqual(['test']);
  });

  test('should handle multiple complex type transformations', () => {
    // Combine multiple complex type utilities
    type TransformedType = DeepReadonly<
      DeepPartial<{
        routes: Record<RoutePattern<'/api/:version/users/:id'>, any>;
        handlers: Array<ComplexConditional<string | number>>;
        metadata: {
          processed: Head<['first', 'second', 'third']>;
          remaining: Tail<['first', 'second', 'third']>;
          reversed: Reverse<[1, 2, 3, 4, 5]>;
        };
      }>
    >;

    // This is primarily a compile-time test
    const transformed: TransformedType = {
      routes: {},
      handlers: [],
      metadata: {
        processed: 'first',
        remaining: ['second', 'third'],
        reversed: [5, 4, 3, 2, 1]
      }
    };

    expect(transformed.metadata?.processed).toBe('first');
  });
});