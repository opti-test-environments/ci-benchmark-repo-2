import { createComplexDataProcessor } from './data-processor.js';
import { setupEventSystem } from './event-system.js';
import { initializeTypeChecker } from './type-checker.js';
// Main application class with complex type usage
export class Application {
    state;
    eventSystem;
    dataProcessor;
    typeChecker;
    constructor(initialState) {
        this.state = this.initializeState(initialState);
        this.eventSystem = setupEventSystem();
        this.dataProcessor = createComplexDataProcessor();
        this.typeChecker = initializeTypeChecker();
    }
    initializeState(partial) {
        // Complex state initialization with type checking
        const defaultState = {
            user: {
                id: '',
                profile: {
                    name: '',
                    email: '',
                    preferences: {
                        theme: 'light',
                        language: 'en',
                        notifications: {
                            email: true,
                            push: true,
                            sms: false,
                        },
                    },
                    permissions: {
                        read: [],
                        write: [],
                        admin: [],
                    },
                },
                session: {
                    token: '',
                    expiresAt: new Date(),
                    lastActivity: new Date(),
                    device: '',
                },
            },
            data: {
                projects: [],
                tasks: [],
            },
            ui: {
                currentRoute: '/dashboard',
                modals: [],
                notifications: [],
                loading: {},
            },
        };
        return this.deepMerge(defaultState, partial);
    }
    deepMerge(target, source) {
        const result = { ...target };
        for (const key in source) {
            if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
                result[key] = this.deepMerge(target[key] || {}, source[key]);
            }
            else if (source[key] !== undefined) {
                result[key] = source[key];
            }
        }
        return result;
    }
    async processComplexOperation(eventType, data) {
        // Simulate complex type processing
        const processed = this.dataProcessor.process(data);
        await this.eventSystem.emit(eventType, data);
        return this.typeChecker.validate(processed);
    }
    getTypedState(section) {
        return this.state[section];
    }
    async updateState(section, update) {
        const currentSection = this.getTypedState(section);
        const updatedSection = this.deepMerge(currentSection, update);
        // Type-safe state update
        this.state = {
            ...this.state,
            [section]: updatedSection,
        };
    }
}
// Complex usage examples that stress the type checker
export async function demonstrateComplexTypes() {
    const app = new Application({
        user: {
            profile: {
                name: 'Test User',
                email: 'test@example.com',
            },
        },
    });
    // Complex type inference and checking
    const userProfile = app.getTypedState('user');
    await app.updateState('data', {
        projects: [{
                id: '1',
                name: 'Test Project',
                description: 'A test project',
                status: 'active',
                members: [],
                metadata: {},
            }],
    });
    // Complex event processing
    await app.processComplexOperation('project:created', {
        project: {
            id: '1',
            name: 'New Project',
            description: 'Description',
            status: 'active',
            members: [],
            metadata: {},
        },
    });
    console.log('Complex type operations completed successfully');
}
//# sourceMappingURL=index.js.map