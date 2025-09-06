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
  subscriptionStatus: varchar("subscription_status").default("inactive"),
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
  userId: varchar("user_id").notNull().references(() => users.id),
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
  serviceRadius: integer("service_radius").default(25),
  isAvailable: boolean("is_available").default(true),
  isOnline: boolean("is_online").default(false),
  totalEarnings: decimal("total_earnings", { precision: 10, scale: 2 }).default("0.00"),
  platformFeeRate: decimal("platform_fee_rate", { precision: 3, scale: 2 }).default("0.15"),
  verificationStatus: varchar("verification_status").default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Golf courses table
export const golfCourses = pgTable("golf_courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  location: varchar("location"),
  city: varchar("city"),
  state: varchar("state"),
  zipCode: varchar("zip_code"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  imageUrl: varchar("image_url"),
  rating: decimal("rating", { precision: 3, scale: 1 }),
  price: decimal("price", { precision: 8, scale: 2 }),
  holes: integer("holes").default(18),
  difficulty: varchar("difficulty"),
  phoneNumber: varchar("phone_number"),
  website: varchar("website"),
  amenities: text("amenities").array(),
  courseType: varchar("course_type"),
  driveTimeMinutes: integer("drive_time_minutes"),
  isOpen: boolean("is_open").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enhanced Posts table for social networking
export const posts = pgTable("posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  content: text("content"),
  mediaUrls: text("media_urls").array(),
  mediaTypes: text("media_types").array(),
  location: varchar("location"),
  courseId: varchar("course_id").references(() => golfCourses.id),
  golfScore: integer("golf_score"),
  achievements: text("achievements").array(),
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  shares: integer("shares").default(0),
  isPublic: boolean("is_public").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Caddy Reviews and Ratings
export const caddyReviews = pgTable("caddy_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caddyId: varchar("caddy_id").notNull().references(() => caddies.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  rating: integer("rating").notNull(),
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
  duration: integer("duration").default(240),
  hourlyRate: decimal("hourly_rate", { precision: 8, scale: 2 }),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }),
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }),
  caddyEarnings: decimal("caddy_earnings", { precision: 10, scale: 2 }),
  status: varchar("status").default("pending"),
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
  parentCommentId: varchar("parent_comment_id"),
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
  category: varchar("category"),
  rarity: varchar("rarity").default("common"),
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

// Existing tables (simplified)
export const teeTimeBookings = pgTable("tee_time_bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  courseId: varchar("course_id").notNull(),
  bookingDate: timestamp("booking_date"),
  timeSlot: varchar("time_slot"),
  playerCount: integer("player_count"),
  totalPrice: varchar("total_price"),
  status: varchar("status").default("confirmed"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const scorecards = pgTable("scorecards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").references(() => golfCourses.id),
  createdById: varchar("created_by_id").notNull().references(() => users.id),
  playerNames: text("player_names").array(),
  scores: jsonb("scores"),
  totalScores: integer("total_scores").array(),
  isCompleted: boolean("is_completed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enterprise Staff (Golf Course Employees)
export const enterpriseStaff = pgTable("enterprise_staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").notNull().references(() => golfCourses.id),
  email: varchar("email").notNull().unique(),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  role: varchar("role").default("staff"), // admin, manager, staff, delivery
  phoneNumber: varchar("phone_number"),
  isActive: boolean("is_active").default(true),
  permissions: text("permissions").array().default(["view_orders", "manage_delivery"]),
  currentLatitude: decimal("current_latitude", { precision: 10, scale: 8 }),
  currentLongitude: decimal("current_longitude", { precision: 11, scale: 8 }),
  isOnDuty: boolean("is_on_duty").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Golf Course Products (Enterprise Catalog)
export const courseProducts = pgTable("course_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").notNull().references(() => golfCourses.id),
  name: varchar("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 8, scale: 2 }).notNull(),
  category: varchar("category").notNull(), // food, beverage, golf_equipment, accessories
  subcategory: varchar("subcategory"), // alcoholic, non_alcoholic, snacks, balls, tees
  imageUrl: varchar("image_url"),
  isAvailable: boolean("is_available").default(true),
  inStock: boolean("in_stock").default(true),
  stockQuantity: integer("stock_quantity"),
  minOrderQuantity: integer("min_order_quantity").default(1),
  maxOrderQuantity: integer("max_order_quantity"),
  preparationTime: integer("preparation_time").default(10), // minutes
  tags: text("tags").array(), // hot, cold, popular, alcoholic, etc
  isAlcoholic: boolean("is_alcoholic").default(false),
  calories: integer("calories"),
  allergens: text("allergens").array(),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Order System
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  courseId: varchar("course_id").notNull().references(() => golfCourses.id),
  orderNumber: varchar("order_number").notNull().unique(),
  status: varchar("status").default("pending"), // pending, confirmed, preparing, out_for_delivery, delivered, cancelled
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0.00"),
  tip: decimal("tip", { precision: 10, scale: 2 }).default("0.00"),
  deliveryFee: decimal("delivery_fee", { precision: 10, scale: 2 }).default("0.00"),
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }).default("0.00"),
  paymentStatus: varchar("payment_status").default("pending"), // pending, paid, refunded
  paymentIntentId: varchar("payment_intent_id"),
  deliveryInstructions: text("delivery_instructions"),
  assignedStaffId: varchar("assigned_staff_id").references(() => enterpriseStaff.id),
  // Customer GPS location at time of order
  deliveryLatitude: decimal("delivery_latitude", { precision: 10, scale: 8 }).notNull(),
  deliveryLongitude: decimal("delivery_longitude", { precision: 11, scale: 8 }).notNull(),
  deliveryLocationName: varchar("delivery_location_name"), // "Hole 7 Tee Box", "Clubhouse Patio"
  estimatedDeliveryTime: timestamp("estimated_delivery_time"),
  actualDeliveryTime: timestamp("actual_delivery_time"),
  orderStartedAt: timestamp("order_started_at"),
  orderCompletedAt: timestamp("order_completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Order Items
export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  productId: varchar("product_id").notNull().references(() => courseProducts.id),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 8, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  specialInstructions: text("special_instructions"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Delivery Tracking
export const deliveryTracking = pgTable("delivery_tracking", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  staffId: varchar("staff_id").notNull().references(() => enterpriseStaff.id),
  status: varchar("status").notNull(), // assigned, picked_up, en_route, delivered
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  notes: text("notes"),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Direct Messages System
export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  participant1Id: varchar("participant1_id").notNull().references(() => users.id),
  participant2Id: varchar("participant2_id").notNull().references(() => users.id),
  lastMessageId: varchar("last_message_id"),
  lastMessageAt: timestamp("last_message_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const directMessages = pgTable("direct_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => conversations.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  messageType: varchar("message_type").default("text"), // text, image, location
  isRead: boolean("is_read").default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User Settings
export const userSettings = pgTable("user_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id).unique(),
  notifications: boolean("notifications").default(true),
  voiceCommentary: boolean("voice_commentary").default(true),
  ballTracking: boolean("ball_tracking").default(true),
  gpsLocation: boolean("gps_location").default(true),
  bluetoothConnection: boolean("bluetooth_connection").default(false),
  wifiConnection: boolean("wifi_connection").default(true),
  cameraAccess: boolean("camera_access").default(true),
  microphoneAccess: boolean("microphone_access").default(true),
  batteryOptimization: boolean("battery_optimization").default(true),
  autoBackup: boolean("auto_backup").default(true),
  darkMode: boolean("dark_mode").default(false),
  units: varchar("units").default("imperial"), // imperial, metric
  language: varchar("language").default("english"),
  commentaryStyle: varchar("commentary_style").default("professional"),
  voiceVolume: varchar("voice_volume").default("medium"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Shopping Cart
export const cartItems = pgTable("cart_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  productId: varchar("product_id").notNull().references(() => products.id),
  quantity: integer("quantity").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Legacy products table (keep for existing functionality)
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

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCaddySchema = createInsertSchema(caddies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPostSchema = createInsertSchema(posts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCaddyBookingSchema = createInsertSchema(caddyBookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCaddyReviewSchema = createInsertSchema(caddyReviews).omit({
  id: true,
  createdAt: true,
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

export const insertTeeTimeBookingSchema = createInsertSchema(teeTimeBookings).omit({
  id: true,
  createdAt: true,
});

export const insertScorecardSchema = createInsertSchema(scorecards).omit({
  id: true,
  createdAt: true,
});

export const insertEnterpriseStaffSchema = createInsertSchema(enterpriseStaff).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCourseProductSchema = createInsertSchema(courseProducts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  orderNumber: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
  createdAt: true,
});

export const insertDeliveryTrackingSchema = createInsertSchema(deliveryTracking).omit({
  id: true,
  timestamp: true,
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
});

export const insertDirectMessageSchema = createInsertSchema(directMessages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserSettingsSchema = createInsertSchema(userSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCartItemSchema = createInsertSchema(cartItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertCaddy = z.infer<typeof insertCaddySchema>;
export type Caddy = typeof caddies.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type Post = typeof posts.$inferSelect;
export type CaddyBooking = typeof caddyBookings.$inferSelect;
export type InsertCaddyBooking = z.infer<typeof insertCaddyBookingSchema>;
export type CaddyReview = typeof caddyReviews.$inferSelect;
export type InsertCaddyReview = z.infer<typeof insertCaddyReviewSchema>;
export type PostLike = typeof postLikes.$inferSelect;
export type PostComment = typeof postComments.$inferSelect;
export type UserFollow = typeof userFollows.$inferSelect;
export type GolfCourse = typeof golfCourses.$inferSelect;
export type TeeTimeBooking = typeof teeTimeBookings.$inferSelect;
export type InsertTeeTimeBooking = z.infer<typeof insertTeeTimeBookingSchema>;
export type Scorecard = typeof scorecards.$inferSelect;
export type InsertScorecard = z.infer<typeof insertScorecardSchema>;
export type Product = typeof products.$inferSelect;
export type InsertPostLike = z.infer<typeof insertPostLikeSchema>;
export type InsertPostComment = z.infer<typeof insertPostCommentSchema>;
export type InsertUserFollow = z.infer<typeof insertUserFollowSchema>;

// Enterprise Types
export type EnterpriseStaff = typeof enterpriseStaff.$inferSelect;
export type InsertEnterpriseStaff = z.infer<typeof insertEnterpriseStaffSchema>;
export type CourseProduct = typeof courseProducts.$inferSelect;
export type InsertCourseProduct = z.infer<typeof insertCourseProductSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type DeliveryTracking = typeof deliveryTracking.$inferSelect;
export type InsertDeliveryTracking = z.infer<typeof insertDeliveryTrackingSchema>;
export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type DirectMessage = typeof directMessages.$inferSelect;
export type InsertDirectMessage = z.infer<typeof insertDirectMessageSchema>;
export type UserSettings = typeof userSettings.$inferSelect;
export type InsertUserSettings = z.infer<typeof insertUserSettingsSchema>;
export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = z.infer<typeof insertCartItemSchema>;