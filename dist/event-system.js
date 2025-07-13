// Complex event system with advanced TypeScript patterns
// Complex event bus implementation
export class ComplexEventBus {
    handlers = new Map();
    middleware = new Map();
    aggregator = {};
    subscriptionManager;
    constructor() {
        this.subscriptionManager = this.createSubscriptionManager();
    }
    createSubscriptionManager() {
        const subscriptions = new Map();
        return {
            subscriptions,
            subscribe: (eventName, handler, options) => {
                let isActive = true;
                let isPaused = false;
                const wrappedHandler = async (event) => {
                    if (!isActive || isPaused)
                        return;
                    if (options?.filter && !options.filter(event))
                        return;
                    const transformedEvent = options?.transform ? options.transform(event) : event;
                    await handler(transformedEvent);
                };
                this.on(eventName, wrappedHandler);
                if (!subscriptions.has(eventName)) {
                    subscriptions.set(eventName, new Set());
                }
                const subscription = {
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
                        if (subscription.isActive())
                            count++;
                    }
                }
                return count;
            }
        };
    }
    on(eventName, handler) {
        if (!this.handlers.has(eventName)) {
            this.handlers.set(eventName, new Set());
        }
        this.handlers.get(eventName)?.add({
            handler,
            priority: 0,
            once: false
        });
    }
    off(eventName, handler) {
        const eventHandlers = this.handlers.get(eventName);
        if (!eventHandlers)
            return;
        for (const filteredHandler of eventHandlers) {
            if (filteredHandler.handler === handler) {
                eventHandlers.delete(filteredHandler);
                break;
            }
        }
    }
    async emit(eventName, event) {
        // Update aggregator
        this.updateAggregator(eventName, event);
        // Execute middleware
        await this.executeMiddleware(eventName, event);
        // Get and sort handlers by priority
        const eventHandlers = this.handlers.get(eventName);
        if (!eventHandlers)
            return;
        const sortedHandlers = Array.from(eventHandlers).sort((a, b) => (b.priority || 0) - (a.priority || 0));
        // Execute handlers
        const handlerPromises = sortedHandlers.map(async (filteredHandler) => {
            const { handler, filter, once } = filteredHandler;
            if (filter && !filter(event))
                return;
            try {
                await handler(event);
                if (once) {
                    eventHandlers.delete(filteredHandler);
                }
            }
            catch (error) {
                console.error(`Error in event handler for ${String(eventName)}:`, error);
            }
        });
        await Promise.all(handlerPromises);
    }
    once(eventName, handler) {
        if (!this.handlers.has(eventName)) {
            this.handlers.set(eventName, new Set());
        }
        this.handlers.get(eventName)?.add({
            handler,
            priority: 0,
            once: true
        });
    }
    addMiddleware(eventName, middleware) {
        if (!this.middleware.has(eventName)) {
            this.middleware.set(eventName, []);
        }
        this.middleware.get(eventName)?.push(middleware);
    }
    async executeMiddleware(eventName, event) {
        const middlewareStack = this.middleware.get(eventName);
        if (!middlewareStack || middlewareStack.length === 0)
            return;
        let index = 0;
        const next = async () => {
            if (index >= middlewareStack.length)
                return;
            const middleware = middlewareStack[index++];
            await middleware(event, next);
        };
        await next();
    }
    updateAggregator(eventName, event) {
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
    getAggregation(eventName) {
        return this.aggregator[eventName] || null;
    }
    createNamespacedEmitter(namespace) {
        return {
            on: (eventName, handler) => {
                this.on(eventName, handler);
            },
            off: (eventName, handler) => {
                this.off(eventName, handler);
            },
            emit: (eventName, event) => {
                return this.emit(eventName, event);
            },
            once: (eventName, handler) => {
                this.once(eventName, handler);
            }
        };
    }
}
// Factory function with complex generics
export function setupEventSystem() {
    return new ComplexEventBus();
}
export function createEventMatcher(pattern) {
    return (eventName, event) => {
        const matcher = pattern[eventName];
        if (!matcher)
            return false;
        if (typeof matcher === 'function') {
            return matcher(event);
        }
        else if (matcher instanceof RegExp) {
            return matcher.test(String(event));
        }
        else if (typeof matcher === 'string') {
            return String(event).includes(matcher);
        }
        else if (typeof matcher === 'object') {
            return Object.entries(matcher).every(([key, value]) => {
                return event[key] === value;
            });
        }
        return false;
    };
}
//# sourceMappingURL=event-system.js.map