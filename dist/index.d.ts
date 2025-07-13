import { DeepPartial, ComplexConditional, RoutePattern, CombineAPIs } from './complex-types.js';
interface ApplicationState {
    user: {
        id: string;
        profile: {
            name: string;
            email: string;
            preferences: {
                theme: 'light' | 'dark' | 'auto';
                language: string;
                notifications: {
                    email: boolean;
                    push: boolean;
                    sms: boolean;
                };
            };
            permissions: {
                read: string[];
                write: string[];
                admin: string[];
            };
        };
        session: {
            token: string;
            expiresAt: Date;
            lastActivity: Date;
            device: string;
        };
    };
    data: {
        projects: Array<{
            id: string;
            name: string;
            description: string;
            status: 'active' | 'archived' | 'draft';
            members: Array<{
                userId: string;
                role: 'owner' | 'admin' | 'member' | 'viewer';
                joinedAt: Date;
            }>;
            metadata: Record<string, unknown>;
        }>;
        tasks: Array<{
            id: string;
            projectId: string;
            title: string;
            description: string;
            priority: 'low' | 'medium' | 'high' | 'urgent';
            status: 'todo' | 'in_progress' | 'review' | 'done';
            assignee: string | null;
            tags: string[];
            dueDate: Date | null;
            createdAt: Date;
            updatedAt: Date;
        }>;
    };
    ui: {
        currentRoute: string;
        modals: Array<{
            id: string;
            type: string;
            props: Record<string, unknown>;
            isOpen: boolean;
        }>;
        notifications: Array<{
            id: string;
            type: 'info' | 'success' | 'warning' | 'error';
            message: string;
            timestamp: Date;
            read: boolean;
        }>;
        loading: Record<string, boolean>;
    };
}
type PartialState = DeepPartial<ApplicationState>;
type UserAPI = CombineAPIs<{
    getProfile: ApplicationState['user']['profile'];
    updateProfile: ApplicationState['user']['profile'];
    getPermissions: ApplicationState['user']['profile']['permissions'];
}>;
type ProjectAPI = CombineAPIs<{
    listProjects: ApplicationState['data']['projects'];
    createProject: ApplicationState['data']['projects'][0];
    updateProject: ApplicationState['data']['projects'][0];
    deleteProject: {
        success: boolean;
    };
}>;
type AppRoutes = '/dashboard' | '/projects/:projectId' | '/projects/:projectId/tasks/:taskId' | '/settings/profile' | '/settings/notifications' | '/admin/users/:userId';
type ParsedRoutes = {
    [K in AppRoutes]: RoutePattern<K>;
};
interface EventMap {
    'user:login': {
        userId: string;
        timestamp: Date;
    };
    'user:logout': {
        userId: string;
        reason: string;
    };
    'project:created': {
        project: ApplicationState['data']['projects'][0];
    };
    'project:updated': {
        projectId: string;
        changes: Partial<ApplicationState['data']['projects'][0]>;
    };
    'task:created': {
        task: ApplicationState['data']['tasks'][0];
    };
    'task:updated': {
        taskId: string;
        changes: Partial<ApplicationState['data']['tasks'][0]>;
    };
    'ui:notification': {
        notification: ApplicationState['ui']['notifications'][0];
    };
}
export declare class Application {
    private state;
    private eventSystem;
    private dataProcessor;
    private typeChecker;
    constructor(initialState: PartialState);
    private initializeState;
    private deepMerge;
    processComplexOperation<T extends keyof EventMap>(eventType: T, data: EventMap[T]): Promise<ComplexConditional<EventMap[T]>>;
    getTypedState<K extends keyof ApplicationState>(section: K): ApplicationState[K];
    updateState<K extends keyof ApplicationState>(section: K, update: DeepPartial<ApplicationState[K]>): Promise<void>;
}
export declare function demonstrateComplexTypes(): Promise<void>;
export { ApplicationState, UserAPI, ProjectAPI, ParsedRoutes, EventMap };
//# sourceMappingURL=index.d.ts.map