# E2E Testing with Playwright

This project uses Playwright for comprehensive end-to-end testing of the Church Attendance Management System.

## Test Suites

### 🔐 Authentication Tests (`auth.test.ts`)
- Login page validation and functionality
- Password visibility toggle
- Form validation (empty, invalid, short inputs)
- Successful login flows for all user roles
- Password change requirement flow
- Session management and logout

### 👥 Role-Based Access Control (`role-based-access.test.ts`)
- Route protection by user role
- Navigation visibility based on permissions
- Direct URL access restrictions
- Session security and concurrent sessions
- User role display and badges

### 🎨 UI Components (`ui-components.test.ts`)
- Layout components (Header, Sidebar, Footer)
- Dashboard components and stats cards
- Form components and validation
- Loading and error states
- Accessibility features
- Interactive elements and navigation

### 📱 Responsive Design (`responsive-design.test.ts`)
- Mobile responsive layouts (375px width)
- Tablet responsive layouts (768px width)
- Desktop layouts (1920px width)
- Cross-browser compatibility
- Orientation changes
- Performance across screen sizes

## Test Users

The tests use these pre-configured test accounts:

| Role | Username | Password | Permissions |
|------|----------|----------|-------------|
| **Super Admin** | `admin` | `admin123` | Full access to all features |
| **Admin** | `pastor` | `pastor123` | Most features except user management |
| **Staff** | `staff` | `staff123` | Basic features, forced password change |

## Running Tests

### Prerequisites
```bash
# Install dependencies
npm install

# Install Playwright browsers (if not done already)
npx playwright install
```

### Run All Tests
```bash
# Run all tests headless
npm test

# Run with browser UI visible
npm run test:headed

# Run with Playwright UI mode (interactive)
npm run test:ui
```

### Run Specific Test Suites
```bash
# Authentication tests only
npm run test:auth

# Role-based access control tests
npm run test:rbac

# UI component tests
npm run test:ui-components

# Responsive design tests
npm run test:responsive
```

### View Test Reports
```bash
# Show HTML report after tests complete
npm run test:report
```

## Browser Coverage

Tests run across multiple browsers:
- **Chromium** (Chrome/Edge)
- **Firefox**
- **WebKit** (Safari)
- **Mobile Chrome** (Pixel 5)
- **Mobile Safari** (iPhone 12)

## Test Configuration

Key configuration in `playwright.config.ts`:
- **Base URL**: `http://localhost:3000`
- **Auto-start dev server**: Tests automatically start the Next.js dev server
- **Screenshots**: Captured on failure
- **Videos**: Recorded on failure
- **Traces**: Collected on retry for debugging

## Expected Test Results

### ✅ Successful Tests Should:
- All authentication flows work correctly
- Role-based permissions properly enforced
- UI components render and function properly
- Responsive layouts work across all screen sizes
- No console errors or accessibility violations
- Performance within acceptable thresholds

### 🚫 Tests Should Catch:
- Broken login functionality
- Unauthorized access to protected routes
- UI components not rendering correctly
- Responsive layout issues
- Accessibility problems
- Performance regressions

## Development Testing

### During Development
```bash
# Run tests in watch mode during development
npm run test:ui

# Run specific test file while developing
npx playwright test auth.test.ts --headed
```

### Debugging Failed Tests
```bash
# Run with debug mode
npx playwright test --debug

# Run specific test with debug
npx playwright test auth.test.ts --debug

# View trace files
npx playwright show-trace trace.zip
```

## CI/CD Integration

For continuous integration, the tests can be run with:
```bash
# CI mode (no browser UI, retries on failure)
CI=true npm test
```

## Test Coverage

The test suite covers:
- **Authentication**: 15+ test cases
- **Authorization**: 20+ test cases  
- **UI Components**: 25+ test cases
- **Responsive Design**: 20+ test cases
- **Cross-browser**: 3 browsers + 2 mobile viewports

**Total**: 80+ comprehensive test scenarios ensuring the application works correctly across all supported environments and user roles.

## Maintenance

### Adding New Tests
1. Create test file in `/tests/` directory
2. Follow existing patterns for login helpers
3. Use descriptive test names and good assertions
4. Test both positive and negative scenarios
5. Include accessibility and responsive checks

### Updating Tests
When adding new features:
1. Update role permissions in test files
2. Add new UI components to component tests  
3. Test new responsive breakpoints
4. Update test user accounts as needed

## Troubleshooting

### Common Issues
- **Tests timing out**: Increase timeout in playwright.config.ts
- **Elements not found**: Check selectors and wait for visibility
- **Flaky tests**: Add proper waits and stable selectors
- **Browser issues**: Update browsers with `npx playwright install`

### Performance Tips
- Run tests in parallel (default)
- Use `test.describe.configure({ mode: 'parallel' })` for independent tests
- Avoid unnecessary waits and use proper expectations
- Clean up test data between runs