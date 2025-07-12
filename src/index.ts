import {
  DeepReadonly,
  DeepPartial,
  DeepRequired,
  ComplexConditional,
  RoutePattern,
  APIResponse,
  CombineAPIs,
  TreeNode,
  TreePath,
  PrefixKeys,
  AsyncifyMethods,
  Head,
  Tail,
  Reverse,
  Zip
} from './complex-types.js';
import { createComplexDataProcessor } from './data-processor.js';
import { setupEventSystem } from './event-system.js';
import { initializeTypeChecker } from './type-checker.js';

// Complex application state type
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

// Apply complex type transformations
type ReadonlyState = DeepReadonly<ApplicationState>;
type PartialState = DeepPartial<ApplicationState>;
type RequiredState = DeepRequired<ApplicationState>;

// Complex API response types
type UserAPI = CombineAPIs<{
  getProfile: ApplicationState['user']['profile'];
  updateProfile: ApplicationState['user']['profile'];
  getPermissions: ApplicationState['user']['profile']['permissions'];
}>;

type ProjectAPI = CombineAPIs<{
  listProjects: ApplicationState['data']['projects'];
  createProject: ApplicationState['data']['projects'][0];
  updateProject: ApplicationState['data']['projects'][0];
  deleteProject: { success: boolean };
}>;

// Route pattern analysis
type AppRoutes = 
  | '/dashboard'
  | '/projects/:projectId'
  | '/projects/:projectId/tasks/:taskId'
  | '/settings/profile'
  | '/settings/notifications'
  | '/admin/users/:userId';

type ParsedRoutes = {
  [K in AppRoutes]: RoutePattern<K>;
};

// Complex event system types
interface EventMap {
  'user:login': { userId: string; timestamp: Date };
  'user:logout': { userId: string; reason: string };
  'project:created': { project: ApplicationState['data']['projects'][0] };
  'project:updated': { projectId: string; changes: Partial<ApplicationState['data']['projects'][0]> };
  'task:created': { task: ApplicationState['data']['tasks'][0] };
  'task:updated': { taskId: string; changes: Partial<ApplicationState['data']['tasks'][0]> };
  'ui:notification': { notification: ApplicationState['ui']['notifications'][0] };
}

// Main application class with complex type usage
export class Application {
  private state: ReadonlyState;
  private eventSystem: ReturnType<typeof setupEventSystem<EventMap>>;
  private dataProcessor: ReturnType<typeof createComplexDataProcessor>;
  private typeChecker: ReturnType<typeof initializeTypeChecker>;

  constructor(initialState: PartialState) {
    this.state = this.initializeState(initialState);
    this.eventSystem = setupEventSystem<EventMap>();
    this.dataProcessor = createComplexDataProcessor();
    this.typeChecker = initializeTypeChecker();
  }

  private initializeState(partial: PartialState): ReadonlyState {
    // Complex state initialization with type checking
    const defaultState: ApplicationState = {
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

    return this.deepMerge(defaultState, partial) as ReadonlyState;
  }

  private deepMerge<T extends Record<string, any>>(target: T, source: DeepPartial<T>): T {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(target[key] || {}, source[key] as any);
      } else if (source[key] !== undefined) {
        result[key] = source[key] as any;
      }
    }
    
    return result;
  }

  public async processComplexOperation<T extends keyof EventMap>(
    eventType: T,
    data: EventMap[T]
  ): Promise<ComplexConditional<EventMap[T]>> {
    // Simulate complex type processing
    const processed = this.dataProcessor.process(data);
    await this.eventSystem.emit(eventType, data);
    
    return this.typeChecker.validate(processed) as ComplexConditional<EventMap[T]>;
  }

  public getTypedState<K extends keyof ApplicationState>(
    section: K
  ): ApplicationState[K] {
    return this.state[section] as ApplicationState[K];
  }

  public async updateState<K extends keyof ApplicationState>(
    section: K,
    update: DeepPartial<ApplicationState[K]>
  ): Promise<void> {
    const currentSection = this.getTypedState(section);
    const updatedSection = this.deepMerge(currentSection, update);
    
    // Type-safe state update
    this.state = {
      ...this.state,
      [section]: updatedSection,
    } as ReadonlyState;
  }
}

// Complex usage examples that stress the type checker
export async function demonstrateComplexTypes(): Promise<void> {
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

// Export for testing
export { ApplicationState, UserAPI, ProjectAPI, ParsedRoutes, EventMap };