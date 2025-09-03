import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table - mandatory for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Enhanced User storage table - mandatory for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  username: varchar("username").unique(),
  profileImageUrl: varchar("profile_image_url"),
  bio: text("bio"),
  handicap: decimal("handicap", { precision: 4, scale: 1 }),
  membershipTier: varchar("membership_tier").default("standard"),
  subscriptionStatus: varchar("subscription_status").default("inactive"), // active, inactive, cancelled
  stripeCustomerId: varchar("stripe_customer_id"),
  totalRoundsPlayed: integer("total_rounds_played").default(0),
  averageScore: decimal("average_score", { precision: 4, scale: 1 }),
  bestScore: integer("best_score"),
  followersCount: integer("followers_count").default(0),
  followingCount: integer("following_count").default(0),
  postsCount: integer("posts_count").default(0),
  achievements: text("achievements").array(),
  currentLatitude: decimal("current_latitude", { precision: 10, scale: 8 }),
  currentLongitude: decimal("current_longitude", { precision: 11, scale: 8 }),
  lastActiveAt: timestamp("last_active_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enhanced Caddies table with marketplace features
export const caddies = pgTable("caddies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id), // Link to user account
  name: varchar("name").notNull(),
  profileImageUrl: varchar("profile_image_url"),
  bio: text("bio"),
  experience: varchar("experience"),
  rating: decimal("rating", { precision: 3, scale: 1 }).default("0.0"),
  totalReviews: integer("total_reviews").default(0),
  hourlyRate: decimal("hourly_rate", { precision: 8, scale: 2 }),
  specialties: text("specialties").array(),
  availableCourses: text("available_courses").array(),
  currentLatitude: decimal("current_latitude", { precision: 10, scale: 8 }),
  currentLongitude: decimal("current_longitude", { precision: 11, scale: 8 }),
  serviceRadius: integer("service_radius").default(25), // km
  isAvailable: boolean("is_available").default(true),
  isOnline: boolean("is_online").default(false),
  totalEarnings: decimal("total_earnings", { precision: 10, scale: 2 }).default("0.00"),
  platformFeeRate: decimal("platform_fee_rate", { precision: 3, scale: 2 }).default("0.15"), // 15%
  verificationStatus: varchar("verification_status").default("pending"), // pending, verified, rejected
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Golf courses table
export const golfCourses = pgTable("golf_courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  location: varchar("location"), // Full address
  city: varchar("city"),
  state: varchar("state"),
  zipCode: varchar("zip_code"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  imageUrl: varchar("image_url"),
  rating: decimal("rating", { precision: 3, scale: 1 }),
  price: decimal("price", { precision: 8, scale: 2 }),
  holes: integer("holes").default(18),
  difficulty: varchar("difficulty"), // easy, medium, hard, championship
  phoneNumber: varchar("phone_number"),
  website: varchar("website"),
  amenities: text("amenities").array(), // pro_shop, restaurant, cart_rental, club_rental, practice_range
  courseType: varchar("course_type"), // public, private, semi_private
  driveTimeMinutes: integer("drive_time_minutes"), // calculated drive time
  isOpen: boolean("is_open").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enhanced Posts table for social networking
export const posts = pgTable("posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  content: text("content"),
  mediaUrls: text("media_urls").array(), // Support multiple photos/videos
  mediaTypes: text("media_types").array(), // image, video
  location: varchar("location"),
  courseId: varchar("course_id").references(() => golfCourses.id),
  golfScore: integer("golf_score"),
  achievements: text("achievements").array(), // birdie, eagle, hole_in_one, etc.
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  shares: integer("shares").default(0),
  isPublic: boolean("is_public").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Scorecards table
export const scorecards = pgTable("scorecards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").references(() => golfCourses.id),
  createdById: varchar("created_by_id").notNull().references(() => users.id),
  playerNames: text("player_names").array(),
  scores: jsonb("scores"), // Store hole-by-hole scores
  totalScores: integer("total_scores").array(),
  isCompleted: boolean("is_completed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Products table for pro shop
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 8, scale: 2 }),
  category: varchar("category"),
  imageUrl: varchar("image_url"),
  inStock: boolean("in_stock").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tee time bookings
export const teeTimeBookings = pgTable("tee_time_bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  courseId: varchar("course_id").references(() => golfCourses.id),
  bookingDate: timestamp("booking_date"),
  timeSlot: varchar("time_slot"),
  playerCount: integer("player_count"),
  totalPrice: decimal("total_price", { precision: 8, scale: 2 }),
  status: varchar("status").default("confirmed"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
  scorecards: many(scorecards),
  teeTimeBookings: many(teeTimeBookings),
}));

export const postsRelations = relations(posts, ({ one }) => ({
  user: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
}));

export const scorecardsRelations = relations(scorecards, ({ one }) => ({
  course: one(golfCourses, {
    fields: [scorecards.courseId],
    references: [golfCourses.id],
  }),
  createdBy: one(users, {
    fields: [scorecards.createdById],
    references: [users.id],
  }),
}));

export const teeTimeBookingsRelations = relations(teeTimeBookings, ({ one }) => ({
  user: one(users, {
    fields: [teeTimeBookings.userId],
    references: [users.id],
  }),
  course: one(golfCourses, {
    fields: [teeTimeBookings.courseId],
    references: [golfCourses.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCaddySchema = createInsertSchema(caddies).omit({
  id: true,
  createdAt: true,
});

export const insertPostSchema = createInsertSchema(posts).omit({
  id: true,
  createdAt: true,
  likes: true,
});

export const insertScorecardSchema = createInsertSchema(scorecards).omit({
  id: true,
  createdAt: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});


export const insertTeeTimeBookingSchema = createInsertSchema(teeTimeBookings).omit({
  id: true,
  createdAt: true,
});

// New tables for comprehensive golf platform features

// Caddy Reviews and Ratings
export const caddyReviews = pgTable("caddy_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caddyId: varchar("caddy_id").notNull().references(() => caddies.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  bookingId: varchar("booking_id").references(() => caddyBookings.id),
  rating: integer("rating").notNull(), // 1-5 stars
  review: text("review"),
  isPublic: boolean("is_public").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Caddy Bookings (Uber-like system)
export const caddyBookings = pgTable("caddy_bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  caddyId: varchar("caddy_id").notNull().references(() => caddies.id),
  courseId: varchar("course_id").references(() => golfCourses.id),
  bookingDate: timestamp("booking_date").notNull(),
  startTime: varchar("start_time").notNull(),
  duration: integer("duration").default(240), // minutes (4 hours default)
  hourlyRate: decimal("hourly_rate", { precision: 8, scale: 2 }),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }),
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }),
  caddyEarnings: decimal("caddy_earnings", { precision: 10, scale: 2 }),
  status: varchar("status").default("pending"), // pending, confirmed, in_progress, completed, cancelled
  paymentStatus: varchar("payment_status").default("pending"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Social Features - Likes System
export const postLikes = pgTable("post_likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id").notNull().references(() => posts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Social Features - Comments System
export const postComments = pgTable("post_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id").notNull().references(() => posts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  likes: integer("likes").default(0),
  parentCommentId: varchar("parent_comment_id").references(() => postComments.id), // For replies
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Social Features - Following System
export const userFollows = pgTable("user_follows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  followerId: varchar("follower_id").notNull().references(() => users.id),
  followingId: varchar("following_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Golf Achievements System
export const achievements = pgTable("achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  iconUrl: varchar("icon_url"),
  category: varchar("category"), // scoring, social, consistency, improvement
  rarity: varchar("rarity").default("common"), // common, rare, epic, legendary
  points: integer("points").default(10),
  createdAt: timestamp("created_at").defaultNow(),
});

// User Achievements
export const userAchievements = pgTable("user_achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  achievementId: varchar("achievement_id").notNull().references(() => achievements.id),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
  progress: integer("progress").default(0),
  isCompleted: boolean("is_completed").default(false),
});

// Advanced Golf Features - Shot Tracking
export const golfShots = pgTable("golf_shots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roundId: varchar("round_id").notNull().references(() => golfRounds.id),
  holeNumber: integer("hole_number").notNull(),
  shotNumber: integer("shot_number").notNull(),
  clubUsed: varchar("club_used"),
  shotType: varchar("shot_type"), // tee, approach, chip, putt, sand, penalty
  distance: decimal("distance", { precision: 6, scale: 2 }), // yards
  startLatitude: decimal("start_latitude", { precision: 10, scale: 8 }),
  startLongitude: decimal("start_longitude", { precision: 11, scale: 8 }),
  endLatitude: decimal("end_latitude", { precision: 10, scale: 8 }),
  endLongitude: decimal("end_longitude", { precision: 11, scale: 8 }),
  accuracy: varchar("accuracy"), // fairway, rough, sand, water, out_of_bounds
  notes: text("notes"),
  autoDetected: boolean("auto_detected").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enhanced Scorecards with GPS and Analytics
export const enhancedScorecards = pgTable("enhanced_scorecards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").references(() => golfCourses.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  roundId: varchar("round_id").references(() => golfRounds.id),
  holeNumber: integer("hole_number").notNull(),
  par: integer("par").notNull(),
  score: integer("score"),
  putts: integer("putts"),
  fairwayHit: boolean("fairway_hit"),
  greenInRegulation: boolean("green_in_regulation"),
  distanceToPin: decimal("distance_to_pin", { precision: 6, scale: 2 }),
  totalShots: integer("total_shots"),
  penalties: integer("penalties").default(0),
  notes: text("notes"),
  weather: jsonb("weather"), // Weather conditions during play
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tournament System
export const tournaments = pgTable("tournaments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  courseId: varchar("course_id").references(() => golfCourses.id),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  entryFee: decimal("entry_fee", { precision: 8, scale: 2 }),
  maxParticipants: integer("max_participants"),
  currentParticipants: integer("current_participants").default(0),
  format: varchar("format").default("stroke_play"), // stroke_play, match_play, scramble
  status: varchar("status").default("upcoming"), // upcoming, active, completed, cancelled
  prizePool: decimal("prize_pool", { precision: 10, scale: 2 }),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tournament Participants
export const tournamentParticipants = pgTable("tournament_participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tournamentId: varchar("tournament_id").notNull().references(() => tournaments.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  totalScore: integer("total_score"),
  position: integer("position"),
  payout: decimal("payout", { precision: 8, scale: 2 }),
  registeredAt: timestamp("registered_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// User Statistics for Analytics
export const userStatistics = pgTable("user_statistics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  period: varchar("period").notNull(), // daily, weekly, monthly, yearly, all_time
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  roundsPlayed: integer("rounds_played").default(0),
  averageScore: decimal("average_score", { precision: 4, scale: 1 }),
  bestScore: integer("best_score"),
  worstScore: integer("worst_score"),
  birdies: integer("birdies").default(0),
  eagles: integer("eagles").default(0),
  holesInOne: integer("holes_in_one").default(0),
  fairwaysHit: decimal("fairways_hit", { precision: 3, scale: 1 }), // percentage
  greensInRegulation: decimal("greens_in_regulation", { precision: 3, scale: 1 }),
  averagePutts: decimal("average_putts", { precision: 3, scale: 1 }),
  totalDistance: decimal("total_distance", { precision: 10, scale: 2 }),
  improvementRate: decimal("improvement_rate", { precision: 5, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Course Hole Details for GPS and Flyovers
export const courseHoles = pgTable("course_holes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").notNull().references(() => golfCourses.id),
  holeNumber: integer("hole_number").notNull(),
  par: integer("par").notNull(),
  distance: integer("distance"), // yards
  handicap: integer("handicap"),
  teeBoxLatitude: decimal("tee_box_latitude", { precision: 10, scale: 8 }),
  teeBoxLongitude: decimal("tee_box_longitude", { precision: 11, scale: 8 }),
  pinLatitude: decimal("pin_latitude", { precision: 10, scale: 8 }),
  pinLongitude: decimal("pin_longitude", { precision: 11, scale: 8 }),
  flyoverImageUrl: varchar("flyover_image_url"),
  hazards: jsonb("hazards"), // Water, sand, OB coordinates
  layout: jsonb("layout"), // Course layout data
  tips: text("tips"), // Pro tips for the hole
  createdAt: timestamp("created_at").defaultNow(),
});

// Enhanced Database Relations
export const usersRelationsEnhanced = relations(users, ({ many }) => ({
  posts: many(posts),
  caddyBookings: many(caddyBookings),
  caddyReviews: many(caddyReviews),
  postLikes: many(postLikes),
  postComments: many(postComments),
  followers: many(userFollows, { relationName: "followers" }),
  following: many(userFollows, { relationName: "following" }),
  achievements: many(userAchievements),
  golfRounds: many(golfRounds),
  statistics: many(userStatistics),
  scorecards: many(enhancedScorecards),
}));

export const caddiesRelations = relations(caddies, ({ many, one }) => ({
  user: one(users, { fields: [caddies.userId], references: [users.id] }),
  bookings: many(caddyBookings),
  reviews: many(caddyReviews),
}));

export const postsRelationsEnhanced = relations(posts, ({ one, many }) => ({
  user: one(users, { fields: [posts.userId], references: [users.id] }),
  course: one(golfCourses, { fields: [posts.courseId], references: [golfCourses.id] }),
  likes: many(postLikes),
  comments: many(postComments),
}));

export const golfCoursesRelations = relations(golfCourses, ({ many }) => ({
  posts: many(posts),
  caddyBookings: many(caddyBookings),
  holes: many(courseHoles),
  tournaments: many(tournaments),
  golfRounds: many(golfRounds),
}));

export const caddyBookingsRelations = relations(caddyBookings, ({ one, many }) => ({
  user: one(users, { fields: [caddyBookings.userId], references: [users.id] }),
  caddy: one(caddies, { fields: [caddyBookings.caddyId], references: [caddies.id] }),
  course: one(golfCourses, { fields: [caddyBookings.courseId], references: [golfCourses.id] }),
  review: many(caddyReviews),
}));

export const postLikesRelations = relations(postLikes, ({ one }) => ({
  post: one(posts, { fields: [postLikes.postId], references: [posts.id] }),
  user: one(users, { fields: [postLikes.userId], references: [users.id] }),
}));

export const postCommentsRelations = relations(postComments, ({ one, many }) => ({
  post: one(posts, { fields: [postComments.postId], references: [posts.id] }),
  user: one(users, { fields: [postComments.userId], references: [users.id] }),
  parentComment: one(postComments, { fields: [postComments.parentCommentId], references: [postComments.id] }),
  replies: many(postComments),
}));

export const golfRoundsRelations = relations(golfRounds, ({ one, many }) => ({
  user: one(users, { fields: [golfRounds.userId], references: [users.id] }),
  course: one(golfCourses, { fields: [golfRounds.courseId], references: [golfCourses.id] }),
  shots: many(golfShots),
  scorecards: many(enhancedScorecards),
}));

export const golfShotsRelations = relations(golfShots, ({ one }) => ({
  round: one(golfRounds, { fields: [golfShots.roundId], references: [golfRounds.id] }),
}));

export const tournamentsRelations = relations(tournaments, ({ one, many }) => ({
  course: one(golfCourses, { fields: [tournaments.courseId], references: [golfCourses.id] }),
  creator: one(users, { fields: [tournaments.createdBy], references: [users.id] }),
  participants: many(tournamentParticipants),
}));

// Types
// User preferences and learning data
export const userPreferences = pgTable("user_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  
  // Golf preferences
  preferredPlayTimes: text("preferred_play_times").array(), // e.g., ["morning", "afternoon", "evening"]
  preferredWeatherConditions: text("preferred_weather_conditions").array(), // e.g., ["sunny", "overcast", "cool"]
  skillLevel: varchar("skill_level"), // beginner, intermediate, advanced, pro
  preferredCourseTypes: text("preferred_course_types").array(), // e.g., ["links", "parkland", "desert"]
  
  // Weather tolerance
  minTemperature: integer("min_temperature").default(40),
  maxTemperature: integer("max_temperature").default(95),
  maxWindSpeed: integer("max_wind_speed").default(20),
  maxPrecipitationChance: integer("max_precipitation_chance").default(30),
  
  // Learning data
  totalRounds: integer("total_rounds").default(0),
  averageScore: integer("average_score"),
  lastUpdated: timestamp("last_updated").defaultNow(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Golf round data for AI learning
export const golfRounds = pgTable("golf_rounds", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  courseId: varchar("course_id").notNull(),
  courseName: varchar("course_name").notNull(),
  
  // Round details
  playDate: timestamp("play_date").notNull(),
  score: integer("score"),
  holes: integer("holes").default(18),
  
  // Weather conditions during play
  temperature: integer("temperature"),
  windSpeed: integer("wind_speed"),
  weatherCondition: varchar("weather_condition"),
  precipitationChance: integer("precipitation_chance"),
  
  // Performance metrics
  fairwaysHit: integer("fairways_hit"),
  greensInRegulation: integer("greens_in_regulation"),
  putts: integer("putts"),
  
  // User satisfaction
  enjoymentRating: integer("enjoyment_rating"), // 1-5 stars
  courseRating: integer("course_rating"), // 1-5 stars
  wouldPlayAgain: boolean("would_play_again"),
  
  // Notes and feedback
  notes: text("notes"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Course weather recommendations
export const courseRecommendations = pgTable("course_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  courseId: varchar("course_id").notNull(),
  
  // Recommendation details
  recommendationDate: timestamp("recommendation_date").notNull(),
  weatherScore: integer("weather_score"), // 0-100
  playabilityRating: varchar("playability_rating"), // excellent, good, fair, poor, unplayable
  
  // Weather data at time of recommendation
  temperature: integer("temperature"),
  feelsLike: integer("feels_like"),
  windSpeed: integer("wind_speed"),
  precipitationChance: integer("precipitation_chance"),
  weatherDescription: varchar("weather_description"),
  
  // AI reasoning
  recommendationFactors: text("recommendation_factors").array(),
  aiRecommendation: text("ai_recommendation"),
  confidenceScore: integer("confidence_score"), // 0-100
  
  // User feedback
  userAccepted: boolean("user_accepted"),
  userRating: integer("user_rating"), // 1-5 stars if they played
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for new tables
export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGolfRoundSchema = createInsertSchema(golfRounds).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCourseRecommendationSchema = createInsertSchema(courseRecommendations).omit({
  id: true,
  createdAt: true,
});

export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertCaddy = z.infer<typeof insertCaddySchema>;
export type Caddy = typeof caddies.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type Post = typeof posts.$inferSelect;
export type InsertScorecard = z.infer<typeof insertScorecardSchema>;
export type Scorecard = typeof scorecards.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;
export type GolfCourse = typeof golfCourses.$inferSelect;
export type InsertTeeTimeBooking = z.infer<typeof insertTeeTimeBookingSchema>;
export type TeeTimeBooking = typeof teeTimeBookings.$inferSelect;
export type UserPreferences = typeof userPreferences.$inferSelect;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;
export type GolfRound = typeof golfRounds.$inferSelect;
export type InsertGolfRound = z.infer<typeof insertGolfRoundSchema>;
export type CourseRecommendation = typeof courseRecommendations.$inferSelect;
export type InsertCourseRecommendation = z.infer<typeof insertCourseRecommendationSchema>;

// Insert schemas for all new comprehensive feature tables
export const insertCaddyReviewSchema = createInsertSchema(caddyReviews).omit({
  id: true,
  createdAt: true,
});

export const insertCaddyBookingSchema = createInsertSchema(caddyBookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPostLikeSchema = createInsertSchema(postLikes).omit({
  id: true,
  createdAt: true,
});

export const insertPostCommentSchema = createInsertSchema(postComments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserFollowSchema = createInsertSchema(userFollows).omit({
  id: true,
  createdAt: true,
});

export const insertGolfShotSchema = createInsertSchema(golfShots).omit({
  id: true,
  createdAt: true,
});

export const insertEnhancedScorecardSchema = createInsertSchema(enhancedScorecards).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTournamentSchema = createInsertSchema(tournaments).omit({
  id: true,
  createdAt: true,
});

export const insertTournamentParticipantSchema = createInsertSchema(tournamentParticipants).omit({
  id: true,
  registeredAt: true,
});

export const insertUserStatisticsSchema = createInsertSchema(userStatistics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCourseHoleSchema = createInsertSchema(courseHoles).omit({
  id: true,
  createdAt: true,
});

// Additional types for comprehensive features
export type CaddyReview = typeof caddyReviews.$inferSelect;
export type InsertCaddyReview = z.infer<typeof insertCaddyReviewSchema>;
export type CaddyBooking = typeof caddyBookings.$inferSelect;
export type InsertCaddyBooking = z.infer<typeof insertCaddyBookingSchema>;
export type PostLike = typeof postLikes.$inferSelect;
export type InsertPostLike = z.infer<typeof insertPostLikeSchema>;
export type PostComment = typeof postComments.$inferSelect;
export type InsertPostComment = z.infer<typeof insertPostCommentSchema>;
export type UserFollow = typeof userFollows.$inferSelect;
export type InsertUserFollow = z.infer<typeof insertUserFollowSchema>;
export type GolfShot = typeof golfShots.$inferSelect;
export type InsertGolfShot = z.infer<typeof insertGolfShotSchema>;
export type EnhancedScorecard = typeof enhancedScorecards.$inferSelect;
export type InsertEnhancedScorecard = z.infer<typeof insertEnhancedScorecardSchema>;
export type Tournament = typeof tournaments.$inferSelect;
export type InsertTournament = z.infer<typeof insertTournamentSchema>;
export type TournamentParticipant = typeof tournamentParticipants.$inferSelect;
export type InsertTournamentParticipant = z.infer<typeof insertTournamentParticipantSchema>;
export type UserStatistics = typeof userStatistics.$inferSelect;
export type InsertUserStatistics = z.infer<typeof insertUserStatisticsSchema>;
export type CourseHole = typeof courseHoles.$inferSelect;
export type InsertCourseHole = z.infer<typeof insertCourseHoleSchema>;
