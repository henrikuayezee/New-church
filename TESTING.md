# 🧪 Testing Guide - Church Attendance Management System

## Quick Start Testing

### Option 1: Automatic Server Start (Recommended)
```bash
# Run all tests (Playwright starts the server automatically)
npm test

# Run with visible browser
npm run test:headed

# Run interactive UI mode
npm run test:ui
```

### Option 2: Manual Server Start (If Automatic Fails)
```bash
# Terminal 1: Start the development server
npm run dev

# Terminal 2: Run tests against running server
npm run test:manual
npm run test:manual:headed
npm run test:manual:ui
```

## 🔧 Troubleshooting Common Issues

### Issue: "Timed out waiting 120000ms from config.webServer"

**Problem**: The Next.js development server is taking too long to start.

**Solutions**:

#### Solution 1: Use Manual Testing
```bash
# Start server manually first
npm run dev

# Wait for "Ready in X.Xs" message, then run tests
npm run test:manual
```

#### Solution 2: Check for Port Conflicts
```bash
# Check if port 3000 is already in use
netstat -ano | findstr :3000

# If something is using port 3000, kill it or use a different port
# Kill process: taskkill /PID <process_id> /F
```

#### Solution 3: Clear Next.js Cache
```bash
# Clear Next.js cache and node_modules
rmdir /s .next
rmdir /s node_modules
npm install
```

#### Solution 4: Use Build Instead of Dev
```bash
# Build and start production server
npm run build
npm start

# Run tests against production build
npm run test:manual
```

### Issue: "Error: ECONNREFUSED localhost:3000"

**Problem**: Server is not running or not accessible.

**Solutions**:
```bash
# Make sure server is running
npm run dev

# Check server is accessible
curl http://localhost:3000
# or open http://localhost:3000 in browser

# Run tests
npm run test:manual
```

### Issue: Tests are flaky or failing randomly

**Problem**: Race conditions or timing issues.

**Solutions**:
```bash
# Run tests with retry
npm test -- --retries=3

# Run tests one at a time
npm test -- --workers=1

# Run specific failing test with debug
npm run test:debug -- --grep "test name"
```

## 🎯 Running Specific Test Suites

```bash
# Authentication tests only
npm run test:auth

# Role-based access control
npm run test:rbac

# UI components
npm run test:ui-components

# Responsive design
npm run test:responsive

# Single test file
npx playwright test auth.test.ts

# Single test by name
npx playwright test --grep "should login successfully"
```

## 🐛 Debugging Tests

### Debug Mode
```bash
# Debug all tests
npm run test:debug

# Debug specific test
npx playwright test auth.test.ts --debug

# Debug with headed browser
npx playwright test --headed --debug
```

### View Test Reports
```bash
# Show HTML report after tests
npm run test:report

# Generate and show report
npx playwright test --reporter=html
npm run test:report
```

### Screenshots and Videos
Tests automatically capture:
- **Screenshots** on failure
- **Videos** on failure  
- **Traces** on retry

Find them in: `test-results/` directory

## 📊 Test Coverage

| Test Suite | Tests | What It Covers |
|------------|-------|----------------|
| **auth.test.ts** | 18 | Login, password change, validation |
| **role-based-access.test.ts** | 16 | Permissions, route protection |
| **ui-components.test.ts** | 22 | Layout, dashboard, forms |
| **responsive-design.test.ts** | 20+ | Mobile, tablet, desktop layouts |

## 🌐 Browser Testing

Tests run on:
- ✅ **Chrome** (Chromium)
- ✅ **Firefox** 
- ✅ **Safari** (WebKit)
- ✅ **Mobile Chrome** (Pixel 5)
- ✅ **Mobile Safari** (iPhone 12)

### Run Single Browser
```bash
# Chrome only
npx playwright test --project=chromium

# Firefox only  
npx playwright test --project=firefox

# Mobile only
npx playwright test --project="Mobile Chrome"
```

## 📱 Responsive Testing

Tests multiple viewports:
- **Mobile**: 375px (iPhone SE)
- **Tablet**: 768px (iPad)  
- **Desktop**: 1920px (Full HD)

### Test Specific Viewport
```bash
# Mobile responsive tests
npm run test:responsive -- --grep "Mobile"

# Tablet tests
npm run test:responsive -- --grep "Tablet"

# Desktop tests
npm run test:responsive -- --grep "Desktop"
```

## 🔑 Test User Accounts

The system uses these test accounts:

| Role | Username | Password | Access Level |
|------|----------|----------|-------------|
| **Super Admin** | `admin` | `admin123` | Full system access |
| **Admin** | `pastor` | `pastor123` | All features except user management |
| **Staff** | `staff` | `staff123` | Basic features + forced password change |

## 💡 Performance Tips

### Faster Test Runs
```bash
# Run fewer browsers
npx playwright test --project=chromium

# Run in parallel (default)
npx playwright test --workers=4

# Skip slow tests
npx playwright test --grep-invert "slow"
```

### Development Testing
```bash
# Watch mode (reruns on file changes)
npx playwright test --ui

# Test specific component while developing
npx playwright test ui-components.test.ts --headed
```

## 🚀 CI/CD Integration

For continuous integration:

```bash
# CI-optimized run
CI=true npm test

# Generate JUnit report for CI
npx playwright test --reporter=junit
```

## ✅ Expected Results

### Successful Test Run Should Show:
- ✅ All authentication flows working
- ✅ Proper role-based access control
- ✅ Responsive layouts on all devices
- ✅ UI components rendering correctly
- ✅ No console errors
- ✅ Performance within limits

### Test Output Example:
```
Running 80 tests using 5 workers

  ✓ [chromium] › auth.test.ts:16:7 › should display login page correctly (2.1s)
  ✓ [chromium] › auth.test.ts:31:7 › should show validation errors for empty form (1.8s)
  ✓ [chromium] › auth.test.ts:75:7 › should successfully login with super admin (3.2s)
  ...

  80 passed (2.5m)

Reports:
  HTML report: playwright-report/index.html
```

## 🔍 Manual Testing Checklist

If automated tests fail, manually verify:

### ✅ Authentication
- [ ] Login page loads at `/login`
- [ ] Can login with `admin`/`admin123`
- [ ] Invalid credentials show error
- [ ] Password visibility toggle works
- [ ] Staff user redirected to password change

### ✅ Navigation  
- [ ] Sidebar shows correct items for user role
- [ ] Mobile menu works on small screens
- [ ] All navigation links work
- [ ] User can logout successfully

### ✅ Responsive Design
- [ ] Layout adapts to mobile (375px width)
- [ ] Tablet layout works (768px width)
- [ ] Desktop layout shows all features
- [ ] Touch interactions work on mobile

### ✅ Role-Based Access
- [ ] Super Admin can access `/dashboard/users`
- [ ] Admin cannot access user management  
- [ ] Staff cannot access analytics/reports
- [ ] Direct URLs respect permissions

## 📞 Getting Help

If tests continue to fail:

1. **Check the development server** is running properly
2. **Clear browser cache** and restart
3. **Update dependencies**: `npm install`
4. **Reinstall Playwright browsers**: `npx playwright install`
5. **Check system resources** - ensure adequate RAM/CPU
6. **Run tests individually** to isolate issues

The test suite is designed to be robust, but environmental factors can sometimes cause issues. Manual testing can always verify the application works correctly even if automated tests have problems.