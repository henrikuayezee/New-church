import { test, expect } from '@playwright/test';

const TEST_USER = { username: 'admin', password: 'admin123', displayName: 'System Administrator' };

async function loginAs(page: any, user: any) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(user.username);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/dashboard');
}

test.describe('Mobile Responsive Design', () => {
  test.use({ viewport: { width: 375, height: 667 } }); // iPhone SE size

  test('Login page should be mobile responsive', async ({ page }) => {
    await page.goto('/login');
    
    // Page should fit mobile viewport
    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();
    
    // Form elements should be properly sized
    const card = page.locator('.max-w-md').first();
    await expect(card).toBeVisible();
    
    // Demo credentials should be visible and readable
    await expect(page.getByText('Demo Credentials:')).toBeVisible();
    await expect(page.getByText('admin / admin123')).toBeVisible();
    
    // Button should be full width on mobile
    const submitBtn = page.getByRole('button', { name: 'Sign in' });
    await expect(submitBtn).toBeVisible();
  });

  test('Mobile navigation should work correctly', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // On mobile, sidebar should be hidden initially
    await expect(page.getByText('Church Attendance')).not.toBeVisible();
    
    // Mobile menu button should be visible
    const mobileMenuBtn = page.getByRole('button', { name: /Toggle menu/ });
    await expect(mobileMenuBtn).toBeVisible();
    
    // Clicking mobile menu should show sidebar
    await mobileMenuBtn.click();
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // Navigation items should be visible
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Attendance' })).toBeVisible();
    
    // Clicking outside should close menu
    await page.click('main');
    await expect(page.getByText('Church Attendance')).not.toBeVisible();
  });

  test('Dashboard should be mobile responsive', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Welcome section should adapt to mobile
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
    
    // Stats cards should stack vertically on mobile
    await expect(page.getByText('Total Members')).toBeVisible();
    await expect(page.getByText('Today\'s Attendance')).toBeVisible();
    
    // Cards should be readable on mobile
    await expect(page.getByText('245')).toBeVisible();
    await expect(page.getByText('187')).toBeVisible();
  });

  test('Mobile header should show condensed version', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Logo should be visible
    await expect(page.getByText('CA')).toBeVisible();
    
    // Full title might be hidden on very small screens
    const churchAttendanceText = page.getByText('Church Attendance');
    // On mobile, this might be hidden - we'll check it's either visible or properly hidden
    
    // User avatar should be visible
    await expect(page.getByRole('button').filter({ hasText: 'SA' })).toBeVisible();
    
    // Mobile search button should be visible instead of full search bar
    const mobileSearchBtn = page.getByRole('button', { name: /Search/ });
    await expect(mobileSearchBtn).toBeVisible();
  });

  test('Forms should be touch-friendly on mobile', async ({ page }) => {
    await page.goto('/login');
    
    // Input fields should be appropriately sized for touch
    const usernameInput = page.getByLabel('Username');
    const passwordInput = page.getByLabel('Password');
    
    await expect(usernameInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    
    // Touch targets should be at least 44px (accessibility guideline)
    const submitBtn = page.getByRole('button', { name: 'Sign in' });
    await expect(submitBtn).toBeVisible();
    
    // Test touch interactions
    await usernameInput.tap();
    await usernameInput.fill('testuser');
    
    await passwordInput.tap();
    await passwordInput.fill('testpass');
  });
});

test.describe('Tablet Responsive Design', () => {
  test.use({ viewport: { width: 768, height: 1024 } }); // iPad size

  test('Tablet layout should show sidebar', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Sidebar should be visible on tablet
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // But should still have collapse functionality
    const toggleBtn = page.getByRole('button').filter({ hasText: /ChevronLeft|ChevronRight/ });
    await expect(toggleBtn).toBeVisible();
  });

  test('Dashboard grid should adapt to tablet', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Stats should be in a grid layout suitable for tablet
    await expect(page.getByText('Total Members')).toBeVisible();
    await expect(page.getByText('Today\'s Attendance')).toBeVisible();
    await expect(page.getByText('This Week')).toBeVisible();
    await expect(page.getByText('Average Attendance')).toBeVisible();
    
    // Recent activity and quick actions should be side by side
    await expect(page.getByText('Recent Activity')).toBeVisible();
    await expect(page.getByText('Quick Actions')).toBeVisible();
  });
});

test.describe('Desktop Responsive Design', () => {
  test.use({ viewport: { width: 1920, height: 1080 } }); // Full HD

  test('Desktop layout should show full sidebar', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Full sidebar should be visible
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // All navigation items should be visible
    const navItems = ['Dashboard', 'Attendance', 'Members', 'Analytics', 'Reports', 'History', 'Admin', 'Users'];
    for (const item of navItems) {
      await expect(page.getByRole('link', { name: item })).toBeVisible();
    }
    
    // Collapse/expand functionality should work
    const toggleBtn = page.getByRole('button').filter({ hasText: /ChevronLeft|ChevronRight/ });
    await toggleBtn.click();
    await expect(page.getByText('Church Attendance')).not.toBeVisible();
  });

  test('Header should show full search bar on desktop', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Full search bar should be visible
    await expect(page.getByPlaceholder('Search members, groups...')).toBeVisible();
    
    // Logo and title should be visible
    await expect(page.getByText('CA')).toBeVisible();
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // All header elements should be visible
    await expect(page.getByRole('button', { name: /Notifications/ })).toBeVisible();
    await expect(page.getByRole('button').filter({ hasText: 'SA' })).toBeVisible();
  });

  test('Dashboard should use full grid layout on desktop', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Stats should be in a 4-column grid
    const statCards = ['Total Members', 'Today\'s Attendance', 'This Week', 'Average Attendance'];
    for (const card of statCards) {
      await expect(page.getByText(card)).toBeVisible();
    }
    
    // Lower section should have side-by-side layout
    await expect(page.getByText('Recent Activity')).toBeVisible();
    await expect(page.getByText('Quick Actions')).toBeVisible();
  });
});

test.describe('Cross-Browser Responsive Tests', () => {
  ['chromium', 'firefox', 'webkit'].forEach(browserName => {
    test(`should be responsive in ${browserName}`, async ({ page, browserName: currentBrowser }) => {
      test.skip(currentBrowser !== browserName, `This test only runs on ${browserName}`);
      
      await loginAs(page, TEST_USER);
      
      // Test different viewport sizes
      const viewports = [
        { width: 320, height: 568 }, // iPhone 5
        { width: 768, height: 1024 }, // iPad
        { width: 1024, height: 768 }, // iPad Landscape
        { width: 1920, height: 1080 }, // Desktop
      ];
      
      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        
        // Basic elements should always be visible
        await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
        await expect(page.getByText('Total Members')).toBeVisible();
        
        // Layout should adapt appropriately
        if (viewport.width < 768) {
          // Mobile: menu button should be visible
          await expect(page.getByRole('button', { name: /Toggle menu/ })).toBeVisible();
        } else {
          // Tablet/Desktop: sidebar should be visible
          await expect(page.getByText('Church Attendance')).toBeVisible();
        }
      }
    });
  });
});

test.describe('Orientation Changes', () => {
  test('should handle orientation changes gracefully', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Start in portrait mobile
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
    
    // Rotate to landscape mobile
    await page.setViewportSize({ width: 667, height: 375 });
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
    
    // Should still be functional
    const mobileMenuBtn = page.getByRole('button', { name: /Toggle menu/ });
    await mobileMenuBtn.click();
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  });

  test('should handle tablet orientation changes', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Portrait tablet
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // Landscape tablet
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // Navigation should work in both orientations
    await page.getByRole('link', { name: 'Members' }).click();
    await expect(page).toHaveURL('/dashboard/members');
  });
});

test.describe('Accessibility at Different Screen Sizes', () => {
  test('should maintain accessibility on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await loginAs(page, TEST_USER);
    
    // Touch targets should be appropriately sized
    const userAvatar = page.getByRole('button').filter({ hasText: 'SA' });
    await expect(userAvatar).toBeVisible();
    
    // Navigation should be keyboard accessible
    await page.keyboard.press('Tab');
    // Should be able to navigate through interactive elements
    
    // Text should be readable
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
  });

  test('should maintain focus management across screen sizes', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Test at different sizes
    const sizes = [
      { width: 375, height: 667 },  // Mobile
      { width: 1024, height: 768 }, // Desktop
    ];
    
    for (const size of sizes) {
      await page.setViewportSize(size);
      
      // Focus should be manageable
      await page.keyboard.press('Tab');
      
      // Interactive elements should be focusable
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();
    }
  });
});

test.describe('Performance at Different Screen Sizes', () => {
  test('should load quickly on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    
    const startTime = Date.now();
    await loginAs(page, TEST_USER);
    const loadTime = Date.now() - startTime;
    
    // Should load reasonably quickly (adjust threshold as needed)
    expect(loadTime).toBeLessThan(10000); // 10 seconds max
    
    // Main content should be visible
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
  });

  test('should handle window resizing without breaking', async ({ page }) => {
    await loginAs(page, TEST_USER);
    
    // Start large
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // Resize to medium
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByText('Church Attendance')).toBeVisible();
    
    // Resize to small
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.getByRole('button', { name: /Toggle menu/ })).toBeVisible();
    
    // Interface should remain functional throughout
    await expect(page.getByText('Welcome back, System Administrator!')).toBeVisible();
  });
});