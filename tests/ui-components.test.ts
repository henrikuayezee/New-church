import { test, expect } from '@playwright/test';

const TEST_USERS = {
  superAdmin: { username: 'admin', password: 'admin123', displayName: 'System Administrator' },
  admin: { username: 'pastor', password: 'pastor123', displayName: 'Pastor Smith' },
};

async function loginAs(page: any, user: any) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(user.username);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/dashboard');
}

test.describe('Layout Components', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin);
  });

  test('Header component should display correctly', async ({ page }) => {
    // Check header elements
    await expect(page.locator('header')).toBeVisible();
    
    // Logo and title
    await expect(page.getByText('CA')).toBeVisible(); // Logo
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // Search bar (on desktop)
    await expect(page.getByPlaceholder('Search members, groups...')).toBeVisible();
    
    // User avatar and menu
    await expect(page.getByRole('button').filter({ hasText: 'SA' })).toBeVisible();
    
    // Notifications bell
    await expect(page.getByRole('button', { name: /Notifications/ })).toBeVisible();
  });

  test('User dropdown menu should work correctly', async ({ page }) => {
    // Click user avatar to open menu
    await page.getByRole('button').filter({ hasText: 'SA' }).click();
    
    // Check menu items
    await expect(page.getByText('System Administrator')).toBeVisible();
    await expect(page.getByText('super_admin')).toBeVisible();
    await expect(page.getByText('admin@church.com')).toBeVisible();
    
    // Menu options
    await expect(page.getByText('Profile')).toBeVisible();
    await expect(page.getByText('Settings')).toBeVisible();
    await expect(page.getByText('Log out')).toBeVisible();
    
    // Click outside to close menu
    await page.click('body');
    await expect(page.getByText('Profile')).not.toBeVisible();
  });

  test('Sidebar should display navigation items correctly', async ({ page }) => {
    // Check sidebar is visible
    await expect(page.locator('nav')).toBeVisible();
    
    // Navigation items for super admin
    const navItems = [
      'Dashboard',
      'Attendance', 
      'Members',
      'Analytics',
      'Reports',
      'History',
      'Admin',
      'Users'
    ];
    
    for (const item of navItems) {
      await expect(page.getByRole('link', { name: item })).toBeVisible();
    }
    
    // Check badges for restricted items
    await expect(page.getByText('Admin')).toBeVisible();
    await expect(page.getByText('Super Admin')).toBeVisible();
  });

  test('Sidebar collapse/expand functionality', async ({ page }) => {
    // Find the toggle button
    const toggleButton = page.getByRole('button').filter({ hasText: /ChevronLeft|ChevronRight/ });
    
    // Initially sidebar should be expanded (can see text)
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // Click to collapse
    await toggleButton.click();
    
    // Text should be hidden when collapsed
    await expect(page.getByText('Church Attendance')).not.toBeVisible();
    
    // Click to expand again
    await toggleButton.click();
    
    // Text should be visible again
    await expect(page.getByText('Church Attendance')).toBeVisible();
  });

  test('Footer should display correctly', async ({ page }) => {
    // Scroll to bottom to see footer
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    
    // Footer elements
    await expect(page.getByText(/© \d{4} Church Attendance System/)).toBeVisible();
    await expect(page.getByText('Built with')).toBeVisible();
    await expect(page.getByText('for the church community')).toBeVisible();
    
    // Footer links
    await expect(page.getByRole('link', { name: 'Help' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Privacy' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Terms' })).toBeVisible();
  });
});

test.describe('Dashboard Components', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin);
  });

  test('Dashboard welcome section should display user info', async ({ page }) => {
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
    await expect(page.getByText('Here\'s what\'s happening with your church attendance today')).toBeVisible();
    await expect(page.getByText('SUPER_ADMIN')).toBeVisible();
  });

  test('Dashboard stats cards should be present', async ({ page }) => {
    // Stat cards
    await expect(page.getByText('Total Members')).toBeVisible();
    await expect(page.getByText('Today\'s Attendance')).toBeVisible();
    await expect(page.getByText('This Week')).toBeVisible();
    await expect(page.getByText('Average Attendance')).toBeVisible();
    
    // Check for numeric values
    await expect(page.getByText('245')).toBeVisible(); // Total members
    await expect(page.getByText('187')).toBeVisible(); // This week attendance
    await expect(page.getByText('82%')).toBeVisible(); // Average attendance
  });

  test('Recent activity section should display', async ({ page }) => {
    await expect(page.getByText('Recent Activity')).toBeVisible();
    await expect(page.getByText('Latest updates and changes in your system')).toBeVisible();
    
    // Activity items
    await expect(page.getByText('New member registered')).toBeVisible();
    await expect(page.getByText('Sarah Johnson')).toBeVisible();
    await expect(page.getByText('Attendance marked')).toBeVisible();
    await expect(page.getByText('Sunday Service - Main')).toBeVisible();
  });

  test('Quick actions section should be interactive', async ({ page }) => {
    await expect(page.getByText('Quick Actions')).toBeVisible();
    
    // Quick action buttons
    const markAttendanceBtn = page.getByText('Mark Attendance');
    const addMemberBtn = page.getByText('Add New Member');
    const generateReportBtn = page.getByText('Generate Report');
    
    await expect(markAttendanceBtn).toBeVisible();
    await expect(addMemberBtn).toBeVisible();
    await expect(generateReportBtn).toBeVisible();
    
    // Test hover states (buttons should be interactive)
    await markAttendanceBtn.hover();
    await addMemberBtn.hover();
    await generateReportBtn.hover();
  });
});

test.describe('Form Components', () => {
  test('Login form components work correctly', async ({ page }) => {
    await page.goto('/login');
    
    // Form elements
    const usernameInput = page.getByLabel('Username');
    const passwordInput = page.getByLabel('Password');
    const submitBtn = page.getByRole('button', { name: 'Sign in' });
    
    await expect(usernameInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitBtn).toBeVisible();
    
    // Test input functionality
    await usernameInput.fill('testuser');
    await expect(usernameInput).toHaveValue('testuser');
    
    await passwordInput.fill('testpass');
    await expect(passwordInput).toHaveValue('testpass');
    
    // Password visibility toggle
    const toggleBtn = page.getByRole('button', { name: /Show password|Hide password/ });
    await expect(toggleBtn).toBeVisible();
    
    await toggleBtn.click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    
    await toggleBtn.click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('Form validation messages display correctly', async ({ page }) => {
    await page.goto('/login');
    
    // Submit empty form
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    // Validation messages should appear
    await expect(page.getByText('Username is required')).toBeVisible();
    await expect(page.getByText('Password is required')).toBeVisible();
    
    // Fill with invalid short values
    await page.getByLabel('Username').fill('ab');
    await page.getByLabel('Password').fill('123');
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    await expect(page.getByText('Username must be at least 3 characters')).toBeVisible();
    await expect(page.getByText('Password must be at least 6 characters')).toBeVisible();
  });
});

test.describe('Loading and Error States', () => {
  test('Login button should show loading state', async ({ page }) => {
    await page.goto('/login');
    
    // Fill form with valid credentials
    await page.getByLabel('Username').fill(TEST_USERS.admin.username);
    await page.getByLabel('Password').fill(TEST_USERS.admin.password);
    
    // Click submit and check for loading state
    const submitBtn = page.getByRole('button', { name: 'Sign in' });
    await submitBtn.click();
    
    // Button should be disabled during loading
    await expect(submitBtn).toBeDisabled();
    
    // Should eventually redirect to dashboard
    await expect(page).toHaveURL('/dashboard', { timeout: 10000 });
  });

  test('Error messages should display correctly', async ({ page }) => {
    await page.goto('/login');
    
    // Try invalid credentials
    await page.getByLabel('Username').fill('wronguser');
    await page.getByLabel('Password').fill('wrongpass');
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    // Error message should appear
    await expect(page.getByText('Invalid username or password')).toBeVisible();
    
    // Error should have appropriate styling
    const errorAlert = page.locator('[role="alert"]').filter({ hasText: 'Invalid username or password' });
    await expect(errorAlert).toBeVisible();
  });
});

test.describe('Accessibility Features', () => {
  test('Login form should be accessible', async ({ page }) => {
    await page.goto('/login');
    
    // Check for proper labels
    await expect(page.getByLabel('Username')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    
    // Check for accessible button text
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    
    // Check for screen reader text
    await expect(page.getByText('Toggle menu', { exact: false })).not.toBeVisible(); // sr-only text
    
    // Test keyboard navigation
    await page.keyboard.press('Tab'); // Should focus username
    await page.keyboard.press('Tab'); // Should focus password
    await page.keyboard.press('Tab'); // Should focus toggle button
    await page.keyboard.press('Tab'); // Should focus submit button
  });

  test('Navigation should be keyboard accessible', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin);
    
    // Test keyboard navigation through sidebar
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    // Continue tabbing through navigation items
    
    // Each navigation item should be focusable
    const navLinks = page.getByRole('link').filter({ hasText: /Dashboard|Attendance|Members/ });
    const count = await navLinks.count();
    expect(count).toBeGreaterThan(0);
  });
});

test.describe('Interactive Elements', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin);
  });

  test('Notification badge should be visible', async ({ page }) => {
    const notificationBtn = page.getByRole('button', { name: /Notifications/ });
    await expect(notificationBtn).toBeVisible();
    
    // Badge with count should be visible
    await expect(page.getByText('3')).toBeVisible(); // Notification count
  });

  test('Navigation links should work correctly', async ({ page }) => {
    // Test navigation to different pages
    await page.getByRole('link', { name: 'Members' }).click();
    await expect(page).toHaveURL('/dashboard/members');
    
    await page.getByRole('link', { name: 'Analytics' }).click();  
    await expect(page).toHaveURL('/dashboard/analytics');
    
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page).toHaveURL('/dashboard');
  });

  test('Cards should have proper styling and content', async ({ page }) => {
    // Stats cards
    const totalMembersCard = page.locator('div').filter({ hasText: 'Total Members' }).first();
    await expect(totalMembersCard).toBeVisible();
    
    // Cards should have proper structure
    await expect(page.getByText('Total Members')).toBeVisible();
    await expect(page.getByText('+12 from last month')).toBeVisible();
    
    // Icons should be present
    const icons = page.locator('svg');
    const iconCount = await icons.count();
    expect(iconCount).toBeGreaterThan(5); // Multiple icons in the dashboard
  });
});