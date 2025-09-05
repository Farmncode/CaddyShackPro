import {
  users,
  caddies,
  posts,
  scorecards,
  products,
  golfCourses,
  teeTimeBookings,
  caddyBookings,
  caddyReviews,
  postLikes,
  postComments,
  userFollows,
  type User,
  type UpsertUser,
  type Caddy,
  type InsertCaddy,
  type Post,
  type InsertPost,
  type Product,
  type GolfCourse,
  type TeeTimeBooking,
  type InsertTeeTimeBooking,
  type CaddyBooking,
  type InsertCaddyBooking,
  type CaddyReview,
  type InsertCaddyReview,
  type PostLike,
  type InsertPostLike,
  type PostComment,
  type InsertPostComment,
  type UserFollow,
  type InsertUserFollow,
  type Scorecard,
  type InsertScorecard,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, or } from "drizzle-orm";

export interface IStorage {
  // User operations - mandatory for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Enhanced Caddy operations
  getCaddies(filters?: { latitude?: number; longitude?: number; radius?: number }): Promise<Caddy[]>;
  getCaddy(id: string): Promise<Caddy | undefined>;
  createCaddy(caddy: InsertCaddy): Promise<Caddy>;
  
  // Caddy Booking operations
  createCaddyBooking(booking: InsertCaddyBooking): Promise<CaddyBooking>;
  getCaddyBookings(userId: string): Promise<CaddyBooking[]>;
  getCaddyBookingById(id: string): Promise<CaddyBooking | undefined>;
  
  // Caddy Review operations
  getCaddyReviews(caddyId: string): Promise<(CaddyReview & { user: Partial<User> })[]>;
  createCaddyReview(review: InsertCaddyReview): Promise<CaddyReview>;

  // Enhanced Post operations
  getPosts(): Promise<(Post & { user: User })[]>;
  createPost(post: InsertPost): Promise<Post>;
  
  // Social interaction operations
  togglePostLike(postId: string, userId: string): Promise<PostLike | null>;
  getPostLikes(postId: string): Promise<PostLike[]>;
  createPostComment(comment: InsertPostComment): Promise<PostComment>;
  getPostComments(postId: string): Promise<(PostComment & { user: Partial<User> })[]>;
  
  // User follow operations
  toggleUserFollow(followingId: string, followerId: string): Promise<UserFollow | null>;
  getUserFollowers(userId: string): Promise<UserFollow[]>;
  getUserFollowing(userId: string): Promise<UserFollow[]>;

  // Golf course operations
  getGolfCourses(): Promise<GolfCourse[]>;
  getGolfCourse(id: string): Promise<GolfCourse | undefined>;
  
  // Tee time booking operations
  getTeeTimeBookings(userId: string): Promise<(TeeTimeBooking & { course: GolfCourse | null })[]>;
  getTeeTimeBookingById(id: string): Promise<(TeeTimeBooking & { course: GolfCourse | null }) | undefined>;
  createTeeTimeBooking(booking: InsertTeeTimeBooking): Promise<TeeTimeBooking>;
  cancelTeeTimeBooking(id: string): Promise<void>;
  
  // Product operations
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  
  // Scorecard operations
  getScorecards(userId: string): Promise<Scorecard[]>;
  createScorecard(scorecard: InsertScorecard): Promise<Scorecard>;
  updateScorecard(id: string, scorecard: Partial<InsertScorecard>): Promise<Scorecard>;
  
  // Additional caddy operations
  getAvailableCaddies(filters?: { latitude?: number; longitude?: number; radius?: number }): Promise<Caddy[]>;
  createOrUpdateCaddyProfile(caddyData: InsertCaddy & { id?: string }): Promise<Caddy>;
  getCaddyProfile(userId: string): Promise<Caddy | undefined>;
  
  // Legacy post like method (alias for togglePostLike)
  likePost(postId: string, userId: string): Promise<PostLike | null>;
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

  // Enhanced Caddy operations
  async getCaddies(filters?: { latitude?: number; longitude?: number; radius?: number }): Promise<Caddy[]> {
    const caddiesList = await db.select().from(caddies).orderBy(desc(caddies.rating));
    
    if (filters?.latitude && filters?.longitude && filters?.radius) {
      // In a real app, you'd use PostGIS for proper geographic queries
      // For now, we'll return all caddies and let the client handle distance
      return caddiesList.filter(caddy => 
        caddy.currentLatitude && caddy.currentLongitude && 
        caddy.isAvailable && caddy.isOnline
      );
    }
    
    return caddiesList;
  }

  async getCaddy(id: string): Promise<Caddy | undefined> {
    const [caddy] = await db.select().from(caddies).where(eq(caddies.id, id));
    return caddy;
  }

  async createCaddy(caddyData: InsertCaddy): Promise<Caddy> {
    const [caddy] = await db.insert(caddies).values(caddyData).returning();
    return caddy;
  }

  // Caddy Booking operations
  async createCaddyBooking(bookingData: InsertCaddyBooking): Promise<CaddyBooking> {
    const [booking] = await db.insert(caddyBookings).values(bookingData).returning();
    return booking;
  }

  async getCaddyBookings(userId: string): Promise<CaddyBooking[]> {
    return await db.select().from(caddyBookings).where(eq(caddyBookings.userId, userId)).orderBy(desc(caddyBookings.createdAt));
  }

  async getCaddyBookingById(id: string): Promise<CaddyBooking | undefined> {
    const [booking] = await db.select().from(caddyBookings).where(eq(caddyBookings.id, id));
    return booking;
  }

  // Caddy Review operations
  async getCaddyReviews(caddyId: string): Promise<(CaddyReview & { user: Partial<User> })[]> {
    const reviewsWithUsers = await db
      .select({
        id: caddyReviews.id,
        caddyId: caddyReviews.caddyId,
        userId: caddyReviews.userId,
        rating: caddyReviews.rating,
        review: caddyReviews.review,
        isPublic: caddyReviews.isPublic,
        createdAt: caddyReviews.createdAt,
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
        }
      })
      .from(caddyReviews)
      .leftJoin(users, eq(caddyReviews.userId, users.id))
      .where(and(eq(caddyReviews.caddyId, caddyId), eq(caddyReviews.isPublic, true)))
      .orderBy(desc(caddyReviews.createdAt));

    return reviewsWithUsers.filter(r => r.user !== null) as (CaddyReview & { user: Partial<User> })[];
  }

  async createCaddyReview(reviewData: InsertCaddyReview): Promise<CaddyReview> {
    const [review] = await db.insert(caddyReviews).values(reviewData).returning();
    
    // Update caddy's average rating
    const allReviews = await db.select().from(caddyReviews).where(eq(caddyReviews.caddyId, reviewData.caddyId));
    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
    
    await db.update(caddies)
      .set({ 
        rating: avgRating.toFixed(1), 
        totalReviews: allReviews.length,
        updatedAt: new Date()
      })
      .where(eq(caddies.id, reviewData.caddyId));
    
    return review;
  }

  // Enhanced Post operations
  async getPosts(): Promise<(Post & { user: User })[]> {
    const postsWithUsers = await db
      .select()
      .from(posts)
      .leftJoin(users, eq(posts.userId, users.id))
      .orderBy(desc(posts.createdAt));

    return postsWithUsers.map(row => ({
      ...row.posts,
      user: row.users!
    }));
  }

  async createPost(postData: InsertPost): Promise<Post> {
    const [post] = await db.insert(posts).values(postData).returning();
    
    // Update user's post count
    await db.update(users)
      .set({ 
        postsCount: sql`${users.postsCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(users.id, postData.userId));
    
    return post;
  }

  // Social interaction operations
  async togglePostLike(postId: string, userId: string): Promise<PostLike | null> {
    // Check if like exists
    const [existingLike] = await db
      .select()
      .from(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)));

    if (existingLike) {
      // Remove like
      await db.delete(postLikes).where(eq(postLikes.id, existingLike.id));
      
      // Update post like count
      await db.update(posts)
        .set({ likes: sql`${posts.likes} - 1`, updatedAt: new Date() })
        .where(eq(posts.id, postId));
      
      return null;
    } else {
      // Add like
      const [newLike] = await db.insert(postLikes).values({ postId, userId }).returning();
      
      // Update post like count
      await db.update(posts)
        .set({ likes: sql`${posts.likes} + 1`, updatedAt: new Date() })
        .where(eq(posts.id, postId));
      
      return newLike;
    }
  }

  async getPostLikes(postId: string): Promise<PostLike[]> {
    return await db.select().from(postLikes).where(eq(postLikes.postId, postId));
  }

  async createPostComment(commentData: InsertPostComment): Promise<PostComment> {
    const [comment] = await db.insert(postComments).values(commentData).returning();
    
    // Update post comment count
    await db.update(posts)
      .set({ comments: sql`${posts.comments} + 1`, updatedAt: new Date() })
      .where(eq(posts.id, commentData.postId));
    
    return comment;
  }

  async getPostComments(postId: string): Promise<(PostComment & { user: Partial<User> })[]> {
    const commentsWithUsers = await db
      .select({
        id: postComments.id,
        postId: postComments.postId,
        userId: postComments.userId,
        content: postComments.content,
        likes: postComments.likes,
        parentCommentId: postComments.parentCommentId,
        createdAt: postComments.createdAt,
        updatedAt: postComments.updatedAt,
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
        }
      })
      .from(postComments)
      .leftJoin(users, eq(postComments.userId, users.id))
      .where(eq(postComments.postId, postId))
      .orderBy(postComments.createdAt);

    return commentsWithUsers.filter(c => c.user !== null) as (PostComment & { user: Partial<User> })[];
  }

  // User follow operations
  async toggleUserFollow(followingId: string, followerId: string): Promise<UserFollow | null> {
    // Prevent self-following
    if (followingId === followerId) return null;
    
    // Check if follow exists
    const [existingFollow] = await db
      .select()
      .from(userFollows)
      .where(and(eq(userFollows.followingId, followingId), eq(userFollows.followerId, followerId)));

    if (existingFollow) {
      // Unfollow
      await db.delete(userFollows).where(eq(userFollows.id, existingFollow.id));
      
      // Update follower counts
      await db.update(users)
        .set({ followingCount: sql`${users.followingCount} - 1`, updatedAt: new Date() })
        .where(eq(users.id, followerId));
      
      await db.update(users)
        .set({ followersCount: sql`${users.followersCount} - 1`, updatedAt: new Date() })
        .where(eq(users.id, followingId));
      
      return null;
    } else {
      // Follow
      const [newFollow] = await db.insert(userFollows).values({ followingId, followerId }).returning();
      
      // Update follower counts
      await db.update(users)
        .set({ followingCount: sql`${users.followingCount} + 1`, updatedAt: new Date() })
        .where(eq(users.id, followerId));
      
      await db.update(users)
        .set({ followersCount: sql`${users.followersCount} + 1`, updatedAt: new Date() })
        .where(eq(users.id, followingId));
      
      return newFollow;
    }
  }

  async getUserFollowers(userId: string): Promise<UserFollow[]> {
    return await db.select().from(userFollows).where(eq(userFollows.followingId, userId));
  }

  async getUserFollowing(userId: string): Promise<UserFollow[]> {
    return await db.select().from(userFollows).where(eq(userFollows.followerId, userId));
  }

  // Golf course operations
  async getGolfCourses(): Promise<GolfCourse[]> {
    return await db.select().from(golfCourses).orderBy(golfCourses.name);
  }

  async getGolfCourse(id: string): Promise<GolfCourse | undefined> {
    const [course] = await db.select().from(golfCourses).where(eq(golfCourses.id, id));
    return course;
  }

  // Tee time booking operations
  async getTeeTimeBookings(userId: string): Promise<(TeeTimeBooking & { course: GolfCourse | null })[]> {
    const bookingsWithCourses = await db
      .select()
      .from(teeTimeBookings)
      .leftJoin(golfCourses, eq(teeTimeBookings.courseId, golfCourses.id))
      .where(eq(teeTimeBookings.userId, userId))
      .orderBy(desc(teeTimeBookings.createdAt));

    return bookingsWithCourses.map(row => ({
      ...row.tee_time_bookings,
      course: row.golf_courses
    }));
  }

  async getTeeTimeBookingById(id: string): Promise<(TeeTimeBooking & { course: GolfCourse | null }) | undefined> {
    const [bookingWithCourse] = await db
      .select()
      .from(teeTimeBookings)
      .leftJoin(golfCourses, eq(teeTimeBookings.courseId, golfCourses.id))
      .where(eq(teeTimeBookings.id, id));

    if (!bookingWithCourse) return undefined;

    return {
      ...bookingWithCourse.tee_time_bookings,
      course: bookingWithCourse.golf_courses
    };
  }

  async createTeeTimeBooking(bookingData: InsertTeeTimeBooking): Promise<TeeTimeBooking> {
    const [booking] = await db.insert(teeTimeBookings).values(bookingData).returning();
    return booking;
  }

  async cancelTeeTimeBooking(id: string): Promise<void> {
    await db.update(teeTimeBookings)
      .set({ status: "cancelled" })
      .where(eq(teeTimeBookings.id, id));
  }

  // Product operations
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.inStock, true));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }
  
  // Scorecard operations
  async getScorecards(userId: string): Promise<Scorecard[]> {
    return await db.select().from(scorecards).where(eq(scorecards.createdById, userId)).orderBy(desc(scorecards.createdAt));
  }

  async createScorecard(scorecardData: InsertScorecard): Promise<Scorecard> {
    const [scorecard] = await db.insert(scorecards).values(scorecardData).returning();
    return scorecard;
  }

  async updateScorecard(id: string, scorecardData: Partial<InsertScorecard>): Promise<Scorecard> {
    const [scorecard] = await db.update(scorecards)
      .set(scorecardData)
      .where(eq(scorecards.id, id))
      .returning();
    return scorecard;
  }
  
  // Additional caddy operations
  async getAvailableCaddies(filters?: { latitude?: number; longitude?: number; radius?: number }): Promise<Caddy[]> {
    return this.getCaddies(filters);
  }

  async createOrUpdateCaddyProfile(caddyData: InsertCaddy & { id?: string }): Promise<Caddy> {
    if (caddyData.id) {
      const [caddy] = await db.update(caddies)
        .set({ ...caddyData, updatedAt: new Date() })
        .where(eq(caddies.id, caddyData.id))
        .returning();
      return caddy;
    } else {
      return this.createCaddy(caddyData);
    }
  }

  async getCaddyProfile(userId: string): Promise<Caddy | undefined> {
    const [caddy] = await db.select().from(caddies).where(eq(caddies.userId, userId));
    return caddy;
  }
  
  // Legacy post like method (alias for togglePostLike)
  async likePost(postId: string, userId: string): Promise<PostLike | null> {
    return this.togglePostLike(postId, userId);
  }
}

export const storage = new DatabaseStorage();