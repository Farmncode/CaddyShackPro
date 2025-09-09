// Unit Tests for API Endpoints and Backend Logic
// Tests all major API routes, error handling, and business logic

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import { registerRoutes } from '../../server/routes';
import { storage } from '../../server/storage';

// Mock external services
vi.mock('../../server/services/googlePlaces');
vi.mock('../../server/weatherService');
vi.mock('../../server/elevenlabs');
vi.mock('../../server/stripe');

describe('Authentication API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should return user data for authenticated requests', async () => {
    const response = await request(app)
      .get('/api/auth/user')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(response.body).toHaveProperty('id');
    expect(response.body).toHaveProperty('email');
  });

  it('should return 401 for unauthenticated requests', async () => {
    await request(app)
      .get('/api/auth/user')
      .expect(401);
  });

  it('should handle invalid session tokens', async () => {
    await request(app)
      .get('/api/auth/user')
      .set('Cookie', 'session=invalid_token')
      .expect(401);
  });
});

describe('Posts API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should fetch all posts successfully', async () => {
    const response = await request(app)
      .get('/api/posts')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    response.body.forEach((post: any) => {
      expect(post).toHaveProperty('id');
      expect(post).toHaveProperty('content');
      expect(post).toHaveProperty('userId');
      expect(post).toHaveProperty('user');
    });
  });

  it('should create new post with valid data', async () => {
    const newPost = {
      content: 'Great round at Pebble Beach today!',
      location: 'Pebble Beach Golf Links',
      golfScore: 78
    };

    const response = await request(app)
      .post('/api/posts')
      .set('Cookie', 'session=mock_session_id')
      .send(newPost)
      .expect(200);

    expect(response.body).toHaveProperty('id');
    expect(response.body.content).toBe(newPost.content);
    expect(response.body.location).toBe(newPost.location);
  });

  it('should reject post creation with invalid data', async () => {
    const invalidPost = {
      content: '', // Empty content should be rejected
      golfScore: 'invalid_score' // Invalid score type
    };

    await request(app)
      .post('/api/posts')
      .set('Cookie', 'session=mock_session_id')
      .send(invalidPost)
      .expect(400);
  });

  it('should require authentication for post creation', async () => {
    const newPost = {
      content: 'Test post content'
    };

    await request(app)
      .post('/api/posts')
      .send(newPost)
      .expect(401);
  });

  it('should handle post liking correctly', async () => {
    // First create a post
    const createResponse = await request(app)
      .post('/api/posts')
      .set('Cookie', 'session=mock_session_id')
      .send({ content: 'Test post for liking' })
      .expect(200);

    const postId = createResponse.body.id;

    // Like the post
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    // Verify like was recorded
    const posts = await request(app)
      .get('/api/posts')
      .expect(200);

    const likedPost = posts.body.find((post: any) => post.id === postId);
    expect(likedPost.likes).toBeGreaterThan(0);
  });

  it('should handle duplicate likes correctly', async () => {
    const createResponse = await request(app)
      .post('/api/posts')
      .set('Cookie', 'session=mock_session_id')
      .send({ content: 'Test post for duplicate liking' })
      .expect(200);

    const postId = createResponse.body.id;

    // Like the post twice
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    // Should toggle like off
    const posts = await request(app)
      .get('/api/posts')
      .expect(200);

    const likedPost = posts.body.find((post: any) => post.id === postId);
    expect(likedPost.likes).toBe(0);
  });
});

describe('Comments API', () => {
  let app: express.Express;
  let testPostId: string;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);

    // Create a test post
    const response = await request(app)
      .post('/api/posts')
      .set('Cookie', 'session=mock_session_id')
      .send({ content: 'Test post for comments' });
    testPostId = response.body.id;
  });

  it('should fetch comments for a post', async () => {
    const response = await request(app)
      .get(`/api/posts/${testPostId}/comments`)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
  });

  it('should create new comment successfully', async () => {
    const newComment = {
      content: 'Great shot! What club did you use?'
    };

    const response = await request(app)
      .post(`/api/posts/${testPostId}/comments`)
      .set('Cookie', 'session=mock_session_id')
      .send(newComment)
      .expect(200);

    expect(response.body).toHaveProperty('id');
    expect(response.body.content).toBe(newComment.content);
    expect(response.body.postId).toBe(testPostId);
  });

  it('should reject empty comments', async () => {
    await request(app)
      .post(`/api/posts/${testPostId}/comments`)
      .set('Cookie', 'session=mock_session_id')
      .send({ content: '' })
      .expect(400);
  });

  it('should require authentication for commenting', async () => {
    await request(app)
      .post(`/api/posts/${testPostId}/comments`)
      .send({ content: 'Test comment' })
      .expect(401);
  });
});

describe('Direct Messaging API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should fetch user conversations', async () => {
    const response = await request(app)
      .get('/api/conversations')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
  });

  it('should create new conversation', async () => {
    const response = await request(app)
      .post('/api/conversations')
      .set('Cookie', 'session=mock_session_id')
      .send({ otherUserId: 'test_user_2' })
      .expect(200);

    expect(response.body).toHaveProperty('id');
    expect(response.body).toHaveProperty('otherUserId');
  });

  it('should send messages in conversation', async () => {
    // Create conversation first
    const convResponse = await request(app)
      .post('/api/conversations')
      .set('Cookie', 'session=mock_session_id')
      .send({ otherUserId: 'test_user_2' });

    const conversationId = convResponse.body.id;

    // Send message
    const messageResponse = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Cookie', 'session=mock_session_id')
      .send({ content: 'Hey, want to play golf this weekend?' })
      .expect(200);

    expect(messageResponse.body).toHaveProperty('id');
    expect(messageResponse.body.content).toBe('Hey, want to play golf this weekend?');
  });

  it('should fetch conversation messages', async () => {
    // Create conversation and send message
    const convResponse = await request(app)
      .post('/api/conversations')
      .set('Cookie', 'session=mock_session_id')
      .send({ otherUserId: 'test_user_2' });

    const conversationId = convResponse.body.id;

    await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Cookie', 'session=mock_session_id')
      .send({ content: 'Test message' });

    // Fetch messages
    const messagesResponse = await request(app)
      .get(`/api/conversations/${conversationId}/messages`)
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(Array.isArray(messagesResponse.body)).toBe(true);
    expect(messagesResponse.body.length).toBeGreaterThan(0);
  });
});

describe('Player Discovery API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should fetch nearby players', async () => {
    const response = await request(app)
      .get('/api/players/nearby?radius=10')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    response.body.forEach((player: any) => {
      expect(player).toHaveProperty('id');
      expect(player).toHaveProperty('name');
      expect(player).toHaveProperty('handicap');
      expect(player).toHaveProperty('distance');
    });
  });

  it('should send round invitations', async () => {
    const response = await request(app)
      .post('/api/players/test_player_id/invite')
      .set('Cookie', 'session=mock_session_id')
      .send({ message: 'Want to play 18 holes this Saturday?' })
      .expect(200);

    expect(response.body).toHaveProperty('id');
    expect(response.body.status).toBe('sent');
  });

  it('should validate invitation data', async () => {
    await request(app)
      .post('/api/players//invite') // Empty player ID
      .set('Cookie', 'session=mock_session_id')
      .send({ message: 'Test invitation' })
      .expect(400);
  });
});

describe('Tee Time Booking API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should fetch user tee time bookings', async () => {
    const response = await request(app)
      .get('/api/tee-times')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
  });

  it('should create new tee time booking', async () => {
    const bookingData = {
      courseId: 'test_course_id',
      bookingDate: '2024-04-15',
      teeTime: '09:00:00',
      players: 4,
      totalAmount: 200
    };

    const response = await request(app)
      .post('/api/tee-times')
      .set('Cookie', 'session=mock_session_id')
      .send(bookingData)
      .expect(200);

    expect(response.body).toHaveProperty('id');
    expect(response.body.courseId).toBe(bookingData.courseId);
    expect(response.body.players).toBe(bookingData.players);
  });

  it('should validate booking data', async () => {
    const invalidBooking = {
      courseId: '', // Empty course ID
      bookingDate: 'invalid-date',
      players: 0 // Invalid player count
    };

    await request(app)
      .post('/api/tee-times')
      .set('Cookie', 'session=mock_session_id')
      .send(invalidBooking)
      .expect(400);
  });

  it('should cancel tee time booking', async () => {
    // Create booking first
    const bookingData = {
      courseId: 'test_course_id',
      bookingDate: '2024-04-15',
      teeTime: '09:00:00',
      players: 2,
      totalAmount: 100
    };

    const createResponse = await request(app)
      .post('/api/tee-times')
      .set('Cookie', 'session=mock_session_id')
      .send(bookingData);

    const bookingId = createResponse.body.id;

    // Cancel booking
    await request(app)
      .delete(`/api/tee-times/${bookingId}`)
      .set('Cookie', 'session=mock_session_id')
      .expect(200);
  });
});

describe('Shopping Cart API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should fetch cart items', async () => {
    const response = await request(app)
      .get('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
  });

  it('should add item to cart', async () => {
    const response = await request(app)
      .post('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .send({ productId: 'test_product_id', quantity: 2 })
      .expect(200);

    expect(response.body).toHaveProperty('id');
    expect(response.body.productId).toBe('test_product_id');
    expect(response.body.quantity).toBe(2);
  });

  it('should update cart item quantity', async () => {
    // Add item first
    await request(app)
      .post('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .send({ productId: 'test_product_id', quantity: 1 });

    // Update quantity
    const response = await request(app)
      .put('/api/cart/test_product_id')
      .set('Cookie', 'session=mock_session_id')
      .send({ quantity: 3 })
      .expect(200);

    expect(response.body.quantity).toBe(3);
  });

  it('should remove item from cart', async () => {
    // Add item first
    await request(app)
      .post('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .send({ productId: 'test_product_id', quantity: 1 });

    // Remove item
    await request(app)
      .delete('/api/cart/test_product_id')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    // Verify item removed
    const cartResponse = await request(app)
      .get('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(cartResponse.body.find((item: any) => item.productId === 'test_product_id')).toBeUndefined();
  });

  it('should clear entire cart', async () => {
    // Add multiple items
    await request(app)
      .post('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .send({ productId: 'product_1', quantity: 1 });

    await request(app)
      .post('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .send({ productId: 'product_2', quantity: 2 });

    // Clear cart
    await request(app)
      .delete('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    // Verify cart is empty
    const cartResponse = await request(app)
      .get('/api/cart')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(cartResponse.body).toHaveLength(0);
  });
});

describe('User Settings API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should fetch user settings', async () => {
    const response = await request(app)
      .get('/api/user/settings')
      .set('Cookie', 'session=mock_session_id')
      .expect(200);

    expect(typeof response.body).toBe('object');
  });

  it('should update user settings', async () => {
    const settingsUpdate = {
      notifications: true,
      emailUpdates: false,
      profileVisibility: 'public',
      preferredTeeTime: 'morning'
    };

    const response = await request(app)
      .patch('/api/user/settings')
      .set('Cookie', 'session=mock_session_id')
      .send(settingsUpdate)
      .expect(200);

    expect(response.body.notifications).toBe(settingsUpdate.notifications);
    expect(response.body.emailUpdates).toBe(settingsUpdate.emailUpdates);
    expect(response.body.profileVisibility).toBe(settingsUpdate.profileVisibility);
  });

  it('should validate settings data', async () => {
    const invalidSettings = {
      notifications: 'invalid_boolean',
      profileVisibility: 'invalid_visibility_option'
    };

    await request(app)
      .patch('/api/user/settings')
      .set('Cookie', 'session=mock_session_id')
      .send(invalidSettings)
      .expect(400);
  });
});

describe('Weather API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should fetch current weather data', async () => {
    const response = await request(app)
      .get('/api/weather/current?lat=36.5674&lng=-121.9531')
      .expect(200);

    expect(response.body).toHaveProperty('current');
    expect(response.body.current).toHaveProperty('temperature');
    expect(response.body.current).toHaveProperty('conditions');
  });

  it('should analyze golf conditions', async () => {
    const response = await request(app)
      .get('/api/weather/golf-conditions?lat=36.5674&lng=-121.9531')
      .expect(200);

    expect(response.body).toHaveProperty('weather');
    expect(response.body).toHaveProperty('golfConditions');
    expect(response.body.golfConditions).toHaveProperty('playability');
    expect(response.body.golfConditions).toHaveProperty('recommendations');
  });

  it('should validate location parameters', async () => {
    await request(app)
      .get('/api/weather/current') // Missing lat/lng
      .expect(400);

    await request(app)
      .get('/api/weather/current?lat=invalid&lng=-121.9531')
      .expect(400);
  });
});

describe('AI Features API', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should generate AI caddy recommendations', async () => {
    const requestData = {
      latitude: 36.5674,
      longitude: -121.9531,
      courses: ['pebble_beach'],
      targetDate: '2024-04-15',
      targetTime: '09:00'
    };

    const response = await request(app)
      .post('/api/ai-caddy/recommendations')
      .send(requestData)
      .expect(200);

    expect(response.body).toHaveProperty('recommendations');
    expect(response.body).toHaveProperty('weather');
    expect(response.body).toHaveProperty('golfConditions');
    expect(Array.isArray(response.body.recommendations)).toBe(true);
  });

  it('should validate AI caddy request data', async () => {
    const invalidRequest = {
      // Missing required latitude/longitude
      courses: ['test_course']
    };

    await request(app)
      .post('/api/ai-caddy/recommendations')
      .send(invalidRequest)
      .expect(400);
  });
});

describe('Error Handling', () => {
  let app: express.Express;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
  });

  it('should handle database connection errors', async () => {
    // Mock database error
    vi.spyOn(storage, 'getPosts').mockRejectedValue(new Error('Database connection failed'));

    await request(app)
      .get('/api/posts')
      .expect(500);
  });

  it('should handle malformed JSON requests', async () => {
    await request(app)
      .post('/api/posts')
      .set('Cookie', 'session=mock_session_id')
      .set('Content-Type', 'application/json')
      .send('{ invalid json }')
      .expect(400);
  });

  it('should handle missing required fields', async () => {
    await request(app)
      .post('/api/posts')
      .set('Cookie', 'session=mock_session_id')
      .send({}) // Empty object missing required fields
      .expect(400);
  });

  it('should handle non-existent resource IDs', async () => {
    await request(app)
      .get('/api/posts/non_existent_id/comments')
      .expect(404);
  });

  it('should handle rate limiting', async () => {
    // Simulate rapid requests
    const requests = Array.from({ length: 100 }, () =>
      request(app)
        .get('/api/posts')
        .set('Cookie', 'session=mock_session_id')
    );

    const responses = await Promise.allSettled(requests);
    
    // Should have some rate-limited responses
    const rateLimitedResponses = responses.filter(
      result => result.status === 'fulfilled' && result.value.status === 429
    );
    
    expect(rateLimitedResponses.length).toBeGreaterThan(0);
  });
});