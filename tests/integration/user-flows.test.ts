// Integration Tests for Complete User Flows
// Tests end-to-end scenarios combining multiple features

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { registerRoutes } from '../../server/routes';

describe('Complete User Journey Integration Tests', () => {
  let app: express.Express;
  let userSession: string;
  let secondUserSession: string;

  beforeEach(async () => {
    app = express();
    await registerRoutes(app);
    
    // Create test user sessions
    userSession = 'mock_session_user_1';
    secondUserSession = 'mock_session_user_2';
  });

  describe('New User Onboarding Flow', () => {
    it('should complete full onboarding journey', async () => {
      // 1. User lands on platform (unauthenticated)
      const landingResponse = await request(app)
        .get('/')
        .expect(200);

      // 2. User logs in via OAuth
      const authResponse = await request(app)
        .get('/api/auth/user')
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      expect(authResponse.body).toHaveProperty('id');
      expect(authResponse.body).toHaveProperty('email');

      // 3. User updates their profile
      const profileUpdate = {
        bio: 'Golf enthusiast from California',
        handicap: 15.5,
        profileVisibility: 'public'
      };

      await request(app)
        .patch('/api/user/settings')
        .set('Cookie', `session=${userSession}`)
        .send(profileUpdate)
        .expect(200);

      // 4. User creates their first post
      const firstPost = {
        content: 'Just joined CaddyShack! Excited to connect with other golfers 🏌️‍♂️',
        location: 'San Francisco, CA'
      };

      const postResponse = await request(app)
        .post('/api/posts')
        .set('Cookie', `session=${userSession}`)
        .send(firstPost)
        .expect(200);

      expect(postResponse.body.content).toBe(firstPost.content);

      // 5. User explores nearby players
      const playersResponse = await request(app)
        .get('/api/players/nearby?radius=25')
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      expect(Array.isArray(playersResponse.body)).toBe(true);

      // 6. User makes their first tee time booking
      const bookingData = {
        courseId: 'onboarding_course_id',
        bookingDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days from now
        teeTime: '09:00:00',
        players: 1,
        totalAmount: 125
      };

      const bookingResponse = await request(app)
        .post('/api/tee-times')
        .set('Cookie', `session=${userSession}`)
        .send(bookingData)
        .expect(200);

      expect(bookingResponse.body.courseId).toBe(bookingData.courseId);
    });
  });

  describe('Social Interaction Flow', () => {
    it('should handle complete social interaction cycle', async () => {
      // 1. User 1 creates a post about their recent game
      const golfPost = {
        content: 'Amazing round at Pebble Beach today! Shot 82, my best score this year!',
        location: 'Pebble Beach Golf Links',
        golfScore: 82,
        achievements: ['personal_best', 'under_85']
      };

      const postResponse = await request(app)
        .post('/api/posts')
        .set('Cookie', `session=${userSession}`)
        .send(golfPost)
        .expect(200);

      const postId = postResponse.body.id;

      // 2. User 2 discovers the post and likes it
      await request(app)
        .post(`/api/posts/${postId}/like`)
        .set('Cookie', `session=${secondUserSession}`)
        .expect(200);

      // 3. User 2 comments on the post
      const comment = {
        content: 'Incredible score! What was your secret weapon club today?'
      };

      const commentResponse = await request(app)
        .post(`/api/posts/${postId}/comments`)
        .set('Cookie', `session=${secondUserSession}`)
        .send(comment)
        .expect(200);

      expect(commentResponse.body.content).toBe(comment.content);

      // 4. User 2 follows User 1
      const userId1 = postResponse.body.userId;
      await request(app)
        .post(`/api/users/${userId1}/follow`)
        .set('Cookie', `session=${secondUserSession}`)
        .expect(200);

      // 5. User 2 starts a direct conversation with User 1
      const conversationResponse = await request(app)
        .post('/api/conversations')
        .set('Cookie', `session=${secondUserSession}`)
        .send({ otherUserId: userId1 })
        .expect(200);

      const conversationId = conversationResponse.body.id;

      // 6. User 2 sends a message about playing together
      const message = {
        content: 'Hey! Saw your amazing round at Pebble Beach. Would you like to play together sometime? I\'m also in the Bay Area!'
      };

      await request(app)
        .post(`/api/conversations/${conversationId}/messages`)
        .set('Cookie', `session=${secondUserSession}`)
        .send(message)
        .expect(200);

      // 7. User 1 responds to the message
      const reply = {
        content: 'Absolutely! I\'d love to play a round together. How about this weekend at Monterey Peninsula?'
      };

      await request(app)
        .post(`/api/conversations/${conversationId}/messages`)
        .set('Cookie', `session=${userSession}`)
        .send(reply)
        .expect(200);

      // 8. Verify the conversation exists and has messages
      const messagesResponse = await request(app)
        .get(`/api/conversations/${conversationId}/messages`)
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      expect(messagesResponse.body).toHaveLength(2);
      expect(messagesResponse.body[0].content).toBe(message.content);
      expect(messagesResponse.body[1].content).toBe(reply.content);
    });
  });

  describe('Golf Round Planning Flow', () => {
    it('should complete full round planning and execution', async () => {
      // 1. User checks weather conditions for planning
      const weatherResponse = await request(app)
        .get('/api/weather/golf-conditions?lat=36.5674&lng=-121.9531')
        .expect(200);

      expect(weatherResponse.body).toHaveProperty('golfConditions');
      const isGoodWeather = weatherResponse.body.golfConditions.playability > 0.7;

      if (isGoodWeather) {
        // 2. User gets AI caddy recommendations
        const aiRequest = {
          latitude: 36.5674,
          longitude: -121.9531,
          courses: ['pebble_beach', 'spyglass_hill'],
          targetDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Tomorrow
          targetTime: '10:00'
        };

        const aiResponse = await request(app)
          .post('/api/ai-caddy/recommendations')
          .send(aiRequest)
          .expect(200);

        expect(aiResponse.body.recommendations).toHaveLength.greaterThan(0);

        // 3. User books a tee time based on recommendations
        const recommendedCourse = aiResponse.body.recommendations[0];
        const teeTimeBooking = {
          courseId: recommendedCourse.courseId || 'recommended_course',
          bookingDate: aiRequest.targetDate,
          teeTime: aiRequest.targetTime + ':00',
          players: 2,
          totalAmount: recommendedCourse.price || 150
        };

        const bookingResponse = await request(app)
          .post('/api/tee-times')
          .set('Cookie', `session=${userSession}`)
          .send(teeTimeBooking)
          .expect(200);

        const bookingId = bookingResponse.body.id;

        // 4. User invites a playing partner
        const invitationResponse = await request(app)
          .post('/api/players/partner_user_id/invite')
          .set('Cookie', `session=${userSession}`)
          .send({ 
            message: `Want to join me for a round at ${recommendedCourse.courseName || 'Pebble Beach'} tomorrow at ${aiRequest.targetTime}?`,
            bookingId: bookingId
          })
          .expect(200);

        expect(invitationResponse.body.status).toBe('sent');

        // 5. User creates a scorecard for the upcoming round
        const scorecardData = {
          courseId: teeTimeBooking.courseId,
          courseName: recommendedCourse.courseName || 'Test Course',
          date: teeTimeBooking.bookingDate,
          holes: Array.from({ length: 18 }, (_, i) => ({
            hole: i + 1,
            par: i < 6 ? 4 : i < 12 ? 3 : i < 16 ? 4 : 5,
            distance: 150 + (i * 20),
            score: null
          }))
        };

        const scorecardResponse = await request(app)
          .post('/api/scorecards')
          .set('Cookie', `session=${userSession}`)
          .send(scorecardData)
          .expect(200);

        expect(scorecardResponse.body.holes).toHaveLength(18);
        expect(scorecardResponse.body.courseId).toBe(teeTimeBooking.courseId);
      }
    });
  });

  describe('E-commerce Purchase Flow', () => {
    it('should complete full shopping and checkout process', async () => {
      // 1. User browses pro shop
      const productsResponse = await request(app)
        .get('/api/products')
        .expect(200);

      expect(Array.isArray(productsResponse.body)).toBe(true);
      expect(productsResponse.body.length).toBeGreaterThan(0);

      const testProduct = productsResponse.body[0];

      // 2. User adds item to cart
      await request(app)
        .post('/api/cart')
        .set('Cookie', `session=${userSession}`)
        .send({ productId: testProduct.id, quantity: 2 })
        .expect(200);

      // 3. User adds another item
      const secondProduct = productsResponse.body[1] || productsResponse.body[0];
      await request(app)
        .post('/api/cart')
        .set('Cookie', `session=${userSession}`)
        .send({ productId: secondProduct.id, quantity: 1 })
        .expect(200);

      // 4. User views cart
      const cartResponse = await request(app)
        .get('/api/cart')
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      expect(cartResponse.body.length).toBeGreaterThan(0);
      const totalItems = cartResponse.body.reduce((sum: number, item: any) => sum + item.quantity, 0);
      expect(totalItems).toBe(3); // 2 + 1

      // 5. User updates quantity
      await request(app)
        .put(`/api/cart/${testProduct.id}`)
        .set('Cookie', `session=${userSession}`)
        .send({ quantity: 3 })
        .expect(200);

      // 6. User removes one item
      await request(app)
        .delete(`/api/cart/${secondProduct.id}`)
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      // 7. Verify final cart state
      const finalCartResponse = await request(app)
        .get('/api/cart')
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      expect(finalCartResponse.body).toHaveLength(1);
      expect(finalCartResponse.body[0].quantity).toBe(3);

      // 8. User proceeds to checkout (payment intent creation)
      const paymentData = {
        items: finalCartResponse.body,
        amount: finalCartResponse.body.reduce((sum: number, item: any) => 
          sum + (item.product.price * item.quantity), 0
        )
      };

      const paymentResponse = await request(app)
        .post('/api/create-payment-intent')
        .set('Cookie', `session=${userSession}`)
        .send(paymentData)
        .expect(200);

      expect(paymentResponse.body).toHaveProperty('clientSecret');

      // 9. After successful payment, clear cart
      await request(app)
        .delete('/api/cart')
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      // 10. Verify cart is empty
      const emptyCartResponse = await request(app)
        .get('/api/cart')
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      expect(emptyCartResponse.body).toHaveLength(0);
    });
  });

  describe('Caddy Booking Flow', () => {
    it('should complete full caddy booking process', async () => {
      // 1. User searches for available caddies
      const caddiesResponse = await request(app)
        .get('/api/caddies?latitude=36.5674&longitude=-121.9531&radius=25')
        .expect(200);

      expect(Array.isArray(caddiesResponse.body)).toBe(true);
      
      if (caddiesResponse.body.length > 0) {
        const selectedCaddy = caddiesResponse.body.find((caddy: any) => caddy.isAvailable) || caddiesResponse.body[0];

        // 2. User views caddy profile and reviews
        const reviewsResponse = await request(app)
          .get(`/api/caddies/${selectedCaddy.id}/reviews`)
          .expect(200);

        expect(Array.isArray(reviewsResponse.body)).toBe(true);

        // 3. User books the caddy
        const bookingData = {
          caddyId: selectedCaddy.id,
          bookingDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          startTime: '09:00',
          duration: 240, // 4 hours
          hourlyRate: selectedCaddy.hourlyRate,
          totalAmount: selectedCaddy.hourlyRate * 4,
          platformFee: selectedCaddy.hourlyRate * 4 * 0.15,
          caddyEarnings: selectedCaddy.hourlyRate * 4 * 0.85,
          notes: 'Looking forward to improving my game!'
        };

        const caddyBookingResponse = await request(app)
          .post('/api/caddy-bookings')
          .set('Cookie', `session=${userSession}`)
          .send(bookingData)
          .expect(200);

        expect(caddyBookingResponse.body).toHaveProperty('id');
        expect(caddyBookingResponse.body.caddyId).toBe(selectedCaddy.id);

        const bookingId = caddyBookingResponse.body.id;

        // 4. User gets booking confirmation and details
        const bookingDetailsResponse = await request(app)
          .get(`/api/caddy-bookings/${bookingId}`)
          .set('Cookie', `session=${userSession}`)
          .expect(200);

        expect(bookingDetailsResponse.body.id).toBe(bookingId);
        expect(bookingDetailsResponse.body.status).toBe('confirmed');

        // 5. After the round, user leaves a review
        const reviewData = {
          caddyId: selectedCaddy.id,
          rating: 5,
          comment: 'Outstanding caddy! Really helped improve my short game and course management. Highly recommend!',
          bookingId: bookingId
        };

        const reviewResponse = await request(app)
          .post('/api/caddy-reviews')
          .set('Cookie', `session=${userSession}`)
          .send(reviewData)
          .expect(200);

        expect(reviewResponse.body.rating).toBe(5);
        expect(reviewResponse.body.caddyId).toBe(selectedCaddy.id);
      }
    });
  });

  describe('Multi-Feature Integration Flow', () => {
    it('should handle complex multi-feature user journey', async () => {
      // This test combines multiple features in a realistic user journey
      
      // 1. Morning: User checks weather and gets AI recommendations
      const weatherResponse = await request(app)
        .get('/api/weather/golf-conditions?lat=36.5674&lng=-121.9531')
        .expect(200);

      const aiRequest = {
        latitude: 36.5674,
        longitude: -121.9531,
        courses: ['pebble_beach'],
        targetDate: new Date().toISOString().split('T')[0],
        targetTime: '14:00'
      };

      const aiResponse = await request(app)
        .post('/api/ai-caddy/recommendations')
        .send(aiRequest)
        .expect(200);

      // 2. User books tee time and caddy for afternoon round
      const teeTimeBooking = {
        courseId: 'pebble_beach_id',
        bookingDate: aiRequest.targetDate,
        teeTime: '14:00:00',
        players: 1,
        totalAmount: 400
      };

      const teeTimeResponse = await request(app)
        .post('/api/tee-times')
        .set('Cookie', `session=${userSession}`)
        .send(teeTimeBooking)
        .expect(200);

      // 3. User creates pre-round post
      const preRoundPost = {
        content: 'Beautiful day for golf at Pebble Beach! About to tee off for an afternoon round. Weather is perfect! 🌞⛳',
        location: 'Pebble Beach Golf Links'
      };

      const prePostResponse = await request(app)
        .post('/api/posts')
        .set('Cookie', `session=${userSession}`)
        .send(preRoundPost)
        .expect(200);

      // 4. User starts digital scorecard
      const scorecardData = {
        courseId: teeTimeBooking.courseId,
        courseName: 'Pebble Beach Golf Links',
        date: teeTimeBooking.bookingDate,
        holes: Array.from({ length: 18 }, (_, i) => ({
          hole: i + 1,
          par: [4,4,4,4,3,5,3,4,4,4,4,3,5,3,5,4,3,4][i],
          distance: [373,502,390,331,188,523,106,418,464,446,384,202,399,573,397,403,178,548][i],
          score: null
        }))
      };

      const scorecardResponse = await request(app)
        .post('/api/scorecards')
        .set('Cookie', `session=${userSession}`)
        .send(scorecardData)
        .expect(200);

      const scorecardId = scorecardResponse.body.id;

      // 5. During round: User updates scores for first 9 holes
      const firstNineScores = [4, 5, 4, 4, 3, 6, 3, 5, 5]; // 39 for front 9
      const updatedScorecard = {
        holes: scorecardData.holes.map((hole, index) => ({
          ...hole,
          score: index < 9 ? firstNineScores[index] : null
        }))
      };

      await request(app)
        .put(`/api/scorecards/${scorecardId}`)
        .set('Cookie', `session=${userSession}`)
        .send(updatedScorecard)
        .expect(200);

      // 6. Turn post: User shares progress
      const turnPost = {
        content: 'Made the turn at Pebble Beach! Shot 39 on the front 9 - feeling good about the back nine! 🏌️‍♂️',
        location: 'Pebble Beach Golf Links - 10th Tee',
        golfScore: 39
      };

      await request(app)
        .post('/api/posts')
        .set('Cookie', `session=${userSession}`)
        .send(turnPost)
        .expect(200);

      // 7. Complete round: Final scorecard update
      const finalScores = [...firstNineScores, 4, 4, 3, 5, 3, 6, 4, 3, 5]; // 37 for back 9, 76 total
      const finalScorecard = {
        holes: scorecardData.holes.map((hole, index) => ({
          ...hole,
          score: finalScores[index]
        })),
        finalScore: finalScores.reduce((a, b) => a + b, 0),
        isCompleted: true
      };

      await request(app)
        .put(`/api/scorecards/${scorecardId}`)
        .set('Cookie', `session=${userSession}`)
        .send(finalScorecard)
        .expect(200);

      // 8. Post-round: User shares final results
      const finalPost = {
        content: 'What an incredible round at Pebble Beach! Shot a 76 (-2 under my handicap)! The course was in perfect condition and the views were breathtaking. Already planning my next visit! 🏆⛳',
        location: 'Pebble Beach Golf Links - 18th Green',
        golfScore: 76,
        achievements: ['under_handicap', 'pebble_beach_complete']
      };

      const finalPostResponse = await request(app)
        .post('/api/posts')
        .set('Cookie', `session=${userSession}`)
        .send(finalPost)
        .expect(200);

      // 9. User buys merchandise as memento
      await request(app)
        .post('/api/cart')
        .set('Cookie', `session=${userSession}`)
        .send({ productId: 'pebble_beach_hat', quantity: 1 })
        .expect(200);

      await request(app)
        .post('/api/cart')
        .set('Cookie', `session=${userSession}`)
        .send({ productId: 'scorecard_holder', quantity: 1 })
        .expect(200);

      // 10. Verify the complete journey data integrity
      const userBookingsResponse = await request(app)
        .get('/api/tee-times')
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      const userScorecardsResponse = await request(app)
        .get('/api/scorecards')
        .set('Cookie', `session=${userSession}`)
        .expect(200);

      const userPostsResponse = await request(app)
        .get('/api/posts')
        .expect(200);

      // Validate all parts of the journey
      expect(userBookingsResponse.body.some((b: any) => b.courseId === teeTimeBooking.courseId)).toBe(true);
      expect(userScorecardsResponse.body.some((s: any) => s.finalScore === 76)).toBe(true);
      expect(userPostsResponse.body.some((p: any) => p.golfScore === 76)).toBe(true);
    });
  });
});