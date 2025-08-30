import { test, expect } from '@playwright/test';

// Test users from our auth configuration
const TEST_USERS = {
  superAdmin: { username: 'admin', password: 'admin123', role: 'super_admin' },
  admin: { username: 'pastor', password: 'pastor123', role: 'admin' },
  staff: { username: 'staff', password: 'staff123', role: 'staff', mustChangePassword: true },
};

test.describe('Authentication System', () => {
  test.beforeEach(async ({ page }) => {
    // Start at the login page
    await page.goto('/login');
  });

  test('should display login page correctly', async ({ page }) => {
    // Check page title and heading
    await expect(page).toHaveTitle(/Login | Church Attendance System/);
    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();
    
    // Check form elements
    await expect(page.getByLabel('Username')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    
    // Check demo credentials are displayed
    await expect(page.getByText('Demo Credentials:')).toBeVisible();
    await expect(page.getByText('admin / admin123')).toBeVisible();
  });

  test('should show validation errors for empty form', async ({ page }) => {
    // Try to submit empty form
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    // Check validation messages
    await expect(page.getByText('Username is required')).toBeVisible();
    await expect(page.getByText('Password is required')).toBeVisible();
  });

  test('should show validation errors for invalid input', async ({ page }) => {
    // Test short username
    await page.getByLabel('Username').fill('ab');
    await page.getByLabel('Password').fill('short');
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    await expect(page.getByText('Username must be at least 3 characters')).toBeVisible();
    await expect(page.getByText('Password must be at least 6 characters')).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.getByLabel('Username').fill('wronguser');
    await page.getByLabel('Password').fill('wrongpassword');
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    // Should show error message
    await expect(page.getByText('Invalid username or password')).toBeVisible();
  });

  test('should toggle password visibility', async ({ page }) => {
    const passwordInput = page.getByLabel('Password');
    const toggleButton = page.getByRole('button', { name: /Show password|Hide password/ });
    
    // Initially password should be hidden (type="password")
    await expect(passwordInput).toHaveAttribute('type', 'password');
    
    // Click toggle to show password
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    
    // Click toggle to hide password again
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('should successfully login with super admin credentials', async ({ page }) => {
    await page.getByLabel('Username').fill(TEST_USERS.superAdmin.username);
    await page.getByLabel('Password').fill(TEST_USERS.superAdmin.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
    await expect(page.getByText('SUPER_ADMIN')).toBeVisible();
  });

  test('should successfully login with admin credentials', async ({ page }) => {
    await page.getByLabel('Username').fill(TEST_USERS.admin.username);
    await page.getByLabel('Password').fill(TEST_USERS.admin.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');
    await expect(page.getByText('Welcome back, Pastor Smith!')).toBeVisible();
    await expect(page.getByText('ADMIN')).toBeVisible();
  });

  test('should redirect staff user to password change', async ({ page }) => {
    await page.getByLabel('Username').fill(TEST_USERS.staff.username);
    await page.getByLabel('Password').fill(TEST_USERS.staff.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    // Should redirect to password change page
    await expect(page).toHaveURL('/password-change');
    await expect(page.getByRole('heading', { name: 'Password Change Required' })).toBeVisible();
    await expect(page.getByText('For security reasons, you must change your password')).toBeVisible();
  });

  test('should logout successfully', async ({ page }) => {
    // First login
    await page.getByLabel('Username').fill(TEST_USERS.superAdmin.username);
    await page.getByLabel('Password').fill(TEST_USERS.superAdmin.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    await expect(page).toHaveURL('/dashboard');
    
    // Click user menu and logout
    await page.getByRole('button').filter({ hasText: 'SA' }).click(); // User avatar
    await page.getByText('Log out').click();
    
    // Should redirect to login page
    await expect(page).toHaveURL('/login');
  });

  test('should maintain session after page refresh', async ({ page }) => {
    // Login
    await page.getByLabel('Username').fill(TEST_USERS.superAdmin.username);
    await page.getByLabel('Password').fill(TEST_USERS.superAdmin.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    await expect(page).toHaveURL('/dashboard');
    
    // Refresh page
    await page.reload();
    
    // Should still be on dashboard
    await expect(page).toHaveURL('/dashboard');
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
  });

  test('should redirect unauthenticated users to login', async ({ page }) => {
    // Try to access protected route without authentication
    await page.goto('/dashboard/members');
    
    // Should redirect to login
    await expect(page).toHaveURL('/login');
  });
});

test.describe('Password Change Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Login as staff user who needs to change password
    await page.goto('/login');
    await page.getByLabel('Username').fill(TEST_USERS.staff.username);
    await page.getByLabel('Password').fill(TEST_USERS.staff.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    
    // Should be redirected to password change page
    await expect(page).toHaveURL('/password-change');
  });

  test('should display password change form correctly', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Password Change Required' })).toBeVisible();
    await expect(page.getByLabel('Current Password')).toBeVisible();
    await expect(page.getByLabel('New Password')).toBeVisible();
    await expect(page.getByLabel('Confirm New Password')).toBeVisible();
    
    // Check password requirements are shown
    await expect(page.getByText('Password Requirements:')).toBeVisible();
    await expect(page.getByText('At least 8 characters long')).toBeVisible();
    await expect(page.getByText('Contains at least one uppercase letter')).toBeVisible();
  });

  test('should show validation errors for password change', async ({ page }) => {
    await page.getByRole('button', { name: 'Change Password' }).click();
    
    // Should show required field errors
    await expect(page.getByText('Current password is required')).toBeVisible();
    await expect(page.getByText('New password must be at least 8 characters')).toBeVisible();
    await expect(page.getByText('Please confirm your new password')).toBeVisible();
  });

  test('should validate password strength requirements', async ({ page }) => {
    await page.getByLabel('Current Password').fill('staff123');
    await page.getByLabel('New Password').fill('weakpass'); // Doesn't meet requirements
    await page.getByLabel('Confirm New Password').fill('weakpass');
    await page.getByRole('button', { name: 'Change Password' }).click();
    
    await expect(page.getByText('Password must contain at least one lowercase letter, one uppercase letter, and one number')).toBeVisible();
  });

  test('should validate password confirmation match', async ({ page }) => {
    await page.getByLabel('Current Password').fill('staff123');
    await page.getByLabel('New Password').fill('NewPassword123!');
    await page.getByLabel('Confirm New Password').fill('DifferentPassword123!');
    await page.getByRole('button', { name: 'Change Password' }).click();
    
    await expect(page.getByText('Passwords do not match')).toBeVisible();
  });

  test('should toggle password visibility for all fields', async ({ page }) => {
    const fields = ['Current Password', 'New Password', 'Confirm New Password'];
    
    for (const fieldName of fields) {
      const input = page.getByLabel(fieldName);
      const toggleButton = input.locator('..').getByRole('button');
      
      // Initially should be hidden
      await expect(input).toHaveAttribute('type', 'password');
      
      // Click to show
      await toggleButton.click();
      await expect(input).toHaveAttribute('type', 'text');
      
      // Click to hide again
      await toggleButton.click();
      await expect(input).toHaveAttribute('type', 'password');
    }
  });

  test('should show error for incorrect current password', async ({ page }) => {
    await page.getByLabel('Current Password').fill('wrongpassword');
    await page.getByLabel('New Password').fill('NewPassword123!');
    await page.getByLabel('Confirm New Password').fill('NewPassword123!');
    await page.getByRole('button', { name: 'Change Password' }).click();
    
    await expect(page.getByText('Current password is incorrect')).toBeVisible();
  });

  test('should successfully change password', async ({ page }) => {
    await page.getByLabel('Current Password').fill('staff123');
    await page.getByLabel('New Password').fill('NewPassword123!');
    await page.getByLabel('Confirm New Password').fill('NewPassword123!');
    await page.getByRole('button', { name: 'Change Password' }).click();
    
    // Should show success message
    await expect(page.getByText('Password Changed Successfully!')).toBeVisible();
    
    // Should redirect to dashboard after success
    await expect(page).toHaveURL('/dashboard', { timeout: 5000 });
  });
});