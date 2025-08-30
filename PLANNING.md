# PLANNING.md
## Technical Planning & Architecture

### Project: Church Attendance Management System (Next.js Migration)

## Architecture Overview

### System Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Client (Web)  │────│  Next.js App    │────│  Google Sheets  │
│   - React UI    │    │  - API Routes   │    │  - Members      │
│   - State Mgmt  │    │  - Auth         │    │  - Attendance   │
│   - Caching     │    │  - Middleware   │    │  - Users        │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         └───────────────────────┼─────────────────┐
                                 │                 │
                    ┌─────────────────┐  ┌─────────────────┐
                    │  Email Service  │  │  PDF Generator  │
                    │  - Nodemailer   │  │  - React PDF    │
                    └─────────────────┘  └─────────────────┘
```

### Technology Stack

#### Frontend
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript 5+
- **Styling**: Tailwind CSS 3+
- **UI Components**: shadcn/ui + Radix UI
- **State Management**: Zustand
- **Forms**: React Hook Form + Zod
- **Charts**: Recharts
- **Icons**: Lucide React
- **Date Handling**: date-fns

#### Backend/API
- **Runtime**: Node.js (Serverless functions)
- **Authentication**: NextAuth.js
- **API**: Next.js API Routes
- **Validation**: Zod schemas
- **PDF Generation**: @react-pdf/renderer
- **Email**: Nodemailer

#### External Services
- **Database**: Google Sheets API v4
- **Authentication**: Custom credential provider
- **Email Delivery**: SMTP or SendGrid
- **Hosting**: Vercel

## File Structure

```
church-attendance-nextjs/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth route group
│   │   ├── login/                
│   │   └── password-change/      
│   ├── (dashboard)/              # Protected routes
│   │   ├── admin/                
│   │   ├── analytics/            
│   │   ├── attendance/           
│   │   ├── history/              
│   │   ├── members/              
│   │   ├── reports/              
│   │   └── users/                
│   ├── api/                      # API routes
│   │   ├── auth/                 
│   │   ├── members/              
│   │   ├── attendance/           
│   │   ├── reports/              
│   │   ├── admin/                
│   │   └── users/                
│   ├── globals.css               
│   ├── layout.tsx                
│   ├── page.tsx                  # Dashboard/home
│   └── not-found.tsx             
├── components/                   # Reusable components
│   ├── ui/                       # shadcn/ui components
│   ├── forms/                    # Form components
│   ├── charts/                   # Chart components
│   ├── layout/                   # Layout components
│   └── features/                 # Feature-specific components
│       ├── attendance/           
│       ├── members/              
│       ├── reports/              
│       └── analytics/            
├── lib/                          # Utilities and configurations
│   ├── auth.ts                   # NextAuth config
│   ├── db/                       # Database utilities
│   │   ├── google-sheets.ts      
│   │   ├── cache.ts              
│   │   └── models.ts             
│   ├── utils/                    
│   │   ├── validation.ts         # Zod schemas
│   │   ├── formatting.ts         
│   │   ├── date-utils.ts         
│   │   └── pdf-generator.ts      
│   └── constants.ts              
├── hooks/                        # Custom React hooks
├── store/                        # Zustand stores
├── types/                        # TypeScript type definitions
├── middleware.ts                 # Next.js middleware
├── next.config.js                
├── tailwind.config.ts            
└── package.json                  
```

## Data Models

### User Model
```typescript
interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  createdDate: string;
  lastLogin?: string;
}

type UserRole = 'super_admin' | 'admin' | 'staff' | 'viewer';

interface UserPermissions {
  role: UserRole;
  permissions: Permission[];
}

type Permission = 
  | 'all'
  | 'view_dashboard' 
  | 'mark_attendance' 
  | 'manage_members'
  | 'view_analytics'
  | 'generate_reports'
  | 'view_history'
  | 'admin_panel';
```

### Member Model
```typescript
interface Member {
  id: string;
  membershipNumber?: string;
  fullName: string;
  group: string;
  email?: string;
  phone?: string;
  createdDate: string;
  updatedDate: string;
}

interface MemberGroup {
  name: string;
  description?: string;
  memberCount: number;
}
```

### Attendance Model
```typescript
interface AttendanceRecord {
  id: string;
  date: string; // ISO date string
  membershipNumber?: string;
  fullName: string;
  group: string;
  status: AttendanceStatus;
  timestamp: string; // ISO datetime string
}

type AttendanceStatus = 'present' | 'absent' | 'excused';

interface AttendanceSession {
  date: string;
  group?: string;
  attendees: AttendanceRecord[];
  totalCount: number;
}
```

## State Management Architecture

### Zustand Store Structure
```typescript
// stores/auth-store.ts
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Actions
  setUser: (user: User | null) => void;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

// stores/members-store.ts
interface MembersState {
  members: Member[];
  groups: MemberGroup[];
  loading: boolean;
  error: string | null;
  
  // Actions
  fetchMembers: () => Promise<void>;
  addMember: (member: Omit<Member, 'id'>) => Promise<void>;
  updateMember: (id: string, member: Partial<Member>) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;
  importMembers: (members: Member[]) => Promise<void>;
}

// stores/attendance-store.ts
interface AttendanceState {
  records: AttendanceRecord[];
  currentSession: AttendanceSession | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  fetchAttendance: (dateRange?: DateRange) => Promise<void>;
  markAttendance: (records: AttendanceRecord[]) => Promise<void>;
  updateAttendanceRecord: (id: string, record: Partial<AttendanceRecord>) => Promise<void>;
  deleteAttendanceRecord: (id: string) => Promise<void>;
}
```

## API Design

### API Route Structure
```
/api/auth/
  POST /login
  POST /logout  
  GET /session
  POST /change-password

/api/members/
  GET / (with pagination, search, filters)
  POST / (create member)
  PUT /[id] (update member)
  DELETE /[id] (delete member)
  POST /import (bulk import)
  GET /export (export CSV)

/api/attendance/
  GET / (with date range, filters)
  POST / (mark attendance)
  PUT /[id] (update record)
  DELETE /[id] (delete record)
  GET /summary (attendance statistics)

/api/reports/
  POST /generate (generate report)
  GET /types (available report types)
  POST /email (email report)

/api/admin/
  GET /health (system health)
  POST /cache/clear (clear cache)
  GET /diagnostics (system diagnostics)

/api/users/ (super admin only)
  GET / (list users)
  POST / (create user)
  PUT /[id] (update user)
  DELETE /[id] (delete user)
  POST /[id]/toggle-status (activate/deactivate)
```

### API Response Format
```typescript
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface ApiError {
  success: false;
  error: string;
  code?: string;
  details?: Record<string, any>;
}
```

## Database Layer (Google Sheets)

### Sheet Structure
```
Spreadsheet: "Church Attendance System"

Sheet 1: "Members"
- Columns: Membership Number, Full Name, Group, Email, Phone

Sheet 2: "Attendance" 
- Columns: Date, Membership Number, Full Name, Group, Status, Timestamp

Sheet 3: "Users"
- Columns: username, password_hash, salt, role, full_name, email, 
           created_date, last_login, is_active, must_change_password
```

### Google Sheets Integration Layer
```typescript
class GoogleSheetsService {
  // Connection management
  async initialize(): Promise<boolean>;
  async testConnection(): Promise<boolean>;
  
  // Member operations
  async getMembers(): Promise<Member[]>;
  async saveMember(member: Member): Promise<void>;
  async updateMember(id: string, member: Partial<Member>): Promise<void>;
  async deleteMember(id: string): Promise<void>;
  
  // Attendance operations
  async getAttendance(dateRange?: DateRange): Promise<AttendanceRecord[]>;
  async saveAttendance(records: AttendanceRecord[]): Promise<void>;
  async updateAttendanceRecord(id: string, record: Partial<AttendanceRecord>): Promise<void>;
  async deleteAttendanceRecord(id: string): Promise<void>;
  
  // User operations (super admin)
  async getUsers(): Promise<User[]>;
  async saveUser(user: User): Promise<void>;
  async updateUser(id: string, user: Partial<User>): Promise<void>;
  async deleteUser(id: string): Promise<void>;
}
```

### Caching Strategy
```typescript
interface CacheConfig {
  // Cache durations (in seconds)
  members: 300;      // 5 minutes
  attendance: 60;    // 1 minute  
  users: 600;        // 10 minutes
  reports: 1800;     // 30 minutes
}

class CacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
}
```

## Authentication & Authorization

### NextAuth Configuration
```typescript
// lib/auth.ts
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' }
      },
      authorize: async (credentials) => {
        // Custom authentication logic
        return await authenticateUser(credentials);
      }
    })
  ],
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.role = user.role;
        token.permissions = user.permissions;
      }
      return token;
    },
    session: async ({ session, token }) => {
      session.user.role = token.role;
      session.user.permissions = token.permissions;
      return session;
    }
  },
  pages: {
    signIn: '/login',
    error: '/auth/error'
  }
};
```

### Middleware Protection
```typescript
// middleware.ts
import { withAuth } from 'next-auth/middleware';

export default withAuth(
  function middleware(req) {
    // Route-specific authorization logic
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;
    
    // Admin routes
    if (pathname.startsWith('/admin') && !hasPermission(token, 'admin_panel')) {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }
    
    // User management (super admin only)
    if (pathname.startsWith('/users') && token?.role !== 'super_admin') {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token
    }
  }
);

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*', 
    '/users/:path*',
    '/api/admin/:path*',
    '/api/users/:path*'
  ]
};
```

## Component Architecture

### Component Hierarchy
```
App Layout
├── Header (Navigation, User Menu)
├── Sidebar (Navigation Menu)
└── Main Content
    ├── Dashboard
    │   ├── MetricCards
    │   ├── AttendanceChart
    │   ├── RecentActivity
    │   └── QuickActions
    ├── Attendance
    │   ├── AttendanceForm
    │   ├── MemberSearch
    │   ├── GroupFilter
    │   └── AttendanceList
    ├── Members
    │   ├── MemberForm
    │   ├── MemberList
    │   ├── ImportDialog
    │   └── ExportButton
    ├── Analytics
    │   ├── DateRangePicker
    │   ├── ChartContainer
    │   ├── MetricsGrid
    │   └── FilterControls
    └── Reports
        ├── ReportTypeSelector
        ├── ReportPreview
        ├── ExportOptions
        └── EmailForm
```

### Reusable Components
```typescript
// components/ui/ (from shadcn/ui)
- Button, Input, Select, Dialog, Table, etc.

// components/forms/
- FormField, ValidationMessage, FormSubmit
- MemberForm, AttendanceForm, UserForm

// components/charts/
- LineChart, BarChart, PieChart, MetricCard

// components/layout/
- Header, Sidebar, Footer, BreadcrumbNav
- PageHeader, ContentWrapper, LoadingSpinner

// components/features/
- MemberSearch, AttendanceMarker, ReportGenerator
- DataTable, Pagination, BulkActions
```

## Performance Optimization Strategy

### Code Splitting
```typescript
// Lazy load heavy components
const ReportsPage = lazy(() => import('./reports/page'));
const AnalyticsPage = lazy(() => import('./analytics/page'));
const ChartComponent = lazy(() => import('@/components/charts/chart-component'));

// Route-based splitting (automatic with App Router)
// Feature-based splitting for large components
```

### Data Loading Patterns
```typescript
// Server Components for initial data
export default async function MembersPage() {
  const members = await getMembers(); // Server-side fetch
  return <MembersList initialData={members} />;
}

// Client Components for interactive data
'use client';
export function MembersList({ initialData }: { initialData: Member[] }) {
  const [members, setMembers] = useState(initialData);
  // Client-side interactions
}
```

### Caching Strategy
```typescript
// API Route caching
export async function GET() {
  const cached = await cache.get('members');
  if (cached) return NextResponse.json(cached);
  
  const data = await fetchMembers();
  await cache.set('members', data, 300); // 5 minutes
  return NextResponse.json(data);
}

// Client-side caching with SWR-like pattern
const { data, error, mutate } = useMembers({
  revalidateOnFocus: false,
  dedupingInterval: 60000 // 1 minute
});
```

## Testing Strategy

### Test Structure
```
__tests__/
├── components/           # Component tests
├── pages/               # Page tests  
├── api/                 # API route tests
├── lib/                 # Utility tests
└── e2e/                 # End-to-end tests

jest.config.js
playwright.config.ts
```

### Testing Patterns
```typescript
// Component Testing
describe('AttendanceForm', () => {
  it('should render member selection', () => {
    render(<AttendanceForm members={mockMembers} />);
    expect(screen.getByText('Select Members')).toBeInTheDocument();
  });
  
  it('should handle form submission', async () => {
    const mockSubmit = jest.fn();
    render(<AttendanceForm onSubmit={mockSubmit} />);
    
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));
    await waitFor(() => expect(mockSubmit).toHaveBeenCalled());
  });
});

// API Testing
describe('/api/members', () => {
  it('should return members list', async () => {
    const req = new NextRequest('http://localhost/api/members');
    const response = await GET(req);
    const data = await response.json();
    
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
  });
});
```

## Deployment Architecture

### Environment Configuration
```bash
# Development
NODE_ENV=development
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=dev-secret

# Production
NODE_ENV=production  
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=production-secret-key
```

### Vercel Deployment
```json
// vercel.json
{
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "env": {
    "NEXTAUTH_SECRET": "@nextauth-secret",
    "GOOGLE_SHEETS_CLIENT_EMAIL": "@google-sheets-client-email"
  }
}
```

### Performance Monitoring
```typescript
// lib/monitoring.ts
export function trackPageView(url: string) {
  // Analytics tracking
}

export function trackError(error: Error, context: Record<string, any>) {
  // Error tracking (Sentry, LogRocket, etc.)
}

export function trackPerformance(metric: string, value: number) {
  // Performance monitoring
}
```

## Migration Strategy

### Data Migration Plan
1. **No database migration needed** - continuing with Google Sheets
2. **API compatibility** - maintain existing sheet structure  
3. **Authentication migration** - recreate user accounts in new system
4. **Testing phase** - parallel running during transition
5. **Rollback plan** - maintain Streamlit version during initial deployment

### Feature Migration Priority
1. **Core Authentication** - Must work first
2. **Member Management** - High usage feature
3. **Attendance Marking** - Primary functionality  
4. **Basic Dashboard** - Daily usage
5. **Reports & Analytics** - Important but less frequent
6. **Admin Features** - Administrative tasks

### Rollout Strategy
1. **Alpha**: Internal testing with core team
2. **Beta**: Limited user group testing
3. **Staging**: Full feature testing with real data
4. **Production**: Gradual rollout with fallback option
5. **Full Migration**: Complete switch after validation