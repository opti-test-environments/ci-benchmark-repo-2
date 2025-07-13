export interface EventHandler<T = any> {
    (event: T): void | Promise<void>;
}
export interface TypedEventHandler<TEventMap, TEventName extends keyof TEventMap> {
    (event: TEventMap[TEventName]): void | Promise<void>;
}
export interface TypedEventEmitter<TEventMap extends Record<string, any>> {
    on<K extends keyof TEventMap>(eventName: K, handler: TypedEventHandler<TEventMap, K>): void;
    off<K extends keyof TEventMap>(eventName: K, handler: TypedEventHandler<TEventMap, K>): void;
    emit<K extends keyof TEventMap>(eventName: K, event: TEventMap[K]): Promise<void>;
    once<K extends keyof TEventMap>(eventName: K, handler: TypedEventHandler<TEventMap, K>): void;
}
export type EventMiddleware<TEventMap, K extends keyof TEventMap> = (event: TEventMap[K], next: () => Promise<void>) => Promise<void>;
export type MiddlewareStack<TEventMap, K extends keyof TEventMap> = Array<EventMiddleware<TEventMap, K>>;
export type EventFilter<TEventMap, K extends keyof TEventMap> = (event: TEventMap[K]) => boolean;
export type FilteredEventHandler<TEventMap, K extends keyof TEventMap> = {
    handler: TypedEventHandler<TEventMap, K>;
    filter?: EventFilter<TEventMap, K>;
    priority?: number;
    once?: boolean;
};
export type EventTransformer<TEventMap, K extends keyof TEventMap, U = TEventMap[K]> = (event: TEventMap[K]) => U | Promise<U>;
export type TransformedEventMap<TEventMap, TTransformers> = {
    [K in keyof TEventMap]: K extends keyof TTransformers ? TTransformers[K] extends EventTransformer<TEventMap, K, infer U> ? U : TEventMap[K] : TEventMap[K];
};
export type EventAggregator<TEventMap> = {
    [K in keyof TEventMap]: {
        count: number;
        lastEvent: TEventMap[K] | null;
        firstEvent: TEventMap[K] | null;
        events: TEventMap[K][];
        timestamps: Date[];
    };
};
export interface EventSubscription {
    unsubscribe(): void;
    isActive(): boolean;
    pause(): void;
    resume(): void;
}
export interface SubscriptionManager<TEventMap> {
    subscriptions: Map<keyof TEventMap, Set<EventSubscription>>;
    subscribe<K extends keyof TEventMap>(eventName: K, handler: TypedEventHandler<TEventMap, K>, options?: SubscriptionOptions): EventSubscription;
    unsubscribeAll(): void;
    pauseAll(): void;
    resumeAll(): void;
    getActiveCount(): number;
}
export interface SubscriptionOptions {
    priority?: number;
    once?: boolean;
    filter?: (event: any) => boolean;
    transform?: (event: any) => any;
    debounceMs?: number;
    throttleMs?: number;
}
export declare class ComplexEventBus<TEventMap extends Record<string, any>> implements TypedEventEmitter<TEventMap> {
    private handlers;
    private middleware;
    private aggregator;
    private subscriptionManager;
    constructor();
    private createSubscriptionManager;
    on<K extends keyof TEventMap>(eventName: K, handler: TypedEventHandler<TEventMap, K>): void;
    off<K extends keyof TEventMap>(eventName: K, handler: TypedEventHandler<TEventMap, K>): void;
    emit<K extends keyof TEventMap>(eventName: K, event: TEventMap[K]): Promise<void>;
    once<K extends keyof TEventMap>(eventName: K, handler: TypedEventHandler<TEventMap, K>): void;
    addMiddleware<K extends keyof TEventMap>(eventName: K, middleware: EventMiddleware<TEventMap, K>): void;
    private executeMiddleware;
    private updateAggregator;
    getAggregation<K extends keyof TEventMap>(eventName: K): EventAggregator<TEventMap>[K] | null;
    createNamespacedEmitter<TNamespace extends string>(namespace: TNamespace): TypedEventEmitter<{
        [K in keyof TEventMap as `${TNamespace}:${string & K}`]: TEventMap[K];
    }>;
}
export declare function setupEventSystem<TEventMap extends Record<string, any>>(): ComplexEventBus<TEventMap>;
export type EventPattern<TEventMap> = {
    [K in keyof TEventMap]?: ((event: TEventMap[K]) => boolean) | Partial<TEventMap[K]> | RegExp | string;
};
export declare function createEventMatcher<TEventMap extends Record<string, any>>(pattern: EventPattern<TEventMap>): <K extends keyof TEventMap>(eventName: K, event: TEventMap[K]) => boolean;
//# sourceMappingURL=event-system.d.ts.map