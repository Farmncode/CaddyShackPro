import {
  users,
  caddies,
  posts,
  scorecards,
  products,
  golfCourses,
  teeTimeBookings,
  type User,
  type UpsertUser,
  type Caddy,
  type InsertCaddy,
  type Post,
  type InsertPost,
  type Scorecard,
  type InsertScorecard,
  type Product,
  type GolfCourse,
  type TeeTimeBooking,
  type InsertTeeTimeBooking,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User operations - mandatory for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Caddy operations
  getCaddies(): Promise<Caddy[]>;
  getCaddy(id: string): Promise<Caddy | undefined>;
  createCaddy(caddy: InsertCaddy): Promise<Caddy>;

  // Posts operations
  getPosts(): Promise<(Post & { user: User })[]>;
  createPost(post: InsertPost): Promise<Post>;
  likePost(postId: string): Promise<void>;

  // Scorecard operations
  getScorecards(userId: string): Promise<(Scorecard & { course: GolfCourse | null })[]>;
  createScorecard(scorecard: InsertScorecard): Promise<Scorecard>;
  updateScorecard(id: string, scorecard: Partial<InsertScorecard>): Promise<Scorecard>;

  // Product operations
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;

  // Golf course operations
  getGolfCourses(): Promise<GolfCourse[]>;
  getGolfCourse(id: string): Promise<GolfCourse | undefined>;

  // Tee time operations
  getTeeTimeBookings(userId: string): Promise<(TeeTimeBooking & { course: GolfCourse | null })[]>;
  getTeeTimeBookingById(id: string): Promise<(TeeTimeBooking & { course: GolfCourse | null }) | undefined>;
  createTeeTimeBooking(booking: InsertTeeTimeBooking): Promise<TeeTimeBooking>;
  cancelTeeTimeBooking(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations - mandatory for Replit Auth
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser & { id?: string }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Caddy operations
  async getCaddies(): Promise<Caddy[]> {
    return await db.select().from(caddies).orderBy(desc(caddies.rating));
  }

  async getCaddy(id: string): Promise<Caddy | undefined> {
    const [caddy] = await db.select().from(caddies).where(eq(caddies.id, id));
    return caddy;
  }

  async createCaddy(caddy: InsertCaddy): Promise<Caddy> {
    const [newCaddy] = await db.insert(caddies).values(caddy).returning();
    return newCaddy;
  }

  // Posts operations
  async getPosts(): Promise<(Post & { user: User })[]> {
    return await db
      .select({
        id: posts.id,
        userId: posts.userId,
        content: posts.content,
        imageUrl: posts.imageUrl,
        location: posts.location,
        likes: posts.likes,
        createdAt: posts.createdAt,
        user: users,
      })
      .from(posts)
      .innerJoin(users, eq(posts.userId, users.id))
      .orderBy(desc(posts.createdAt));
  }

  async createPost(post: InsertPost): Promise<Post> {
    const [newPost] = await db.insert(posts).values(post).returning();
    return newPost;
  }

  async likePost(postId: string): Promise<void> {
    await db
      .update(posts)
      .set({
        likes: sql`${posts.likes} + 1`,
      })
      .where(eq(posts.id, postId));
  }

  // Scorecard operations
  async getScorecards(userId: string): Promise<(Scorecard & { course: GolfCourse | null })[]> {
    return await db
      .select({
        id: scorecards.id,
        courseId: scorecards.courseId,
        createdById: scorecards.createdById,
        playerNames: scorecards.playerNames,
        scores: scorecards.scores,
        totalScores: scorecards.totalScores,
        isCompleted: scorecards.isCompleted,
        createdAt: scorecards.createdAt,
        course: golfCourses,
      })
      .from(scorecards)
      .leftJoin(golfCourses, eq(scorecards.courseId, golfCourses.id))
      .where(eq(scorecards.createdById, userId))
      .orderBy(desc(scorecards.createdAt));
  }

  async createScorecard(scorecard: InsertScorecard): Promise<Scorecard> {
    const [newScorecard] = await db.insert(scorecards).values(scorecard).returning();
    return newScorecard;
  }

  async updateScorecard(id: string, scorecard: Partial<InsertScorecard>): Promise<Scorecard> {
    const [updatedScorecard] = await db
      .update(scorecards)
      .set(scorecard)
      .where(eq(scorecards.id, id))
      .returning();
    return updatedScorecard;
  }

  // Product operations
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.inStock, true));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  // Golf course operations
  async getGolfCourses(): Promise<GolfCourse[]> {
    return await db.select().from(golfCourses).orderBy(desc(golfCourses.rating));
  }

  async getGolfCourse(id: string): Promise<GolfCourse | undefined> {
    const [course] = await db.select().from(golfCourses).where(eq(golfCourses.id, id));
    return course;
  }

  // Tee time operations
  async getTeeTimeBookings(userId: string): Promise<(TeeTimeBooking & { course: GolfCourse | null })[]> {
    return await db
      .select({
        id: teeTimeBookings.id,
        userId: teeTimeBookings.userId,
        courseId: teeTimeBookings.courseId,
        bookingDate: teeTimeBookings.bookingDate,
        timeSlot: teeTimeBookings.timeSlot,
        playerCount: teeTimeBookings.playerCount,
        totalPrice: teeTimeBookings.totalPrice,
        status: teeTimeBookings.status,
        createdAt: teeTimeBookings.createdAt,
        course: golfCourses,
      })
      .from(teeTimeBookings)
      .leftJoin(golfCourses, eq(teeTimeBookings.courseId, golfCourses.id))
      .where(eq(teeTimeBookings.userId, userId))
      .orderBy(desc(teeTimeBookings.createdAt));
  }

  async getTeeTimeBookingById(id: string): Promise<(TeeTimeBooking & { course: GolfCourse | null }) | undefined> {
    const [booking] = await db
      .select({
        id: teeTimeBookings.id,
        userId: teeTimeBookings.userId,
        courseId: teeTimeBookings.courseId,
        bookingDate: teeTimeBookings.bookingDate,
        timeSlot: teeTimeBookings.timeSlot,
        playerCount: teeTimeBookings.playerCount,
        totalPrice: teeTimeBookings.totalPrice,
        status: teeTimeBookings.status,
        createdAt: teeTimeBookings.createdAt,
        course: golfCourses,
      })
      .from(teeTimeBookings)
      .leftJoin(golfCourses, eq(teeTimeBookings.courseId, golfCourses.id))
      .where(eq(teeTimeBookings.id, id));
    return booking as (TeeTimeBooking & { course: GolfCourse | null }) | undefined;
  }

  async createTeeTimeBooking(booking: InsertTeeTimeBooking): Promise<TeeTimeBooking> {
    const [newBooking] = await db.insert(teeTimeBookings).values(booking).returning();
    return newBooking;
  }

  async cancelTeeTimeBooking(id: string): Promise<void> {
    await db
      .update(teeTimeBookings)
      .set({ status: 'cancelled' })
      .where(eq(teeTimeBookings.id, id));
  }
}

export const storage = new DatabaseStorage();
