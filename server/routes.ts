import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertPostSchema, insertScorecardSchema, insertTeeTimeBookingSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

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
        userId: req.user.claims.sub,
      });
      const post = await storage.createPost(postData);
      res.json(post);
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(400).json({ message: "Failed to create post" });
    }
  });

  app.post('/api/posts/:id/like', isAuthenticated, async (req, res) => {
    try {
      await storage.likePost(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error liking post:", error);
      res.status(400).json({ message: "Failed to like post" });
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

  // Golf courses routes
  app.get('/api/courses', async (req, res) => {
    try {
      const courses = await storage.getGolfCourses();
      res.json(courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ message: "Failed to fetch courses" });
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
      });
      const booking = await storage.createTeeTimeBooking(bookingData);
      res.json(booking);
    } catch (error) {
      console.error("Error creating booking:", error);
      res.status(400).json({ message: "Failed to create booking" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
