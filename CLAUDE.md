# CLAUDE.md
## Instructions for Claude Code Development

### Project Overview
This is a Church Attendance Management System built with Next.js 14, React, TypeScript, and Tailwind CSS. The system migrates from a Streamlit application to provide better performance, user experience, and maintainability.

### ✅ Current Implementation Status

#### Phase 1: Core Infrastructure & Setup ✅ COMPLETED

##### 1.1 - Project Initialization ✅ COMPLETED
- ✅ Next.js 14 project initialized with TypeScript and strict mode
- ✅ Tailwind CSS v4 configured with shadcn/ui compatibility
- ✅ shadcn/ui installed and configured (utils, components.json, CSS variables)
- ✅ ESLint and Prettier configured for code quality
- ✅ Environment variables structure (.env.example, .env.local)
- ✅ Complete folder structure following Next.js App Router conventions
- ✅ TypeScript interfaces for User, Member, AttendanceRecord, etc.
- ✅ Constants defined for roles, permissions, routes
- ✅ Authentication middleware configured

##### 1.2 - UI Foundation ✅ COMPLETED
- ✅ Core shadcn/ui components installed (Button, Card, Input, Table, etc.)
- ✅ Design system tokens created with church-appropriate color palette
- ✅ Responsive Header component with user menu and notifications
- ✅ Collapsible Sidebar with role-based navigation
- ✅ Footer component with links and branding
- ✅ DashboardLayout component integrating all layout pieces
- ✅ Loading states (Spinner, Skeleton, Page/Section loading)
- ✅ Error boundary with development error details
- ✅ Empty state component for no-data scenarios

##### 1.3 - Authentication System ✅ COMPLETED
- ✅ NextAuth.js configured with custom credential provider  
- ✅ Login page with React Hook Form + Zod validation
- ✅ Password change page with security requirements
- ✅ Protected route middleware with role-based permissions
- ✅ JWT session management with user roles and permissions
- ✅ Error boundaries and loading states
- ✅ Responsive design with demo credentials
- ✅ Development server tested successfully

##### 1.4 - Google Sheets Integration ✅ COMPLETED
- ✅ Google Sheets API v4 service with googleapis library
- ✅ UserRepository with full CRUD operations
- ✅ Database service factory (Google Sheets + Mock data fallback)
- ✅ Comprehensive caching system with TTL support
- ✅ Rate limiting for API compliance (100 requests/100 seconds)
- ✅ Exponential backoff retry logic with jitter
- ✅ Connection status API endpoint

#### Phase 2: Core Features Migration ✅ COMPLETED

##### 2.1 - User Management System ✅ COMPLETED
- ✅ Extended User interface with comprehensive tracking fields
- ✅ Complete user CRUD API routes with role-based permissions
- ✅ User management dashboard with real-time statistics
- ✅ Create/Edit user dialogs with form validation and role assignment
- ✅ User status toggle (activate/deactivate) functionality
- ✅ Role modification with super admin protection
- ✅ User deletion with safety checks (last super admin protection)
- ✅ Advanced permission system with granular access control

##### 2.2 - Member Management System ✅ COMPLETED
- ✅ Enhanced Member interface with comprehensive profile fields
- ✅ Complete member CRUD API with validation and permissions
- ✅ Member management dashboard with statistics and filtering
- ✅ Create/Edit member dialogs with full form validation
- ✅ Group management system with CRUD operations and color coding
- ✅ Advanced search and filtering across all member fields
- ✅ Status management (Active/Inactive/Transferred)
- ✅ Mock data integration for development testing
- ✅ Responsive design for all screen sizes

##### 2.3 - Attendance Tracking System ✅ COMPLETED
- ✅ Enhanced AttendanceRecord and AttendanceSession interfaces
- ✅ Comprehensive attendance API routes with bulk operations
- ✅ Main attendance dashboard with session overview and statistics
- ✅ Create session dialog with template-based session names
- ✅ Complete attendance marking interface with member search
- ✅ Individual session detail views with comprehensive statistics
- ✅ Dual repository pattern (Google Sheets + Mock data)
- ✅ Role-based permissions and validation throughout

#### Phase 3: Analytics & Reporting ✅ COMPLETED

##### 3.1 - Advanced Analytics Dashboard ✅ COMPLETED
- ✅ Comprehensive analytics data models with intelligent insights
- ✅ Advanced API routes for trends, engagement, and group analysis
- ✅ Main analytics dashboard with executive-level KPI overview
- ✅ Detailed member engagement tracking with sophisticated scoring algorithms
- ✅ Group performance analysis with comparative rankings
- ✅ Interactive Recharts visualizations (Line, Bar, Pie charts)
- ✅ AI-powered insights engine with actionable recommendations
- ✅ Flexible date range filtering and multi-dimensional analysis

##### 3.2 - Reporting System ✅ UI COMPLETED
- ✅ Report template system with pre-built templates
- ✅ Report generation UI with comprehensive configuration options
- ✅ Template-based report creation (Attendance, Engagement, Growth, Comparison)
- ✅ Report parameter configuration with date ranges and filters
- ✅ Report history management and download interface
- ✅ Mock report generation workflow implemented

#### 🎯 NEXT: Phase 2.4 - Basic Dashboard & Phase 3.3 - PDF Generation
Ready to build the main dashboard and implement actual PDF/Excel export functionality.

#### Current Architecture Implemented
```
├── app/ (Next.js App Router structure)
│   ├── (auth)/ - login, password-change routes
│   ├── (dashboard)/ - protected dashboard routes
│   └── api/ - API endpoints structure
├── components/
│   ├── ui/ - 12+ shadcn/ui components + custom loading/error states
│   ├── layout/ - Header, Sidebar, Footer, DashboardLayout
│   ├── forms/, charts/ - organized by purpose
│   └── features/ - feature-specific components
├── lib/ - utilities, constants, design tokens
├── hooks/, store/, types/ - organized architecture
└── middleware.ts - authentication & authorization ready
```

#### Phase 4: Optimization & Enhancement ✅ COMPLETED

##### 4.1 - Performance Optimizations ✅ COMPLETED
- ✅ CacheManager with TTL-based caching system
- ✅ Performance monitoring utilities with metrics tracking
- ✅ Custom hooks for cached data fetching (useMembers, useAttendanceStats)
- ✅ Database operation performance tracking
- ✅ Component render performance measurement
- ✅ API response time monitoring with percentile calculations
- ✅ Memory usage tracking and optimization recommendations

##### 4.2 - Error Handling Improvements ✅ COMPLETED
- ✅ Enhanced ErrorBoundary with retry and recovery options
- ✅ AsyncErrorBoundary for handling promise rejections
- ✅ Error reporting and logging system
- ✅ withErrorBoundary HOC for component wrapping
- ✅ useErrorHandler hook for functional components
- ✅ Comprehensive error UI with copy error details
- ✅ Development-mode error details display

##### 4.3 - User Preferences System ✅ COMPLETED
- ✅ Comprehensive preferences schema with Zod validation
- ✅ UserPreferences types covering UI, dashboard, attendance, reports, notifications, privacy
- ✅ Local storage with server sync for preferences persistence
- ✅ useUserPreferences hook with automatic theme application
- ✅ PreferencesProvider context for app-wide access
- ✅ Preferences API routes for server-side persistence
- ✅ Settings page with tabbed interface for all preference categories
- ✅ Import/export functionality for preferences backup
- ✅ Responsive preferences UI with real-time updates

##### 4.4 - Data Integrity System ✅ COMPLETED
- ✅ DataIntegrityChecker with comprehensive validation rules
- ✅ Duplicate record detection and auto-fix capabilities
- ✅ Orphaned record identification and cleanup
- ✅ Invalid date validation and reporting
- ✅ Missing member analysis for active members
- ✅ Status consistency checking and correction
- ✅ Session count mismatch detection and recalculation
- ✅ Data integrity API with filtering and fix operations
- ✅ Admin data integrity dashboard with actionable insights
- ✅ Severity-based issue categorization and prioritization

#### Components Created
- **Layout**: Header (responsive with user menu), Sidebar (collapsible, role-based), Footer, DashboardLayout
- **UI**: LoadingSpinner, Skeleton variations, ErrorBoundary, EmptyState
- **Design**: Church-themed color palette, typography, spacing tokens
- **Performance**: CacheManager, PerformanceMonitor, cached data hooks
- **Error Handling**: ErrorBoundary, AsyncErrorBoundary, error reporting
- **Preferences**: User preferences system with comprehensive settings management
- **Data Integrity**: Complete data validation and repair system

### Development Guidelines

#### Code Style & Standards
- **Language**: TypeScript with strict mode enabled
- **Formatting**: Use Prettier with default settings
- **Linting**: ESLint with Next.js recommended rules
- **Naming Conventions**:
  - Components: PascalCase (e.g., `AttendanceForm`)
  - Functions: camelCase (e.g., `markAttendance`)
  - Constants: UPPER_SNAKE_CASE (e.g., `USER_ROLES`)
  - Files: kebab-case (e.g., `attendance-form.tsx`)

#### Architecture Patterns
- **File Structure**: Follow Next.js 14 App Router conventions
- **Component Structure**: 
  - Use functional components with hooks
  - Separate logic into custom hooks when appropriate
  - Keep components focused and single-purpose
- **State Management**: Use Zustand for global state, React state for local component state
- **Data Fetching**: Use Next.js App Router patterns with server components where possible

#### Key Technologies
```typescript
// Core Stack
- Next.js 14+ (App Router)
- React 18+
- TypeScript 5+
- Tailwind CSS 3+

// UI Components
- shadcn/ui components
- Lucide React icons
- Radix UI primitives

// Forms & Validation
- React Hook Form
- Zod schemas

// Data Visualization
- Recharts for charts
- @react-pdf/renderer for PDF generation

// Utilities
- date-fns for date handling
- clsx for conditional classes
```

### Component Guidelines

#### UI Components Structure
```typescript
// Example component structure
interface ComponentProps {
  // Define props with JSDoc comments
  /** Description of the prop */
  propName: string;
}

export function ComponentName({ propName }: ComponentProps) {
  // Hooks at top
  const [state, setState] = useState();
  
  // Event handlers
  const handleEvent = useCallback(() => {
    // Implementation
  }, [dependencies]);
  
  // Render
  return (
    <div className="space-y-4">
      {/* JSX */}
    </div>
  );
}
```

#### Form Components
- Use React Hook Form with Zod validation
- Create reusable form fields
- Implement proper error handling and display
- Use optimistic updates where appropriate

### Data Management

#### Google Sheets Integration
- Maintain existing API structure compatibility
- Implement proper error handling and retries
- Use caching to improve performance
- Handle rate limiting gracefully

#### State Management Patterns
```typescript
// Zustand store structure
interface AppState {
  // Auth state
  user: User | null;
  isAuthenticated: boolean;
  
  // Data state
  members: Member[];
  attendance: AttendanceRecord[];
  
  // UI state
  loading: boolean;
  error: string | null;
  
  // Actions
  setUser: (user: User | null) => void;
  // ... other actions
}
```

### Security Implementation

#### Authentication & Authorization
- Use NextAuth.js for authentication
- Implement role-based access control
- Store sensitive data securely
- Validate permissions on both client and server

#### Data Protection
- Sanitize all user inputs
- Use HTTPS in production
- Implement CSRF protection
- Follow OWASP security guidelines

### Performance Optimization

#### Loading Patterns
- Use Suspense boundaries for async components
- Implement skeleton loading states
- Use React.lazy for code splitting
- Optimize images with Next.js Image component

#### Caching Strategies
- Use Next.js caching where appropriate
- Implement client-side caching for frequently accessed data
- Use SWR or React Query patterns for data fetching
- Cache Google Sheets responses

### Error Handling

#### Error Boundary Implementation
```typescript
// Implement error boundaries for robust error handling
class ErrorBoundary extends Component {
  // Standard error boundary pattern
}

// Use error boundaries around major sections
<ErrorBoundary fallback={<ErrorFallback />}>
  <ComponentTree />
</ErrorBoundary>
```

#### API Error Handling
- Implement retry logic for failed requests
- Show meaningful error messages to users
- Log errors for debugging
- Graceful degradation when services fail

### Testing Strategy

#### Testing Patterns
```typescript
// Component testing
describe('ComponentName', () => {
  it('should render correctly', () => {
    render(<ComponentName />);
    // Assertions
  });
  
  it('should handle user interactions', async () => {
    // User interaction tests
  });
});

// API testing
describe('API Route', () => {
  it('should handle valid requests', async () => {
    // API tests
  });
});
```

#### Test Categories
- Unit tests for utilities and pure functions
- Component tests for React components
- Integration tests for API routes
- E2E tests for critical user journeys

### Accessibility Requirements

#### Standards Compliance
- Follow WCAG 2.1 AA standards
- Use semantic HTML elements
- Implement proper ARIA labels
- Ensure keyboard navigation works
- Test with screen readers

#### Implementation Patterns
```typescript
// Accessible form example
<label htmlFor="member-name" className="sr-only">
  Member Name
</label>
<input
  id="member-name"
  type="text"
  aria-describedby="name-help"
  className="..."
/>
<div id="name-help" className="text-sm text-gray-600">
  Enter the full name of the member
</div>
```

### Mobile-First Design

#### Responsive Patterns
- Design for mobile first, enhance for desktop
- Use Tailwind's responsive utilities
- Test on actual mobile devices
- Optimize touch targets (minimum 44px)

#### Mobile Considerations
- Minimize data usage
- Optimize for slower networks
- Use appropriate input types
- Consider thumb-friendly navigation

### API Design

#### Route Structure
```
/api/auth/[...nextauth]     - Authentication
/api/members                - Member management
/api/attendance             - Attendance operations  
/api/reports               - Report generation
/api/admin                 - Admin operations
```

#### Response Patterns
```typescript
// Standard API response structure
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
```

### Environment Configuration

#### Required Environment Variables
```bash
# Authentication
NEXTAUTH_SECRET=
NEXTAUTH_URL=

# Google Sheets API
GOOGLE_SHEETS_PRIVATE_KEY=
GOOGLE_SHEETS_CLIENT_EMAIL=
GOOGLE_SHEETS_CLIENT_ID=
SPREADSHEET_ID=

# Email (Optional)
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
```

### Development Workflow

#### Git Conventions
- Use conventional commits
- Create feature branches from main
- Write descriptive commit messages
- Keep commits focused and atomic

#### Code Review Checklist
- [ ] TypeScript errors resolved
- [ ] Tests added/updated
- [ ] Accessibility considerations addressed
- [ ] Performance implications considered
- [ ] Security implications reviewed
- [ ] Documentation updated

### Deployment Considerations

#### Build Optimization
- Enable Next.js optimizations
- Optimize bundle size
- Use environment-specific configurations
- Test production builds locally

#### Monitoring & Logging
- Implement error tracking
- Monitor performance metrics
- Log important user actions
- Set up health checks

### Migration Notes

#### From Streamlit
- Maintain feature parity during migration
- Preserve existing data structures
- Keep Google Sheets integration compatible
- Test thoroughly before switching users

#### Data Migration
- No database migration needed (using Google Sheets)
- Ensure API compatibility
- Verify data integrity after migration
- Plan for rollback if needed

### Documentation Standards

#### Code Documentation
- Use JSDoc for functions and components
- Document complex business logic
- Include usage examples
- Keep documentation up to date

#### README Updates
- Include setup instructions
- Document API endpoints
- Provide troubleshooting guide
- List all dependencies
- Update claude.md and task.md and continue with the rest of the tasks