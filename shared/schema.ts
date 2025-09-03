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

// User storage table - mandatory for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  handicap: integer("handicap"),
  membershipTier: varchar("membership_tier").default("standard"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Caddies table
export const caddies = pgTable("caddies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  profileImageUrl: varchar("profile_image_url"),
  experience: varchar("experience"),
  rating: decimal("rating", { precision: 3, scale: 1 }),
  hourlyRate: decimal("hourly_rate", { precision: 8, scale: 2 }),
  specialties: text("specialties").array(),
  availableCourses: text("available_courses").array(),
  isAvailable: boolean("is_available").default(true),
  createdAt: timestamp("created_at").defaultNow(),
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

// Posts table for social feed
export const posts = pgTable("posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  content: text("content"),
  imageUrl: varchar("image_url"),
  location: varchar("location"),
  likes: integer("likes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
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
