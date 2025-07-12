// Complex event system with advanced TypeScript patterns

// Complex event handler types
export interface EventHandler<T = any> {
  (event: T): void | Promise<void>;
}

export interface TypedEventHandler<TEventMap, TEventName extends keyof TEventMap> {
  (event: TEventMap[TEventName]): void | Promise<void>;
}

// Complex event emitter with type safety
export interface TypedEventEmitter<TEventMap extends Record<string, any>> {
  on<K extends keyof TEventMap>(
    eventName: K,
    handler: TypedEventHandler<TEventMap, K>
  ): void;
  
  off<K extends keyof TEventMap>(
    eventName: K,
    handler: TypedEventHandler<TEventMap, K>
  ): void;
  
  emit<K extends keyof TEventMap>(
    eventName: K,
    event: TEventMap[K]
  ): Promise<void>;
  
  once<K extends keyof TEventMap>(
    eventName: K,
    handler: TypedEventHandler<TEventMap, K>
  ): void;
}

// Complex middleware types
export type EventMiddleware<TEventMap, K extends keyof TEventMap> = (
  event: TEventMap[K],
  next: () => Promise<void>
) => Promise<void>;

export type MiddlewareStack<TEventMap, K extends keyof TEventMap> = Array<
  EventMiddleware<TEventMap, K>
>;

// Complex event filtering types
export type EventFilter<TEventMap, K extends keyof TEventMap> = (
  event: TEventMap[K]
) => boolean;

export type FilteredEventHandler<TEventMap, K extends keyof TEventMap> = {
  handler: TypedEventHandler<TEventMap, K>;
  filter?: EventFilter<TEventMap, K>;
  priority?: number;
  once?: boolean;
};

// Complex event transformation types
export type EventTransformer<TEventMap, K extends keyof TEventMap, U = TEventMap[K]> = (
  event: TEventMap[K]
) => U | Promise<U>;

export type TransformedEventMap<TEventMap, TTransformers> = {
  [K in keyof TEventMap]: K extends keyof TTransformers
    ? TTransformers[K] extends EventTransformer<TEventMap, K, infer U>
      ? U
      : TEventMap[K]
    : TEventMap[K];
};

// Complex event aggregation types
export type EventAggregator<TEventMap> = {
  [K in keyof TEventMap]: {
    count: number;
    lastEvent: TEventMap[K] | null;
    firstEvent: TEventMap[K] | null;
    events: TEventMap[K][];
    timestamps: Date[];
  };
};

// Complex subscription management
export interface EventSubscription {
  unsubscribe(): void;
  isActive(): boolean;
  pause(): void;
  resume(): void;
}

export interface SubscriptionManager<TEventMap> {
  subscriptions: Map<keyof TEventMap, Set<EventSubscription>>;
  subscribe<K extends keyof TEventMap>(
    eventName: K,
    handler: TypedEventHandler<TEventMap, K>,
    options?: SubscriptionOptions
  ): EventSubscription;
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

// Complex event bus implementation
export class ComplexEventBus<TEventMap extends Record<string, any>>
  implements TypedEventEmitter<TEventMap> {
  
  private handlers = new Map<keyof TEventMap, Set<FilteredEventHandler<TEventMap, any>>>();
  private middleware = new Map<keyof TEventMap, MiddlewareStack<TEventMap, any>>();
  private aggregator: EventAggregator<TEventMap> = {} as EventAggregator<TEventMap>;
  private subscriptionManager: SubscriptionManager<TEventMap>;

  constructor() {
    this.subscriptionManager = this.createSubscriptionManager();
  }

  private createSubscriptionManager(): SubscriptionManager<TEventMap> {
    const subscriptions = new Map<keyof TEventMap, Set<EventSubscription>>();
    
    return {
      subscriptions,
      subscribe: <K extends keyof TEventMap>(
        eventName: K,
        handler: TypedEventHandler<TEventMap, K>,
        options?: SubscriptionOptions
      ): EventSubscription => {
        let isActive = true;
        let isPaused = false;

        const wrappedHandler: TypedEventHandler<TEventMap, K> = async (event) => {
          if (!isActive || isPaused) return;
          
          if (options?.filter && !options.filter(event)) return;
          
          const transformedEvent = options?.transform ? options.transform(event) : event;
          await handler(transformedEvent);
        };

        this.on(eventName, wrappedHandler);
        
        if (!subscriptions.has(eventName)) {
          subscriptions.set(eventName, new Set());
        }

        const subscription: EventSubscription = {
          unsubscribe: () => {
            isActive = false;
            this.off(eventName, wrappedHandler);
            subscriptions.get(eventName)?.delete(subscription);
          },
          isActive: () => isActive,
          pause: () => { isPaused = true; },
          resume: () => { isPaused = false; }
        };

        subscriptions.get(eventName)?.add(subscription);
        return subscription;
      },
      unsubscribeAll: () => {
        for (const subscriptionSet of subscriptions.values()) {
          for (const subscription of subscriptionSet) {
            subscription.unsubscribe();
          }
        }
        subscriptions.clear();
      },
      pauseAll: () => {
        for (const subscriptionSet of subscriptions.values()) {
          for (const subscription of subscriptionSet) {
            subscription.pause();
          }
        }
      },
      resumeAll: () => {
        for (const subscriptionSet of subscriptions.values()) {
          for (const subscription of subscriptionSet) {
            subscription.resume();
          }
        }
      },
      getActiveCount: () => {
        let count = 0;
        for (const subscriptionSet of subscriptions.values()) {
          for (const subscription of subscriptionSet) {
            if (subscription.isActive()) count++;
          }
        }
        return count;
      }
    };
  }

  public on<K extends keyof TEventMap>(
    eventName: K,
    handler: TypedEventHandler<TEventMap, K>
  ): void {
    if (!this.handlers.has(eventName)) {
      this.handlers.set(eventName, new Set());
    }
    
    this.handlers.get(eventName)?.add({
      handler,
      priority: 0,
      once: false
    });
  }

  public off<K extends keyof TEventMap>(
    eventName: K,
    handler: TypedEventHandler<TEventMap, K>
  ): void {
    const eventHandlers = this.handlers.get(eventName);
    if (!eventHandlers) return;

    for (const filteredHandler of eventHandlers) {
      if (filteredHandler.handler === handler) {
        eventHandlers.delete(filteredHandler);
        break;
      }
    }
  }

  public async emit<K extends keyof TEventMap>(
    eventName: K,
    event: TEventMap[K]
  ): Promise<void> {
    // Update aggregator
    this.updateAggregator(eventName, event);

    // Execute middleware
    await this.executeMiddleware(eventName, event);

    // Get and sort handlers by priority
    const eventHandlers = this.handlers.get(eventName);
    if (!eventHandlers) return;

    const sortedHandlers = Array.from(eventHandlers).sort(
      (a, b) => (b.priority || 0) - (a.priority || 0)
    );

    // Execute handlers
    const handlerPromises = sortedHandlers.map(async (filteredHandler) => {
      const { handler, filter, once } = filteredHandler;
      
      if (filter && !filter(event)) return;
      
      try {
        await handler(event);
        
        if (once) {
          eventHandlers.delete(filteredHandler);
        }
      } catch (error) {
        console.error(`Error in event handler for ${String(eventName)}:`, error);
      }
    });

    await Promise.all(handlerPromises);
  }

  public once<K extends keyof TEventMap>(
    eventName: K,
    handler: TypedEventHandler<TEventMap, K>
  ): void {
    if (!this.handlers.has(eventName)) {
      this.handlers.set(eventName, new Set());
    }
    
    this.handlers.get(eventName)?.add({
      handler,
      priority: 0,
      once: true
    });
  }

  public addMiddleware<K extends keyof TEventMap>(
    eventName: K,
    middleware: EventMiddleware<TEventMap, K>
  ): void {
    if (!this.middleware.has(eventName)) {
      this.middleware.set(eventName, []);
    }
    
    this.middleware.get(eventName)?.push(middleware);
  }

  private async executeMiddleware<K extends keyof TEventMap>(
    eventName: K,
    event: TEventMap[K]
  ): Promise<void> {
    const middlewareStack = this.middleware.get(eventName);
    if (!middlewareStack || middlewareStack.length === 0) return;

    let index = 0;
    
    const next = async (): Promise<void> => {
      if (index >= middlewareStack.length) return;
      
      const middleware = middlewareStack[index++];
      await middleware(event, next);
    };

    await next();
  }

  private updateAggregator<K extends keyof TEventMap>(
    eventName: K,
    event: TEventMap[K]
  ): void {
    if (!this.aggregator[eventName]) {
      this.aggregator[eventName] = {
        count: 0,
        lastEvent: null,
        firstEvent: null,
        events: [],
        timestamps: []
      };
    }

    const aggregation = this.aggregator[eventName];
    aggregation.count++;
    aggregation.lastEvent = event;
    aggregation.events.push(event);
    aggregation.timestamps.push(new Date());

    if (aggregation.firstEvent === null) {
      aggregation.firstEvent = event;
    }

    // Keep only last 100 events to prevent memory issues
    if (aggregation.events.length > 100) {
      aggregation.events.shift();
      aggregation.timestamps.shift();
    }
  }

  public getAggregation<K extends keyof TEventMap>(
    eventName: K
  ): EventAggregator<TEventMap>[K] | null {
    return this.aggregator[eventName] || null;
  }

  public createNamespacedEmitter<TNamespace extends string>(
    namespace: TNamespace
  ): TypedEventEmitter<{
    [K in keyof TEventMap as `${TNamespace}:${string & K}`]: TEventMap[K];
  }> {
    return {
      on: (eventName, handler) => {
        this.on(eventName as any, handler as any);
      },
      off: (eventName, handler) => {
        this.off(eventName as any, handler as any);
      },
      emit: (eventName, event) => {
        return this.emit(eventName as any, event);
      },
      once: (eventName, handler) => {
        this.once(eventName as any, handler as any);
      }
    };
  }
}

// Factory function with complex generics
export function setupEventSystem<TEventMap extends Record<string, any>>(): ComplexEventBus<TEventMap> {
  return new ComplexEventBus<TEventMap>();
}

// Complex event pattern matching
export type EventPattern<TEventMap> = {
  [K in keyof TEventMap]?: 
    | ((event: TEventMap[K]) => boolean)
    | Partial<TEventMap[K]>
    | RegExp
    | string;
};

export function createEventMatcher<TEventMap extends Record<string, any>>(
  pattern: EventPattern<TEventMap>
): <K extends keyof TEventMap>(eventName: K, event: TEventMap[K]) => boolean {
  return <K extends keyof TEventMap>(eventName: K, event: TEventMap[K]): boolean => {
    const matcher = pattern[eventName];
    if (!matcher) return false;

    if (typeof matcher === 'function') {
      return matcher(event);
    } else if (matcher instanceof RegExp) {
      return matcher.test(String(event));
    } else if (typeof matcher === 'string') {
      return String(event).includes(matcher);
    } else if (typeof matcher === 'object') {
      return Object.entries(matcher).every(([key, value]) => {
        return (event as any)[key] === value;
      });
    }

    return false;
  };
}