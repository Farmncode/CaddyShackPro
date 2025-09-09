// End-to-End Test Suite for CaddyShack Golf Platform
// Comprehensive test coverage for all major user flows

import { test, expect, type Page } from '@playwright/test';

// Test Data Constants
const TEST_USER = {
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User'
};

const TEST_POST = {
  content: 'Amazing round at Pebble Beach today! Shot my best score ever 🏌️‍♂️',
  location: 'Pebble Beach Golf Links'
};

const TEST_BOOKING = {
  course: 'Pebble Beach Golf Links',
  time: '9:00 AM',
  players: 2,
  date: new Date().toISOString().split('T')[0]
};

class CaddyShackTestPage {
  constructor(public readonly page: Page) {}

  // Navigation helpers
  async goto(path: string = '/') {
    await this.page.goto(path);
  }

  async waitForLoad() {
    await this.page.waitForLoadState('networkidle');
  }

  // Authentication helpers
  async login() {
    await this.page.click('[data-testid="button-login"]');
    await this.waitForLoad();
    // Simulate OAuth flow completion
    await this.page.evaluate(() => {
      localStorage.setItem('user', JSON.stringify(TEST_USER));
    });
    await this.page.reload();
  }

  async logout() {
    await this.page.goto('/api/logout');
    await this.waitForLoad();
  }

  // Common assertions
  async expectToBeLoggedIn() {
    await expect(this.page.locator('[data-testid="nav-profile"]')).toBeVisible();
  }

  async expectToBeLoggedOut() {
    await expect(this.page.locator('[data-testid="button-login"]')).toBeVisible();
  }
}

test.describe('Authentication Flow', () => {
  test('should display landing page for unauthenticated users', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    
    await expect(page.locator('h1')).toContainText('CaddyShack');
    await expect(page.locator('[data-testid="button-login"]')).toBeVisible();
    await app.expectToBeLoggedOut();
  });

  test('should handle login flow correctly', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    
    // Test login process
    await app.login();
    await app.expectToBeLoggedIn();
    
    // Should redirect to golf feed after login
    await expect(page.locator('[data-testid="golf-feed"]')).toBeVisible();
  });

  test('should handle logout flow correctly', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    await app.login();
    
    await app.logout();
    await app.expectToBeLoggedOut();
    
    // Should redirect to landing page after logout
    await expect(page.locator('[data-testid="button-login"]')).toBeVisible();
  });

  test('should persist session across page reloads', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    await app.login();
    
    await page.reload();
    await app.waitForLoad();
    
    await app.expectToBeLoggedIn();
  });
});

test.describe('Social Features', () => {
  test('should display golf feed with posts', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    await app.login();
    
    await expect(page.locator('[data-testid="golf-feed"]')).toBeVisible();
    await expect(page.locator('[data-testid="post-item"]')).toHaveCount.greaterThan(0);
  });

  test('should create new post successfully', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    await app.login();
    
    // Navigate to create post
    await page.click('[data-testid="button-create-post"]');
    await expect(page.locator('[data-testid="create-post-form"]')).toBeVisible();
    
    // Fill and submit post
    await page.fill('[data-testid="input-post-content"]', TEST_POST.content);
    await page.fill('[data-testid="input-post-location"]', TEST_POST.location);
    await page.click('[data-testid="button-submit-post"]');
    
    // Verify post appears in feed
    await page.waitForSelector('[data-testid="golf-feed"]');
    await expect(page.locator(`text=${TEST_POST.content}`)).toBeVisible();
  });

  test('should like and unlike posts', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    await app.login();
    
    const likeButton = page.locator('[data-testid="button-like-post"]').first();
    await likeButton.click();
    
    // Verify like count increased
    await expect(page.locator('[data-testid="like-count"]').first()).toContainText('1');
    
    // Unlike the post
    await likeButton.click();
    await expect(page.locator('[data-testid="like-count"]').first()).toContainText('0');
  });

  test('should add comments to posts', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    await app.login();
    
    const commentButton = page.locator('[data-testid="button-comment-post"]').first();
    await commentButton.click();
    
    const commentText = 'Great shot! What club did you use?';
    await page.fill('[data-testid="input-comment"]', commentText);
    await page.click('[data-testid="button-submit-comment"]');
    
    await expect(page.locator(`text=${commentText}`)).toBeVisible();
  });
});

test.describe('Player Discovery & Messaging', () => {
  test('should display nearby players', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    await app.login();
    
    await page.goto('/player-discovery');
    await expect(page.locator('[data-testid="player-discovery"]')).toBeVisible();
    await expect(page.locator('[data-testid^="player-card-"]')).toHaveCount.greaterThan(0);
  });

  test('should filter players by criteria', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/player-discovery');
    await app.login();
    
    // Test radius filter
    await page.selectOption('[data-testid="slider-radius"]', '10');
    await page.waitForTimeout(500);
    
    // Test time filter  
    await page.selectOption('[data-testid="select-time-filter"]', 'morning');
    await page.waitForTimeout(500);
    
    // Test skill filter
    await page.selectOption('[data-testid="select-skill-filter"]', 'advanced');
    await page.waitForTimeout(500);
    
    // Verify filtered results
    await expect(page.locator('[data-testid^="player-card-"]')).toHaveCount.greaterThan(0);
  });

  test('should send round invitations', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/player-discovery');
    await app.login();
    
    const inviteButton = page.locator('[data-testid^="button-invite-"]').first();
    await inviteButton.click();
    
    // Verify invitation sent toast appears
    await expect(page.locator('.toast')).toContainText('Invitation Sent');
  });

  test('should start direct message conversations', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/player-discovery');
    await app.login();
    
    const messageButton = page.locator('[data-testid^="button-message-"]').first();
    await messageButton.click();
    
    // Should navigate to messages page
    await expect(page.locator('[data-testid="conversation-view"]')).toBeVisible();
  });

  test('should manage message conversations', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/messages');
    await app.login();
    
    // Test message list view
    await expect(page.locator('[data-testid="messages-list"]')).toBeVisible();
    
    // Send a new message
    if (await page.locator('[data-testid^="conversation-"]').count() > 0) {
      await page.click('[data-testid^="conversation-"]');
      
      const messageText = 'Hey, want to play 18 holes this weekend?';
      await page.fill('[data-testid="input-message"]', messageText);
      await page.click('[data-testid="button-send-message"]');
      
      await expect(page.locator(`text=${messageText}`)).toBeVisible();
    }
  });
});

test.describe('Tee Time Booking', () => {
  test('should display available tee times', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/tee-times');
    await app.login();
    
    await expect(page.locator('[data-testid="tee-times-list"]')).toBeVisible();
    await expect(page.locator('[data-testid^="tee-time-"]')).toHaveCount.greaterThan(0);
  });

  test('should filter tee times by date and players', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/tee-times');
    await app.login();
    
    // Set date
    await page.fill('[data-testid="input-date"]', TEST_BOOKING.date);
    
    // Set number of players
    await page.selectOption('[data-testid="select-players"]', TEST_BOOKING.players.toString());
    
    await page.waitForTimeout(500);
    await expect(page.locator('[data-testid^="tee-time-"]')).toHaveCount.greaterThan(0);
  });

  test('should complete tee time booking process', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/tee-times');
    await app.login();
    
    // Click book button for first available time
    const bookButton = page.locator('[data-testid^="button-book-"]').first();
    await bookButton.click();
    
    // Verify booking modal appears
    await expect(page.locator('[data-testid="booking-modal"]')).toBeVisible();
    
    // Fill booking details
    await page.fill('[data-testid="input-player-name"]', 'Test User');
    await page.fill('[data-testid="input-email"]', 'test@example.com');
    await page.fill('[data-testid="input-phone"]', '555-0123');
    
    // Submit booking
    await page.click('[data-testid="button-confirm-booking"]');
    
    // Verify confirmation
    await expect(page.locator('[data-testid="booking-confirmation"]')).toBeVisible();
  });
});

test.describe('Caddy Marketplace', () => {
  test('should display available caddies', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/caddy-marketplace');
    await app.login();
    
    await expect(page.locator('[data-testid="caddy-list"]')).toBeVisible();
    await expect(page.locator('[data-testid^="caddy-card-"]')).toHaveCount.greaterThan(0);
  });

  test('should filter caddies by criteria', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/caddy-marketplace');
    await app.login();
    
    // Test search functionality
    await page.fill('[data-testid="input-search"]', 'professional');
    await page.waitForTimeout(500);
    
    // Test rating filter
    await page.selectOption('[data-testid="select-rating-filter"]', '4.5');
    await page.waitForTimeout(500);
    
    await expect(page.locator('[data-testid^="caddy-card-"]')).toHaveCount.greaterThan(0);
  });

  test('should book caddy successfully', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/caddy-marketplace');
    await app.login();
    
    const bookButton = page.locator('[data-testid^="button-book-caddy-"]').first();
    await bookButton.click();
    
    // Verify booking confirmation or payment flow
    await expect(page.locator('.toast')).toContainText('Successfully booked');
  });
});

test.describe('Pro Shop & E-commerce', () => {
  test('should display product catalog', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/pro-shop');
    await app.login();
    
    await expect(page.locator('[data-testid="pro-shop"]')).toBeVisible();
    await expect(page.locator('[data-testid^="product-"]')).toHaveCount.greaterThan(0);
  });

  test('should filter products by category', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/pro-shop');
    await app.login();
    
    // Test category filters
    await page.click('[data-testid="category-clubs"]');
    await expect(page.locator('[data-testid^="product-"]')).toHaveCount.greaterThan(0);
    
    await page.click('[data-testid="category-apparel"]');
    await expect(page.locator('[data-testid^="product-"]')).toHaveCount.greaterThan(0);
  });

  test('should add products to cart', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/pro-shop');
    await app.login();
    
    const addToCartButton = page.locator('[data-testid^="button-add-"]').first();
    await addToCartButton.click();
    
    // Verify cart count updated
    await expect(page.locator('[data-testid="cart-count"]')).toContainText('1');
  });

  test('should manage shopping cart', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/pro-shop');
    await app.login();
    
    // Add product to cart
    const addButton = page.locator('[data-testid^="button-add-"]').first();
    await addButton.click();
    
    // Navigate to cart
    await page.click('[data-testid="button-view-cart"]');
    
    // Verify cart items
    await expect(page.locator('[data-testid^="cart-item-"]')).toHaveCount.greaterThan(0);
    
    // Test quantity update
    const quantityInput = page.locator('[data-testid="input-quantity"]').first();
    await quantityInput.fill('2');
    await page.waitForTimeout(500);
    
    // Test remove item
    const removeButton = page.locator('[data-testid="button-remove-item"]').first();
    await removeButton.click();
  });

  test('should proceed to checkout', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/pro-shop');
    await app.login();
    
    // Add item and proceed to checkout
    await page.click('[data-testid^="button-add-"]').first();
    await page.click('[data-testid="button-checkout"]');
    
    // Verify checkout process initiated
    await expect(page.locator('[data-testid="checkout-form"]')).toBeVisible();
  });
});

test.describe('AI Features', () => {
  test('should load AI Caddy page', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/ai-caddy');
    await app.login();
    
    await expect(page.locator('[data-testid="ai-caddy"]')).toBeVisible();
    await expect(page.locator('[data-testid="recommendation-panel"]')).toBeVisible();
  });

  test('should generate AI recommendations', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/ai-caddy');
    await app.login();
    
    await page.click('[data-testid="button-get-recommendations"]');
    await page.waitForTimeout(2000); // Wait for AI processing
    
    await expect(page.locator('[data-testid="recommendation-result"]')).toBeVisible();
  });

  test('should load Virtual Golf experience', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/virtual-golf');
    await app.login();
    
    await expect(page.locator('[data-testid="virtual-golf"]')).toBeVisible();
    await expect(page.locator('[data-testid="golf-simulator"]')).toBeVisible();
  });

  test('should load AR Golf features', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/ar-golf');
    await app.login();
    
    await expect(page.locator('[data-testid="ar-golf"]')).toBeVisible();
    await expect(page.locator('[data-testid="ar-camera"]')).toBeVisible();
  });

  test('should load AI Coach analysis', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/ai-coach');
    await app.login();
    
    await expect(page.locator('[data-testid="ai-coach"]')).toBeVisible();
    await expect(page.locator('[data-testid="biomechanics-panel"]')).toBeVisible();
  });
});

test.describe('Settings & Profile Management', () => {
  test('should update user settings', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/settings');
    await app.login();
    
    // Update notification preferences
    await page.check('[data-testid="toggle-notifications"]');
    await page.check('[data-testid="toggle-email-updates"]');
    
    // Update privacy settings
    await page.selectOption('[data-testid="select-profile-visibility"]', 'public');
    
    // Save settings
    await page.click('[data-testid="button-save-settings"]');
    
    // Verify success message
    await expect(page.locator('.toast')).toContainText('Settings saved');
  });

  test('should update profile information', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/profile');
    await app.login();
    
    // Update profile fields
    await page.fill('[data-testid="input-bio"]', 'Passionate golfer from California');
    await page.fill('[data-testid="input-handicap"]', '12.5');
    
    await page.click('[data-testid="button-save-profile"]');
    
    await expect(page.locator('.toast')).toContainText('Profile updated');
  });
});

// Error Handling & Edge Cases
test.describe('Error Handling', () => {
  test('should handle network errors gracefully', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    
    // Simulate network failure
    await page.route('**/api/**', route => route.abort());
    
    await app.goto('/');
    await app.login();
    
    // Verify error states are handled
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
  });

  test('should handle unauthorized access', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    
    // Try to access protected route without authentication
    await app.goto('/profile');
    
    // Should redirect to login
    await app.expectToBeLoggedOut();
  });

  test('should handle invalid form submissions', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/create-post');
    await app.login();
    
    // Submit empty form
    await page.click('[data-testid="button-submit-post"]');
    
    // Verify validation errors
    await expect(page.locator('[data-testid="error-content-required"]')).toBeVisible();
  });
});

// Performance & Loading States
test.describe('Performance & UX', () => {
  test('should display loading states', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/');
    await app.login();
    
    // Navigate to data-heavy page
    await page.goto('/caddy-marketplace');
    
    // Verify loading skeleton appears
    await expect(page.locator('[data-testid="loading-skeleton"]')).toBeVisible();
  });

  test('should handle empty states', async ({ page }) => {
    const app = new CaddyShackTestPage(page);
    await app.goto('/messages');
    await app.login();
    
    // If no conversations exist
    await expect(page.locator('[data-testid="empty-state-messages"]')).toBeVisible();
  });
});