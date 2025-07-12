// Complex recursive and conditional types that will stress the TypeScript compiler

// Deep recursive utility types
export type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends Record<string, any>
    ? DeepReadonly<T[P]>
    : T[P] extends Array<infer U>
    ? ReadonlyArray<DeepReadonly<U>>
    : T[P];
};

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends Record<string, any>
    ? DeepPartial<T[P]>
    : T[P] extends Array<infer U>
    ? Array<DeepPartial<U>>
    : T[P];
};

export type DeepRequired<T> = {
  [P in keyof T]-?: T[P] extends Record<string, any>
    ? DeepRequired<T[P]>
    : T[P] extends Array<infer U>
    ? Array<DeepRequired<U>>
    : T[P];
};

// Complex conditional types with multiple branches
export type ComplexConditional<T> = T extends string
  ? T extends `${infer Start}${infer Rest}`
    ? Start extends 'a' | 'e' | 'i' | 'o' | 'u'
      ? `vowel_${Start}_${ComplexConditional<Rest>}`
      : `consonant_${Start}_${ComplexConditional<Rest>}`
    : 'empty'
  : T extends number
  ? T extends 0
    ? 'zero'
    : T extends 1
    ? 'one'
    : T extends 2
    ? 'two'
    : 'other_number'
  : T extends boolean
  ? T extends true
    ? 'true_value'
    : 'false_value'
  : T extends Array<infer U>
  ? U extends string
    ? `string_array_of_${ComplexConditional<U>}`
    : U extends number
    ? `number_array_of_${ComplexConditional<U>}`
    : 'complex_array'
  : T extends Record<string, any>
  ? {
      [K in keyof T]: ComplexConditional<T[K]>;
    }
  : 'unknown_type';

// Template literal types with complex patterns
export type RoutePattern<T extends string> = T extends `${infer Prefix}/:${infer Param}/${infer Suffix}`
  ? {
      prefix: Prefix;
      param: Param;
      suffix: RoutePattern<Suffix>;
    }
  : T extends `${infer Prefix}/:${infer Param}`
  ? {
      prefix: Prefix;
      param: Param;
      suffix: never;
    }
  : T extends `${infer Prefix}/${infer Suffix}`
  ? {
      prefix: Prefix;
      param: never;
      suffix: RoutePattern<Suffix>;
    }
  : {
      prefix: T;
      param: never;
      suffix: never;
    };

// Complex union and intersection types
export type APIResponse<T> = 
  | { status: 'loading'; data: null; error: null }
  | { status: 'success'; data: T; error: null }
  | { status: 'error'; data: null; error: string }
  | { status: 'partial'; data: Partial<T>; error: string };

export type CombineAPIs<T extends Record<string, any>> = {
  [K in keyof T]: APIResponse<T[K]>;
} & {
  combinedStatus: T extends Record<string, any>
    ? {
        [P in keyof T]: T[P] extends { status: infer S } ? S : 'unknown';
      }[keyof T]
    : never;
};

// Recursive data structure types
export interface TreeNode<T> {
  value: T;
  children: TreeNode<T>[];
  parent: TreeNode<T> | null;
  metadata: {
    id: string;
    depth: number;
    created: Date;
    modified: Date;
    tags: string[];
    attributes: Record<string, any>;
  };
}

export type TreePath<T> = {
  node: TreeNode<T>;
  path: TreeNode<T>[];
  depth: number;
  isLeaf: boolean;
  siblings: TreeNode<T>[];
};

// Complex mapped types with key manipulation
export type PrefixKeys<T, P extends string> = {
  [K in keyof T as K extends string ? `${P}_${K}` : never]: T[K];
};

export type SuffixKeys<T, S extends string> = {
  [K in keyof T as K extends string ? `${K}_${S}` : never]: T[K];
};

export type TransformKeys<T, From extends string, To extends string> = {
  [K in keyof T as K extends `${infer Prefix}${From}${infer Suffix}`
    ? `${Prefix}${To}${Suffix}`
    : K]: T[K];
};

// Complex function type manipulations
export type AsyncifyMethods<T> = {
  [K in keyof T]: T[K] extends (...args: infer Args) => infer Return
    ? (...args: Args) => Promise<Return>
    : T[K];
};

export type CallbackifyMethods<T> = {
  [K in keyof T]: T[K] extends (...args: infer Args) => infer Return
    ? (...args: [...Args, (error: Error | null, result: Return) => void]) => void
    : T[K];
};

// Tuple manipulation types
export type Head<T extends readonly unknown[]> = T extends readonly [infer H, ...unknown[]] ? H : never;
export type Tail<T extends readonly unknown[]> = T extends readonly [unknown, ...infer Rest] ? Rest : [];
export type Last<T extends readonly unknown[]> = T extends readonly [...unknown[], infer L] ? L : never;
export type Init<T extends readonly unknown[]> = T extends readonly [...infer Rest, unknown] ? Rest : [];

export type Reverse<T extends readonly unknown[]> = T extends readonly [infer First, ...infer Rest]
  ? [...Reverse<Rest>, First]
  : [];

export type Zip<T extends readonly unknown[], U extends readonly unknown[]> = T extends readonly [infer T1, ...infer TRest]
  ? U extends readonly [infer U1, ...infer URest]
    ? [[T1, U1], ...Zip<TRest, URest>]
    : []
  : [];