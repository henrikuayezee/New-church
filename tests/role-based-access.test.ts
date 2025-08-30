import { test, expect } from '@playwright/test';

// Test users with different roles
const TEST_USERS = {
  superAdmin: { username: 'admin', password: 'admin123', role: 'super_admin', displayName: 'System Administrator' },
  admin: { username: 'pastor', password: 'pastor123', role: 'admin', displayName: 'Pastor Smith' },
  staff: { username: 'staff', password: 'staff123', role: 'staff', displayName: 'Church Staff' },
};

// Routes and their required permissions
const PROTECTED_ROUTES = [
  { path: '/dashboard', permission: 'view_dashboard', allowedRoles: ['super_admin', 'admin', 'staff'] },
  { path: '/dashboard/attendance', permission: 'mark_attendance', allowedRoles: ['super_admin', 'admin', 'staff'] },
  { path: '/dashboard/members', permission: 'manage_members', allowedRoles: ['super_admin', 'admin', 'staff'] },
  { path: '/dashboard/analytics', permission: 'view_analytics', allowedRoles: ['super_admin', 'admin'] },
  { path: '/dashboard/reports', permission: 'generate_reports', allowedRoles: ['super_admin', 'admin'] },
  { path: '/dashboard/history', permission: 'view_history', allowedRoles: ['super_admin', 'admin', 'staff'] },
  { path: '/dashboard/admin', permission: 'admin_panel', allowedRoles: ['super_admin', 'admin'] },
  { path: '/dashboard/users', permission: 'super_admin_only', allowedRoles: ['super_admin'] },
];

async function loginAs(page: any, user: any) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(user.username);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  
  // Handle staff password change requirement
  if (user.role === 'staff') {
    await expect(page).toHaveURL('/password-change');
    // For testing purposes, we'll complete the password change
    await page.getByLabel('Current Password').fill('staff123');
    await page.getByLabel('New Password').fill('NewPassword123!');
    await page.getByLabel('Confirm New Password').fill('NewPassword123!');
    await page.getByRole('button', { name: 'Change Password' }).click();
    await expect(page).toHaveURL('/dashboard', { timeout: 5000 });
  } else {
    await expect(page).toHaveURL('/dashboard');
  }
}

test.describe('Role-Based Access Control', () => {
  test('Super Admin should have access to all routes', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin);
    
    for (const route of PROTECTED_ROUTES) {
      await page.goto(route.path);
      
      // Should not redirect to unauthorized page
      await expect(page).toHaveURL(route.path);
      
      // Should not show unauthorized message
      await expect(page.getByText('Access denied')).not.toBeVisible();
      await expect(page.getByText('Unauthorized')).not.toBeVisible();
    }
  });

  test('Admin should have access to admin routes but not user management', async ({ page }) => {
    await loginAs(page, TEST_USERS.admin);
    
    for (const route of PROTECTED_ROUTES) {
      await page.goto(route.path);
      
      if (route.allowedRoles.includes('admin')) {
        // Should have access
        await expect(page).toHaveURL(route.path);
      } else {
        // Should be blocked (redirected or show error)
        await expect(page).not.toHaveURL(route.path);
      }
    }
  });

  test('Staff should only have access to basic routes', async ({ page }) => {
    await loginAs(page, TEST_USERS.staff);
    
    for (const route of PROTECTED_ROUTES) {
      await page.goto(route.path);
      
      if (route.allowedRoles.includes('staff')) {
        // Should have access
        await expect(page).toHaveURL(route.path);
      } else {
        // Should be blocked
        await expect(page).not.toHaveURL(route.path);
      }
    }
  });

  test('Navigation sidebar should show role-appropriate items', async ({ page }) => {
    // Test Super Admin navigation
    await loginAs(page, TEST_USERS.superAdmin);
    
    // Should see all navigation items
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Attendance' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Members' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Analytics' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Reports' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'History' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Admin' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Users' })).toBeVisible();
    
    // Should show Super Admin badge
    await expect(page.getByText('Super Admin')).toBeVisible();
  });

  test('Admin navigation should exclude user management', async ({ page }) => {
    await loginAs(page, TEST_USERS.admin);
    
    // Should see most navigation items
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Attendance' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Members' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Analytics' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Reports' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Admin' })).toBeVisible();
    
    // Should NOT see Users link (super admin only)
    await expect(page.getByRole('link', { name: 'Users' })).not.toBeVisible();
    
    // Should show Admin badge
    await expect(page.getByText('Admin', { exact: true })).toBeVisible();
  });

  test('Staff navigation should show limited items', async ({ page }) => {
    await loginAs(page, TEST_USERS.staff);
    
    // Should see basic navigation items
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Attendance' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Members' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'History' })).toBeVisible();
    
    // Should NOT see advanced features
    await expect(page.getByRole('link', { name: 'Analytics' })).not.toBeVisible();
    await expect(page.getByRole('link', { name: 'Reports' })).not.toBeVisible();
    await expect(page.getByRole('link', { name: 'Admin' })).not.toBeVisible();
    await expect(page.getByRole('link', { name: 'Users' })).not.toBeVisible();
    
    // Should show Staff badge
    await expect(page.getByText('STAFF')).toBeVisible();
  });

  test('User roles should be displayed correctly in header', async ({ page }) => {
    // Test Super Admin
    await loginAs(page, TEST_USERS.superAdmin);
    await expect(page.getByText('SUPER_ADMIN')).toBeVisible();
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
    
    // Logout and test Admin
    await page.getByRole('button').filter({ hasText: 'SA' }).click();
    await page.getByText('Log out').click();
    
    await loginAs(page, TEST_USERS.admin);
    await expect(page.getByText('ADMIN')).toBeVisible();
    await expect(page.getByText('Welcome back, Pastor Smith!')).toBeVisible();
  });

  test('Direct URL access should respect permissions', async ({ page }) => {
    await loginAs(page, TEST_USERS.staff);
    
    // Try to access admin panel directly
    await page.goto('/dashboard/admin');
    await expect(page).not.toHaveURL('/dashboard/admin');
    
    // Try to access analytics directly
    await page.goto('/dashboard/analytics');
    await expect(page).not.toHaveURL('/dashboard/analytics');
    
    // Try to access users directly
    await page.goto('/dashboard/users');
    await expect(page).not.toHaveURL('/dashboard/users');
    
    // But should be able to access allowed routes
    await page.goto('/dashboard/attendance');
    await expect(page).toHaveURL('/dashboard/attendance');
  });

  test('Role badges should be visible in navigation', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin);
    
    // Admin panel should show "Admin" badge
    await expect(page.getByText('Admin', { exact: false }).filter({ hasText: 'badge' }).or(page.locator('[class*="badge"]').filter({ hasText: 'Admin' }))).toBeVisible();
    
    // Users should show "Super Admin" badge
    await expect(page.getByText('Super Admin', { exact: false }).filter({ hasText: 'badge' }).or(page.locator('[class*="badge"]').filter({ hasText: 'Super Admin' }))).toBeVisible();
  });
});

test.describe('Session Security', () => {
  test('Session should expire after logout', async ({ page }) => {
    await loginAs(page, TEST_USERS.superAdmin);
    
    // Logout
    await page.getByRole('button').filter({ hasText: 'SA' }).click();
    await page.getByText('Log out').click();
    
    // Try to access protected route
    await page.goto('/dashboard');
    await expect(page).toHaveURL('/login');
  });

  test('Should redirect to login after session expires', async ({ page }) => {
    await loginAs(page, TEST_USERS.admin);
    
    // Clear session storage/cookies to simulate expired session
    await page.context().clearCookies();
    await page.evaluate(() => {
      sessionStorage.clear();
      localStorage.clear();
    });
    
    // Try to access protected route
    await page.goto('/dashboard/members');
    await expect(page).toHaveURL('/login');
  });

  test('Should maintain session across page refreshes', async ({ page }) => {
    await loginAs(page, TEST_USERS.admin);
    
    // Refresh the page
    await page.reload();
    
    // Should still be authenticated
    await expect(page).toHaveURL('/dashboard');
    await expect(page.getByText('Welcome back, Pastor Smith!')).toBeVisible();
  });

  test('Should handle concurrent sessions correctly', async ({ browser }) => {
    // Create two different browser contexts
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();
    
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();
    
    // Login with different users in each context
    await loginAs(page1, TEST_USERS.superAdmin);
    await loginAs(page2, TEST_USERS.admin);
    
    // Both should maintain their respective sessions
    await expect(page1.getByText('SUPER_ADMIN')).toBeVisible();
    await expect(page2.getByText('ADMIN')).toBeVisible();
    
    // Each should have access to their appropriate routes
    await page1.goto('/dashboard/users');
    await expect(page1).toHaveURL('/dashboard/users');
    
    await page2.goto('/dashboard/users');
    await expect(page2).not.toHaveURL('/dashboard/users');
    
    await context1.close();
    await context2.close();
  });
});