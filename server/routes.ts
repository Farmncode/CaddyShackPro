import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { GooglePlacesService } from "./services/googlePlaces";
import { YouTubeMusicService } from "./services/youtubeMusic";
import {
  insertCaddyBookingSchema,
  insertPostSchema,
  insertTeeTimeBookingSchema,
  insertCaddyReviewSchema,
  insertPostCommentSchema,
  insertPostLikeSchema,
  insertUserFollowSchema,
  insertScorecardSchema,
  insertEnterpriseStaffSchema,
  insertCourseProductSchema,
  insertOrderSchema,
  insertOrderItemSchema,
  insertConversationSchema,
  insertDirectMessageSchema,
  insertUserSettingsSchema,
  insertCartItemSchema,
} from "@shared/schema";
import { ElevenLabsService } from "./elevenlabs";
import { stripeService } from "./stripe";
import { adm } from "./adm/core";
import { admTelemetryMiddleware, admErrorMiddleware, admHealthMiddleware, admDashboardRoutes } from "./adm/middleware";
import { api } from "./api/core";
import { apiMetricsMiddleware, apiDashboardRoutes } from "./api/middleware";
import { aiCoachService } from "./aiCoach";

export async function registerRoutes(app: Express): Promise<Server> {
  // Start ADM (AI Debugging Machine) for autonomous monitoring
  console.log('🤖 Starting AI Debugging Machine...');
  await adm.start();
  
  // Start API (AI Product Improver) for continuous optimization
  console.log('🚀 Starting AI Product Improver...');
  await api.start();
  
  // ADM middleware - add early for comprehensive monitoring
  app.use(admTelemetryMiddleware());
  app.use(admHealthMiddleware());
  
  // API middleware - track product metrics
  app.use(apiMetricsMiddleware());
  
  // Auth middleware
  await setupAuth(app);

  // File download route for iPad/mobile
  app.get('/download/source-code', async (req, res) => {
    try {
      const path = require('path');
      const fs = require('fs');
      const filePath = path.join(process.cwd(), 'caddyshack-complete-source.tar.gz');
      
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Source code archive not found" });
      }
      
      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader('Content-Disposition', 'attachment; filename="caddyshack-complete-source.tar.gz"');
      res.setHeader('Content-Length', fs.statSync(filePath).size);
      
      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);
    } catch (error) {
      console.error("Error downloading source code:", error);
      res.status(500).json({ message: "Failed to download source code" });
    }
  });

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Posts routes
  app.get('/api/posts', async (req, res) => {
    try {
      const posts = await storage.getPosts();
      res.json(posts);
    } catch (error) {
      console.error("Error fetching posts:", error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  app.post('/api/posts', isAuthenticated, async (req: any, res) => {
    try {
      const postData = insertPostSchema.parse({
        ...req.body,
        authorId: req.user.claims.sub,
      });
      const post = await storage.createPost(postData);
      res.json(post);
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(400).json({ message: "Failed to create post" });
    }
  });

  app.post('/api/posts/:id/like', isAuthenticated, async (req: any, res) => {
    try {
      await storage.likePost(req.params.id, req.user.claims.sub);
      res.json({ success: true });
    } catch (error) {
      console.error("Error liking post:", error);
      res.status(400).json({ message: "Failed to like post" });
    }
  });

  // Enhanced Social Features - Comments
  app.get('/api/posts/:id/comments', async (req, res) => {
    try {
      const comments = await storage.getPostComments(req.params.id);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post('/api/posts/:id/comments', isAuthenticated, async (req: any, res) => {
    try {
      const commentData = insertPostCommentSchema.parse({
        ...req.body,
        postId: req.params.id,
        userId: req.user.claims.sub,
      });
      const comment = await storage.createPostComment(commentData);
      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(400).json({ message: "Failed to create comment" });
    }
  });

  // User Follow System
  app.post('/api/users/:id/follow', isAuthenticated, async (req: any, res) => {
    try {
      const follow = await storage.toggleUserFollow(req.params.id, req.user.claims.sub);
      res.json({ following: !!follow });
    } catch (error) {
      console.error("Error following user:", error);
      res.status(400).json({ message: "Failed to follow user" });
    }
  });

  app.get('/api/users/:id/followers', async (req, res) => {
    try {
      const followers = await storage.getUserFollowers(req.params.id);
      res.json(followers);
    } catch (error) {
      console.error("Error fetching followers:", error);
      res.status(500).json({ message: "Failed to fetch followers" });
    }
  });

  app.get('/api/users/:id/following', async (req, res) => {
    try {
      const following = await storage.getUserFollowing(req.params.id);
      res.json(following);
    } catch (error) {
      console.error("Error fetching following:", error);
      res.status(500).json({ message: "Failed to fetch following" });
    }
  });

  // Direct Messaging Routes
  app.get('/api/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const conversations = await storage.getUserConversations(req.user.claims.sub);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.post('/api/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const { otherUserId } = req.body;
      const conversation = await storage.getOrCreateConversation(req.user.claims.sub, otherUserId);
      res.json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(400).json({ message: "Failed to create conversation" });
    }
  });

  app.get('/api/conversations/:id/messages', isAuthenticated, async (req: any, res) => {
    try {
      const messages = await storage.getConversationMessages(req.params.id);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/conversations/:id/messages', isAuthenticated, async (req: any, res) => {
    try {
      const messageData = insertDirectMessageSchema.parse({
        ...req.body,
        conversationId: req.params.id,
        senderId: req.user.claims.sub,
      });
      const message = await storage.sendDirectMessage(messageData);
      res.json(message);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(400).json({ message: "Failed to send message" });
    }
  });

  app.put('/api/messages/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      await storage.markMessageAsRead(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(400).json({ message: "Failed to mark message as read" });
    }
  });

  // Player discovery and invitation routes
  app.get('/api/players/nearby', isAuthenticated, async (req: any, res) => {
    try {
      const radius = parseInt(req.query.radius as string) || 10;
      const nearbyPlayers = await storage.getNearbyPlayers(req.user.claims.sub, radius);
      res.json(nearbyPlayers);
    } catch (error) {
      console.error("Error fetching nearby players:", error);
      res.status(500).json({ message: "Failed to fetch nearby players" });
    }
  });

  app.post('/api/players/:id/invite', isAuthenticated, async (req: any, res) => {
    try {
      const invitation = await storage.sendRoundInvitation({
        senderId: req.user.claims.sub,
        receiverId: req.params.id,
        message: req.body.message || "Would you like to play a round of golf?",
      });
      res.json(invitation);
    } catch (error) {
      console.error("Error sending invitation:", error);
      res.status(400).json({ message: "Failed to send invitation" });
    }
  });

  // User Settings Routes
  app.get('/api/user/settings', isAuthenticated, async (req: any, res) => {
    try {
      const settings = await storage.getUserSettings(req.user.claims.sub);
      res.json(settings || {});
    } catch (error) {
      console.error("Error fetching user settings:", error);
      res.status(500).json({ message: "Failed to fetch user settings" });
    }
  });

  app.patch('/api/user/settings', isAuthenticated, async (req: any, res) => {
    try {
      const settingsData = insertUserSettingsSchema.partial().parse(req.body);
      const settings = await storage.updateUserSettings(req.user.claims.sub, settingsData);
      res.json(settings);
    } catch (error) {
      console.error("Error updating user settings:", error);
      res.status(400).json({ message: "Failed to update user settings" });
    }
  });

  // Shopping Cart Routes
  app.get('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      const cartItems = await storage.getCartItems(req.user.claims.sub);
      res.json(cartItems);
    } catch (error) {
      console.error("Error fetching cart:", error);
      res.status(500).json({ message: "Failed to fetch cart" });
    }
  });

  app.post('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      const { productId, quantity } = insertCartItemSchema.parse(req.body);
      const cartItem = await storage.addToCart(req.user.claims.sub, productId, quantity);
      res.json(cartItem);
    } catch (error) {
      console.error("Error adding to cart:", error);
      res.status(400).json({ message: "Failed to add to cart" });
    }
  });

  app.put('/api/cart/:productId', isAuthenticated, async (req: any, res) => {
    try {
      const { quantity } = req.body;
      const cartItem = await storage.updateCartItem(req.user.claims.sub, req.params.productId, quantity);
      res.json(cartItem);
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(400).json({ message: "Failed to update cart item" });
    }
  });

  app.delete('/api/cart/:productId', isAuthenticated, async (req: any, res) => {
    try {
      await storage.removeFromCart(req.user.claims.sub, req.params.productId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from cart:", error);
      res.status(400).json({ message: "Failed to remove from cart" });
    }
  });

  app.delete('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      await storage.clearCart(req.user.claims.sub);
      res.json({ success: true });
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(400).json({ message: "Failed to clear cart" });
    }
  });

  // Player Discovery Routes  
  app.get('/api/players/nearby', isAuthenticated, async (req: any, res) => {
    try {
      const { latitude, longitude, radius } = req.query;
      const filters = latitude && longitude ? { 
        latitude: parseFloat(latitude as string), 
        longitude: parseFloat(longitude as string), 
        radius: radius ? parseInt(radius as string) : 25 
      } : undefined;
      
      const nearbyPlayers = await storage.getCaddies(filters); // Reuse caddy logic for players
      res.json(nearbyPlayers);
    } catch (error) {
      console.error("Error fetching nearby players:", error);
      res.status(500).json({ message: "Failed to fetch nearby players" });
    }
  });

  // Tee Time Booking Routes
  app.get('/api/tee-times', isAuthenticated, async (req: any, res) => {
    try {
      const bookings = await storage.getTeeTimeBookings(req.user.claims.sub);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching tee time bookings:", error);
      res.status(500).json({ message: "Failed to fetch tee time bookings" });
    }
  });

  app.post('/api/tee-times', isAuthenticated, async (req: any, res) => {
    try {
      const bookingData = insertTeeTimeBookingSchema.parse({
        ...req.body,
        userId: req.user.claims.sub,
      });
      const booking = await storage.createTeeTimeBooking(bookingData);
      res.json(booking);
    } catch (error) {
      console.error("Error creating tee time booking:", error);
      res.status(400).json({ message: "Failed to create tee time booking" });
    }
  });

  app.delete('/api/tee-times/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.cancelTeeTimeBooking(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error canceling tee time booking:", error);
      res.status(400).json({ message: "Failed to cancel tee time booking" });
    }
  });

  // Caddies routes
  app.get('/api/caddies', async (req, res) => {
    try {
      const caddies = await storage.getCaddies();
      res.json(caddies);
    } catch (error) {
      console.error("Error fetching caddies:", error);
      res.status(500).json({ message: "Failed to fetch caddies" });
    }
  });

  // Scorecards routes
  app.get('/api/scorecards', isAuthenticated, async (req: any, res) => {
    try {
      const scorecards = await storage.getScorecards(req.user.claims.sub);
      res.json(scorecards);
    } catch (error) {
      console.error("Error fetching scorecards:", error);
      res.status(500).json({ message: "Failed to fetch scorecards" });
    }
  });

  app.post('/api/scorecards', isAuthenticated, async (req: any, res) => {
    try {
      const scorecardData = insertScorecardSchema.parse({
        ...req.body,
        createdById: req.user.claims.sub,
      });
      const scorecard = await storage.createScorecard(scorecardData);
      res.json(scorecard);
    } catch (error) {
      console.error("Error creating scorecard:", error);
      res.status(400).json({ message: "Failed to create scorecard" });
    }
  });

  app.patch('/api/scorecards/:id', isAuthenticated, async (req: any, res) => {
    try {
      const scorecardData = insertScorecardSchema.partial().parse(req.body);
      const scorecard = await storage.updateScorecard(req.params.id, scorecardData);
      res.json(scorecard);
    } catch (error) {
      console.error("Error updating scorecard:", error);
      res.status(400).json({ message: "Failed to update scorecard" });
    }
  });

  // Products routes
  app.get('/api/products', async (req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // Weather API routes
  app.get('/api/weather/current', async (req, res) => {
    try {
      const { lat, lng } = req.query;
      
      if (!lat || !lng) {
        return res.status(400).json({ message: "Latitude and longitude required" });
      }
      
      const { weatherService } = await import('./weatherService');
      const weather = await weatherService.getCurrentWeather(
        parseFloat(lat as string), 
        parseFloat(lng as string)
      );
      
      if (!weather) {
        return res.status(500).json({ message: "Failed to fetch weather data" });
      }
      
      res.json(weather);
    } catch (error) {
      console.error("Error fetching current weather:", error);
      res.status(500).json({ message: "Failed to fetch weather data" });
    }
  });

  app.get('/api/weather/golf-conditions', async (req, res) => {
    try {
      const { lat, lng } = req.query;
      
      if (!lat || !lng) {
        return res.status(400).json({ message: "Latitude and longitude required" });
      }
      
      const { weatherService } = await import('./weatherService');
      const weatherData = await weatherService.getWeatherData(
        parseFloat(lat as string), 
        parseFloat(lng as string)
      );
      
      if (!weatherData) {
        return res.status(500).json({ message: "Failed to fetch weather data" });
      }
      
      const golfConditions = weatherService.analyzeGolfConditions(
        weatherData.current, 
        weatherData.hourly
      );
      
      res.json({
        weather: weatherData,
        golfConditions
      });
    } catch (error) {
      console.error("Error analyzing golf conditions:", error);
      res.status(500).json({ message: "Failed to analyze golf conditions" });
    }
  });

  // AI Caddy recommendations
  app.post('/api/ai-caddy/recommendations', async (req, res) => {
    try {
      const { latitude, longitude, courses, targetDate, targetTime } = req.body;
      
      if (!latitude || !longitude) {
        return res.status(400).json({ message: "User location required" });
      }
      
      const { weatherService } = await import('./weatherService');
      const { aiCaddyService } = await import('./aiCaddy');
      
      // Get weather data for the location
      const weatherData = await weatherService.getWeatherData(latitude, longitude);
      if (!weatherData) {
        return res.status(500).json({ message: "Failed to fetch weather data" });
      }
      
      // Analyze golf conditions
      const golfConditions = weatherService.analyzeGolfConditions(
        weatherData.current, 
        weatherData.hourly
      );
      
      // Generate AI recommendations
      const recommendations = await aiCaddyService.generateCourseRecommendations({
        userLocation: { latitude, longitude },
        courses: courses || [],
        weather: weatherData.current,
        golfConditions,
        targetDate,
        targetTime
      });
      
      res.json({
        recommendations,
        weather: weatherData,
        golfConditions,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error generating AI recommendations:", error);
      res.status(500).json({ message: "Failed to generate recommendations" });
    }
  });

  // Golf courses routes with real GPS integration
  app.get('/api/courses', async (req, res) => {
    try {
      const { latitude, longitude, radius, search, state, city } = req.query;
      
      const googlePlacesService = new GooglePlacesService();
      
      if (latitude && longitude) {
        // Location-based search
        const lat = parseFloat(latitude as string);
        const lng = parseFloat(longitude as string);
        const searchRadius = radius ? parseInt(radius as string) * 1000 : 25000; // Convert km to meters
        
        console.log(`Fetching golf courses near ${lat}, ${lng} within ${searchRadius}m`);
        
        const courses = await googlePlacesService.findNearbyGolfCourses({ lat, lng }, searchRadius);
        
        console.log(`Returning ${courses.length} courses from Google Places API`);
        res.json(courses);
      } else if (search || state || city) {
        // Text-based search across entire US
        let searchQuery = 'golf course ';
        if (search) searchQuery += search + ' ';
        if (city) searchQuery += city + ' ';
        if (state) searchQuery += state + ' ';
        searchQuery += 'United States';
        
        console.log(`Searching for golf courses with query: ${searchQuery}`);
        
        const courses = await googlePlacesService.searchGolfCoursesByText(searchQuery);
        
        console.log(`Returning ${courses.length} courses from text search`);
        res.json(courses);
      } else {
        // Fallback to database courses
        const courses = await storage.getGolfCourses();
        res.json(courses);
      }
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });

  // Get detailed hole-by-hole GPS coordinates for professional course layout
  app.get('/api/courses/:courseId/holes', async (req, res) => {
    try {
      const { courseId } = req.params;
      const googlePlacesService = new GooglePlacesService();
      
      // Get the base course information
      const course = await googlePlacesService.getCourseDetails(courseId);
      if (!course) {
        return res.status(404).json({ error: 'Course not found' });
      }
      
      // Generate professional-style hole data with realistic GPS coordinates
      // This simulates what professional golf APIs like GolfLogix/18birdies provide
      const holes = Array.from({ length: 18 }, (_, index) => {
        const holeNumber = index + 1;
        
        // Create realistic hole layouts based on common golf course design patterns
        const getHoleCoordinates = (holeNum: number, baseLat: number, baseLng: number) => {
          // Golf courses typically spread holes across 150-200 acres
          // Create realistic 18-hole routing pattern like professional courses
          const routingPatterns = {
            1: { latOffset: 0.000, lngOffset: 0.000 },        // Start at clubhouse
            2: { latOffset: 0.006, lngOffset: 0.003 },        // NE direction
            3: { latOffset: 0.008, lngOffset: 0.008 },        // Continue NE
            4: { latOffset: 0.003, lngOffset: 0.012 },        // Turn east
            5: { latOffset: -0.002, lngOffset: 0.015 },       // SE direction
            6: { latOffset: -0.007, lngOffset: 0.013 },       // Turn back S
            7: { latOffset: -0.010, lngOffset: 0.008 },       // SW direction
            8: { latOffset: -0.008, lngOffset: 0.003 },       // W direction
            9: { latOffset: -0.003, lngOffset: -0.001 },      // Return toward clubhouse
            10: { latOffset: 0.002, lngOffset: -0.005 },      // Start back 9 - NW
            11: { latOffset: 0.008, lngOffset: -0.008 },      // Far NW corner
            12: { latOffset: 0.013, lngOffset: -0.005 },      // N direction
            13: { latOffset: 0.015, lngOffset: 0.002 },       // NE again
            14: { latOffset: 0.012, lngOffset: 0.008 },       // E direction
            15: { latOffset: 0.008, lngOffset: 0.013 },       // SE direction
            16: { latOffset: 0.003, lngOffset: 0.010 },       // S direction
            17: { latOffset: -0.001, lngOffset: 0.005 },      // SW toward home
            18: { latOffset: -0.002, lngOffset: 0.001 }       // Finish at clubhouse
          };
          
          const pattern = routingPatterns[holeNum as keyof typeof routingPatterns];
          return {
            lat: baseLat + pattern.latOffset,
            lng: baseLng + pattern.lngOffset
          };
        };
        
        const holeCenter = getHoleCoordinates(holeNumber, course.location.lat, course.location.lng);
        
        // Generate realistic hole statistics like professional golf databases
        const getHolePar = (hole: number) => {
          // Typical 18-hole course: 4 par-3s, 10 par-4s, 4 par-5s
          const par3Holes = [3, 8, 12, 16];
          const par5Holes = [2, 5, 11, 15];
          return par3Holes.includes(hole) ? 3 : par5Holes.includes(hole) ? 5 : 4;
        };
        
        const par = getHolePar(holeNumber);
        const baseYardage = par === 3 ? 150 + Math.floor(Math.random() * 70) : 
                           par === 5 ? 480 + Math.floor(Math.random() * 80) : 
                           320 + Math.floor(Math.random() * 100);
        
        return {
          number: holeNumber,
          par,
          handicap: ((holeNumber - 1) % 18) + 1,
          coordinates: {
            teeBox: {
              championship: { lat: holeCenter.lat + 0.0008, lng: holeCenter.lng - 0.0003 },
              back: { lat: holeCenter.lat + 0.0006, lng: holeCenter.lng - 0.0002 },
              regular: { lat: holeCenter.lat + 0.0004, lng: holeCenter.lng - 0.0001 },
              senior: { lat: holeCenter.lat + 0.0002, lng: holeCenter.lng },
              ladies: { lat: holeCenter.lat, lng: holeCenter.lng + 0.0001 }
            },
            green: {
              center: { lat: holeCenter.lat - 0.0008, lng: holeCenter.lng + 0.0005 },
              front: { lat: holeCenter.lat - 0.0006, lng: holeCenter.lng + 0.0004 },
              back: { lat: holeCenter.lat - 0.0010, lng: holeCenter.lng + 0.0006 }
            },
            fairway: {
              center: { lat: holeCenter.lat - 0.0002, lng: holeCenter.lng + 0.0002 }
            }
          },
          yardages: {
            championship: baseYardage + 30,
            back: baseYardage,
            regular: Math.round(baseYardage * 0.92),
            senior: Math.round(baseYardage * 0.85),
            ladies: Math.round(baseYardage * 0.78)
          }
        };
      });
      
      res.json({
        courseId,
        courseName: course.name,
        holes
      });
      
    } catch (error) {
      console.error('Error fetching course hole data:', error);
      res.status(500).json({ error: 'Failed to fetch course hole data' });
    }
  });

  // Get detailed course information including holes
  app.get('/api/courses/:courseId', async (req, res) => {
    try {
      const { courseId } = req.params;
      const googlePlacesService = new GooglePlacesService();
      
      // Get course details from Google Places
      const courseDetails = await googlePlacesService.getCourseDetails(courseId);
      
      if (!courseDetails) {
        return res.status(404).json({ message: "Course not found" });
      }
      
      // Generate hole information (in a real app, this would come from course databases)
      const holes = Array.from({ length: 18 }, (_, i) => {
        const holeNum = i + 1;
        const par = holeNum % 3 === 0 ? 5 : holeNum % 4 === 0 ? 3 : 4;
        const baseYardage = par === 3 ? 150 : par === 4 ? 350 : 500;
        const variation = Math.floor(Math.random() * 100) - 50;
        
        return {
          number: holeNum,
          par: par,
          yardage: baseYardage + variation,
          handicap: holeNum,
          teeLocation: {
            lat: courseDetails.location.lat + (Math.random() - 0.5) * 0.01,
            lng: courseDetails.location.lng + (Math.random() - 0.5) * 0.01
          },
          pinLocation: {
            lat: courseDetails.location.lat + (Math.random() - 0.5) * 0.01,
            lng: courseDetails.location.lng + (Math.random() - 0.5) * 0.01
          },
          hazards: []
        };
      });
      
      res.json({
        ...courseDetails,
        holes
      });
    } catch (error) {
      console.error("Error fetching course details:", error);
      res.status(500).json({ message: "Failed to fetch course details" });
    }
  });

  // Search courses across entire United States
  app.get('/api/courses/search/nationwide', async (req, res) => {
    try {
      const { query } = req.query;
      const googlePlacesService = new GooglePlacesService();
      
      if (!query) {
        return res.status(400).json({ message: "Search query required" });
      }
      
      const searchQuery = `${query} golf course United States`;
      console.log(`Nationwide course search: ${searchQuery}`);
      
      const courses = await googlePlacesService.searchGolfCoursesByText(searchQuery);
      
      res.json(courses);
    } catch (error) {
      console.error("Error in nationwide course search:", error);
      res.status(500).json({ message: "Failed to search courses nationwide" });
    }
  });

  // Tee time bookings routes
  app.get('/api/bookings', isAuthenticated, async (req: any, res) => {
    try {
      const bookings = await storage.getTeeTimeBookings(req.user.claims.sub);
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  app.post('/api/bookings', isAuthenticated, async (req: any, res) => {
    try {
      const bookingData = insertTeeTimeBookingSchema.parse({
        ...req.body,
        userId: req.user.claims.sub,
        bookingDate: new Date(req.body.bookingDate),
      });
      
      // Check for conflicts (same course, date, and time)
      const existingBookings = await storage.getTeeTimeBookings(req.user.claims.sub);
      const conflictingBooking = existingBookings.find(booking => 
        booking.courseId === bookingData.courseId &&
        booking.bookingDate?.toDateString() === bookingData.bookingDate?.toDateString() &&
        booking.timeSlot === bookingData.timeSlot
      );
      
      if (conflictingBooking) {
        return res.status(409).json({ 
          message: "This tee time is already booked. Please select a different time." 
        });
      }
      
      const booking = await storage.createTeeTimeBooking(bookingData);
      
      // Return booking with course information for calendar integration
      const bookingWithCourse = await storage.getTeeTimeBookingById(booking.id);
      res.json(bookingWithCourse);
    } catch (error) {
      console.error("Error creating booking:", error);
      res.status(400).json({ message: "Failed to create booking" });
    }
  });

  // Cancel booking
  app.delete('/api/bookings/:id', isAuthenticated, async (req: any, res) => {
    try {
      const booking = await storage.getTeeTimeBookingById(req.params.id);
      if (!booking || booking.userId !== req.user.claims.sub) {
        return res.status(404).json({ message: "Booking not found" });
      }
      
      // Check if booking can be cancelled (24 hours in advance)
      const bookingDate = new Date(booking.bookingDate!);
      const now = new Date();
      const hoursUntilBooking = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60);
      
      if (hoursUntilBooking < 24) {
        return res.status(400).json({ 
          message: "Bookings can only be cancelled 24 hours in advance" 
        });
      }
      
      await storage.cancelTeeTimeBooking(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error cancelling booking:", error);
      res.status(400).json({ message: "Failed to cancel booking" });
    }
  });

  // Enhanced Caddy Marketplace Routes
  app.get('/api/caddies', async (req: any, res) => {
    try {
      const { latitude, longitude, radius = 25 } = req.query;
      const caddies = await storage.getCaddies({ latitude, longitude, radius });
      res.json(caddies);
    } catch (error) {
      console.error("Error fetching caddies:", error);
      res.status(500).json({ message: "Failed to fetch caddies" });
    }
  });

  app.post('/api/caddies/book', isAuthenticated, async (req: any, res) => {
    try {
      const bookingData = {
        ...req.body,
        userId: req.user.claims.sub,
      };
      
      const booking = await storage.createCaddyBooking(bookingData);
      res.json(booking);
    } catch (error) {
      console.error("Error creating caddy booking:", error);
      res.status(400).json({ message: "Failed to create booking" });
    }
  });

  app.get('/api/caddies/:id/reviews', async (req: any, res) => {
    try {
      const reviews = await storage.getCaddyReviews(req.params.id);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.post('/api/caddies/reviews', isAuthenticated, async (req: any, res) => {
    try {
      const reviewData = {
        ...req.body,
        userId: req.user.claims.sub,
      };
      
      const review = await storage.createCaddyReview(reviewData);
      res.json(review);
    } catch (error) {
      console.error("Error creating review:", error);
      res.status(400).json({ message: "Failed to create review" });
    }
  });

  // Enhanced Social Features Routes
  app.post('/api/posts/:id/like', isAuthenticated, async (req: any, res) => {
    try {
      const like = await storage.togglePostLike(req.params.id, req.user.claims.sub);
      res.json(like);
    } catch (error) {
      console.error("Error toggling like:", error);
      res.status(400).json({ message: "Failed to toggle like" });
    }
  });

  app.post('/api/posts/:id/comments', isAuthenticated, async (req: any, res) => {
    try {
      const commentData = {
        ...req.body,
        postId: req.params.id,
        userId: req.user.claims.sub,
      };
      
      const comment = await storage.createPostComment(commentData);
      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(400).json({ message: "Failed to create comment" });
    }
  });

  app.get('/api/posts/:id/comments', async (req: any, res) => {
    try {
      const comments = await storage.getPostComments(req.params.id);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post('/api/users/:id/follow', isAuthenticated, async (req: any, res) => {
    try {
      const follow = await storage.toggleUserFollow(req.params.id, req.user.claims.sub);
      res.json(follow);
    } catch (error) {
      console.error("Error toggling follow:", error);
      res.status(400).json({ message: "Failed to toggle follow" });
    }
  });

  // YouTube Music API Routes
  app.get('/api/music/search', async (req, res) => {
    try {
      const { q, limit = 10 } = req.query;
      const youtubeService = new YouTubeMusicService();
      
      const songs = await youtubeService.searchMusic(q as string, parseInt(limit as string));
      res.json(songs);
    } catch (error) {
      console.error("Error searching music:", error);
      res.status(500).json({ message: "Failed to search music" });
    }
  });

  app.get('/api/music/playlists', async (req, res) => {
    try {
      const youtubeService = new YouTubeMusicService();
      const playlists = await youtubeService.getGolfPlaylists();
      res.json(playlists);
    } catch (error) {
      console.error("Error fetching playlists:", error);
      res.status(500).json({ message: "Failed to fetch playlists" });
    }
  });

  app.get('/api/music/current', async (req, res) => {
    try {
      const youtubeService = new YouTubeMusicService();
      const currentSong = await youtubeService.getCurrentlyPlaying();
      res.json(currentSong);
    } catch (error) {
      console.error("Error fetching current song:", error);
      res.status(500).json({ message: "Failed to fetch current song" });
    }
  });

  // ElevenLabs Voice Commentary Routes
  app.get('/api/voices/commentators', async (req, res) => {
    try {
      const elevenLabsService = new ElevenLabsService();
      const voices = elevenLabsService.getAvailableVoices();
      res.json(voices);
    } catch (error) {
      console.error("Error fetching commentator voices:", error);
      res.status(500).json({ message: "Failed to fetch voices" });
    }
  });

  app.post('/api/voices/commentary', async (req, res) => {
    try {
      const { text, voiceId, situation } = req.body;
      
      if (!text || !voiceId) {
        return res.status(400).json({ message: "Text and voice ID are required" });
      }

      const elevenLabsService = new ElevenLabsService();
      
      try {
        // Generate actual audio using ElevenLabs API
        const voices = elevenLabsService.getAvailableVoices();
        const selectedVoice = voices.find(v => v.id === voiceId);
        const voiceName = selectedVoice?.name || 'Unknown Voice';
        
        // Use the actual ElevenLabs voice ID (voiceId is already the correct voice_id)
        const audioBuffer = await elevenLabsService.generateSpeech(text, voiceId, voiceName);
        
        // Convert buffer to base64 for client playback
        const audioBase64 = audioBuffer.toString('base64');
        
        res.json({
          text: text,
          voiceId: voiceId,
          voiceUsed: voiceName,
          situation: situation || 'general',
          audioData: `data:audio/mpeg;base64,${audioBase64}`,
          duration: Math.ceil(text.length * 50) // Estimate duration based on text length
        });
      } catch (apiError) {
        console.warn("ElevenLabs API error, falling back to text response:", apiError);
        // Fallback to text-only response if ElevenLabs API fails
        const voices = elevenLabsService.getAvailableVoices();
        const selectedVoice = voices.find(v => v.id === voiceId);
        
        res.json({
          text: text,
          voiceId: voiceId,
          voiceUsed: selectedVoice?.name || 'Unknown Voice',
          situation: situation || 'general',
          audioData: null, // No audio data available
          duration: 3000
        });
      }
    } catch (error) {
      console.error("Error generating commentary:", error);
      res.status(500).json({ message: "Failed to generate commentary" });
    }
  });

  // Caddy marketplace routes
  app.get('/api/caddies/marketplace', async (req, res) => {
    try {
      const { latitude, longitude, radius = 25 } = req.query;
      
      if (!latitude || !longitude) {
        return res.status(400).json({ message: "Location required for caddy search" });
      }
      
      const caddies = await storage.getAvailableCaddies({
        latitude: parseFloat(latitude as string),
        longitude: parseFloat(longitude as string),
        radius: parseInt(radius as string)
      });
      
      res.json(caddies);
    } catch (error) {
      console.error("Error fetching marketplace caddies:", error);
      res.status(500).json({ message: "Failed to fetch caddies" });
    }
  });

  app.post('/api/caddies/profile', isAuthenticated, async (req: any, res) => {
    try {
      const profileData = {
        ...req.body,
        userId: req.user.claims.sub,
      };
      
      const profile = await storage.createOrUpdateCaddyProfile(profileData);
      res.json(profile);
    } catch (error) {
      console.error("Error creating caddy profile:", error);
      res.status(400).json({ message: "Failed to create caddy profile" });
    }
  });

  app.get('/api/caddies/profile/:userId', async (req, res) => {
    try {
      const profile = await storage.getCaddyProfile(req.params.userId);
      res.json(profile);
    } catch (error) {
      console.error("Error fetching caddy profile:", error);
      res.status(500).json({ message: "Failed to fetch caddy profile" });
    }
  });

  // Stripe subscription routes
  app.post('/api/create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userEmail = req.user.claims.email;
      
      // Get or create user in database
      let user = await storage.getUser(userId);
      if (!user) {
        user = await storage.upsertUser({
          id: userId,
          email: userEmail,
          firstName: req.user.claims.first_name,
          lastName: req.user.claims.last_name,
          profileImageUrl: req.user.claims.profile_image_url,
        });
      }

      // Create or get Stripe customer
      let stripeCustomerId = user.stripeCustomerId;
      if (!stripeCustomerId) {
        const customer = await stripeService.createCustomer(userEmail, userId);
        stripeCustomerId = customer.id;
        
        // Update user with Stripe customer ID
        await storage.upsertUser({
          id: userId,
          email: userEmail,
          stripeCustomerId: stripeCustomerId,
        });
      }

      // Create checkout session
      const session = await stripeService.createSubscriptionCheckoutSession(
        stripeCustomerId,
        `${req.protocol}://${req.get('host')}/subscription-success`,
        `${req.protocol}://${req.get('host')}/subscription-cancelled`
      );

      res.json({ checkoutUrl: session.url });
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ message: "Failed to create subscription" });
    }
  });

  app.get('/api/subscription-status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.stripeCustomerId) {
        return res.json({ isActive: false });
      }

      const status = await stripeService.getSubscriptionStatus(user.stripeCustomerId);
      res.json(status);
    } catch (error) {
      console.error("Error checking subscription status:", error);
      res.status(500).json({ message: "Failed to check subscription status" });
    }
  });

  app.post('/api/cancel-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.stripeCustomerId) {
        return res.status(400).json({ message: "No subscription found" });
      }

      const status = await stripeService.getSubscriptionStatus(user.stripeCustomerId);
      if (!status.isActive || !status.subscriptionId) {
        return res.status(400).json({ message: "No active subscription found" });
      }

      await stripeService.cancelSubscription(status.subscriptionId);
      res.json({ message: "Subscription cancelled successfully" });
    } catch (error) {
      console.error("Error cancelling subscription:", error);
      res.status(500).json({ message: "Failed to cancel subscription" });
    }
  });

  // Pro shop payment intent
  app.post('/api/create-payment-intent', isAuthenticated, async (req: any, res) => {
    try {
      const { amount } = req.body;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);

      const paymentIntent = await stripeService.createPaymentIntent(
        Math.round(amount * 100), // Convert to cents
        'usd',
        user?.stripeCustomerId || undefined
      );

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Failed to create payment intent" });
    }
  });

  // ==========================================
  // ENTERPRISE SYSTEM - Golf Course Marketplace
  // ==========================================

  // Golf Course Product Management
  app.get('/api/course/:courseId/products', async (req, res) => {
    try {
      const { category } = req.query;
      const products = await storage.getCourseProducts(req.params.courseId, category as string);
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/course/:courseId/products', async (req, res) => {
    try {
      const productData = insertCourseProductSchema.parse({
        ...req.body,
        courseId: req.params.courseId
      });
      const product = await storage.createCourseProduct(productData);
      res.status(201).json(product);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // On-Course Ordering System
  app.post('/api/orders', isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      const { items, ...orderData } = req.body;
      
      // Create order
      const order = await storage.createOrder({
        ...insertOrderSchema.parse({ ...orderData, userId }),
      });

      // Create order items
      const orderItems = await storage.createOrderItems(
        items.map((item: any) => ({
          ...insertOrderItemSchema.parse(item),
          orderId: order.id
        }))
      );

      res.status(201).json({ order, items: orderItems });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get('/api/user/orders', isAuthenticated, async (req, res) => {
    try {
      const userId = (req as any).user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
      }
      
      const orders = await storage.getOrdersForUser(userId);
      res.json(orders);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/course/:courseId/orders', async (req, res) => {
    try {
      const { status } = req.query;
      const orders = await storage.getOrdersForCourse(req.params.courseId, status as string);
      res.json(orders);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/orders/:orderId/status', async (req, res) => {
    try {
      const { status } = req.body;
      await storage.updateOrderStatus(req.params.orderId, status);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Stripe Payment Processing for Orders
  app.post('/api/orders/:orderId/payment', isAuthenticated, async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const paymentIntent = await stripeService.createPaymentIntent(
        Math.round(parseFloat(order.totalAmount) * 100), // Convert to cents
        'usd'
      );

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // AI Coach Routes
  app.post('/api/ai-coach/realtime-advice', isAuthenticated, async (req: any, res) => {
    try {
      const recommendations = await aiCoachService.generateRealtimeAdvice(req.body);
      res.json(recommendations);
    } catch (error: any) {
      console.error("Error generating realtime advice:", error);
      res.status(500).json({ error: "Failed to generate coaching advice" });
    }
  });

  app.post('/api/ai-coach/session-analysis', isAuthenticated, async (req: any, res) => {
    try {
      const analysis = await aiCoachService.generateSessionAnalysis(req.body);
      res.json(analysis);
    } catch (error: any) {
      console.error("Error generating session analysis:", error);
      res.status(500).json({ error: "Failed to generate session analysis" });
    }
  });

  app.post('/api/ai-coach/practice-plan', isAuthenticated, async (req: any, res) => {
    try {
      const practicePlan = await aiCoachService.generatePracticePlan(
        req.body.playerProfile,
        req.body.recentPerformance
      );
      res.json(practicePlan);
    } catch (error: any) {
      console.error("Error generating practice plan:", error);
      res.status(500).json({ error: "Failed to generate practice plan" });
    }
  });

  // ADM Dashboard routes for monitoring
  admDashboardRoutes(app);
  
  // API Dashboard routes for product improvement monitoring
  apiDashboardRoutes(app);

  // ADM error middleware - add last to catch all errors
  app.use(admErrorMiddleware());

  const httpServer = createServer(app);
  return httpServer;
}
