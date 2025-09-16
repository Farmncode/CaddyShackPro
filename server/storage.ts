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
  enterpriseStaff,
  courseProducts,
  orders,
  orderItems,
  deliveryTracking,
  conversations,
  directMessages,
  userSettings,
  cartItems,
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
  type EnterpriseStaff,
  type InsertEnterpriseStaff,
  type CourseProduct,
  type InsertCourseProduct,
  type Order,
  type InsertOrder,
  type OrderItem,
  type InsertOrderItem,
  type DeliveryTracking,
  type InsertDeliveryTracking,
  type Conversation,
  type InsertConversation,
  type DirectMessage,
  type InsertDirectMessage,
  type UserSettings,
  type InsertUserSettings,
  type CartItem,
  type InsertCartItem,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, or, ne } from "drizzle-orm";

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

  // Enterprise Staff operations
  getEnterpriseStaff(courseId: string): Promise<EnterpriseStaff[]>;
  getEnterpriseStaffByEmail(email: string): Promise<EnterpriseStaff | undefined>;
  createEnterpriseStaff(staff: InsertEnterpriseStaff): Promise<EnterpriseStaff>;
  updateStaffLocation(staffId: string, latitude: number, longitude: number): Promise<void>;
  updateStaffDutyStatus(staffId: string, isOnDuty: boolean): Promise<void>;

  // Course Product operations
  getCourseProducts(courseId: string, category?: string): Promise<CourseProduct[]>;
  getCourseProduct(id: string): Promise<CourseProduct | undefined>;
  createCourseProduct(product: InsertCourseProduct): Promise<CourseProduct>;
  updateCourseProduct(id: string, updates: Partial<CourseProduct>): Promise<CourseProduct>;
  deleteCourseProduct(id: string): Promise<void>;

  // Order operations
  createOrder(order: InsertOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  getOrdersForCourse(courseId: string, status?: string): Promise<(Order & { user: Partial<User>, items: (OrderItem & { product: CourseProduct })[] })[]>;
  getOrdersForUser(userId: string): Promise<(Order & { items: (OrderItem & { product: CourseProduct })[] })[]>;
  updateOrderStatus(orderId: string, status: string): Promise<void>;
  assignOrderToStaff(orderId: string, staffId: string): Promise<void>;

  // Order Item operations
  createOrderItems(items: InsertOrderItem[]): Promise<OrderItem[]>;
  getOrderItems(orderId: string): Promise<(OrderItem & { product: CourseProduct })[]>;

  // Delivery Tracking operations
  createDeliveryTracking(tracking: InsertDeliveryTracking): Promise<DeliveryTracking>;
  getDeliveryTracking(orderId: string): Promise<DeliveryTracking[]>;
  updateDeliveryLocation(orderId: string, staffId: string, latitude: number, longitude: number, notes?: string): Promise<void>;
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
  
  // Direct messaging operations
  getOrCreateConversation(user1Id: string, user2Id: string): Promise<Conversation>;
  getUserConversations(userId: string): Promise<(Conversation & { 
    lastMessage?: DirectMessage;
    otherUser: Partial<User>;
  })[]>;
  sendDirectMessage(message: InsertDirectMessage): Promise<DirectMessage>;
  getConversationMessages(conversationId: string, limit?: number): Promise<(DirectMessage & { sender: Partial<User> })[]>;
  markMessageAsRead(messageId: string): Promise<void>;
  
  // User settings operations
  getUserSettings(userId: string): Promise<UserSettings | null>;
  updateUserSettings(userId: string, settings: Partial<UserSettings>): Promise<UserSettings>;
  
  // Shopping cart operations
  getCartItems(userId: string): Promise<(CartItem & { product: Product })[]>;
  addToCart(userId: string, productId: string, quantity?: number): Promise<CartItem>;
  updateCartItem(userId: string, productId: string, quantity: number): Promise<CartItem | null>;
  removeFromCart(userId: string, productId: string): Promise<void>;
  clearCart(userId: string): Promise<void>;
  
  // Player discovery operations
  getNearbyPlayers(userId: string, radius: number): Promise<any[]>;
  sendRoundInvitation(invitation: { senderId: string; receiverId: string; message: string }): Promise<any>;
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
      .values(userData as any)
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
      .leftJoin(users, eq(posts.authorId, users.id))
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
      .where(eq(users.id, postData.authorId));
    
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

  // Enterprise Staff operations
  async getEnterpriseStaff(courseId: string): Promise<EnterpriseStaff[]> {
    return await db.select().from(enterpriseStaff)
      .where(and(eq(enterpriseStaff.courseId, courseId), eq(enterpriseStaff.isActive, true)))
      .orderBy(enterpriseStaff.firstName);
  }

  async getEnterpriseStaffByEmail(email: string): Promise<EnterpriseStaff | undefined> {
    const [staff] = await db.select().from(enterpriseStaff).where(eq(enterpriseStaff.email, email));
    return staff;
  }

  async createEnterpriseStaff(staffData: InsertEnterpriseStaff): Promise<EnterpriseStaff> {
    const [staff] = await db.insert(enterpriseStaff).values(staffData).returning();
    return staff;
  }

  async updateStaffLocation(staffId: string, latitude: number, longitude: number): Promise<void> {
    await db.update(enterpriseStaff)
      .set({ 
        currentLatitude: latitude.toString(),
        currentLongitude: longitude.toString(),
        updatedAt: new Date()
      })
      .where(eq(enterpriseStaff.id, staffId));
  }

  async updateStaffDutyStatus(staffId: string, isOnDuty: boolean): Promise<void> {
    await db.update(enterpriseStaff)
      .set({ isOnDuty, updatedAt: new Date() })
      .where(eq(enterpriseStaff.id, staffId));
  }

  // Course Product operations
  async getCourseProducts(courseId: string, category?: string): Promise<CourseProduct[]> {
    const conditions = [eq(courseProducts.courseId, courseId), eq(courseProducts.isAvailable, true)];
    if (category) {
      conditions.push(eq(courseProducts.category, category));
    }
    
    return await db.select().from(courseProducts)
      .where(and(...conditions))
      .orderBy(courseProducts.displayOrder, courseProducts.name);
  }

  async getCourseProduct(id: string): Promise<CourseProduct | undefined> {
    const [product] = await db.select().from(courseProducts).where(eq(courseProducts.id, id));
    return product;
  }

  async createCourseProduct(productData: InsertCourseProduct): Promise<CourseProduct> {
    const [product] = await db.insert(courseProducts).values(productData).returning();
    return product;
  }

  async updateCourseProduct(id: string, updates: Partial<CourseProduct>): Promise<CourseProduct> {
    const [product] = await db.update(courseProducts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(courseProducts.id, id))
      .returning();
    return product;
  }

  async deleteCourseProduct(id: string): Promise<void> {
    await db.update(courseProducts)
      .set({ isAvailable: false, updatedAt: new Date() })
      .where(eq(courseProducts.id, id));
  }

  // Order operations
  async createOrder(orderData: InsertOrder): Promise<Order> {
    // Generate unique order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const [order] = await db.insert(orders)
      .values({ ...orderData, orderNumber })
      .returning();
    return order;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async getOrdersForCourse(courseId: string, status?: string): Promise<(Order & { user: Partial<User>, items: (OrderItem & { product: CourseProduct })[] })[]> {
    const conditions = [eq(orders.courseId, courseId)];
    if (status) {
      conditions.push(eq(orders.status, status));
    }

    const ordersWithUsers = await db
      .select()
      .from(orders)
      .leftJoin(users, eq(orders.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(orders.createdAt));

    // Get order items for each order
    const ordersWithItems = await Promise.all(
      ordersWithUsers.map(async (row) => {
        const items = await this.getOrderItems(row.orders.id);
        return {
          ...row.orders,
          user: row.users ? {
            id: row.users.id,
            firstName: row.users.firstName,
            lastName: row.users.lastName,
            email: row.users.email
          } : {},
          items
        };
      })
    );

    return ordersWithItems;
  }

  async getOrdersForUser(userId: string): Promise<(Order & { items: (OrderItem & { product: CourseProduct })[] })[]> {
    const userOrders = await db.select().from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    const ordersWithItems = await Promise.all(
      userOrders.map(async (order) => {
        const items = await this.getOrderItems(order.id);
        return { ...order, items };
      })
    );

    return ordersWithItems;
  }

  async updateOrderStatus(orderId: string, status: string): Promise<void> {
    const updateData: any = { status, updatedAt: new Date() };
    
    if (status === 'preparing') {
      updateData.orderStartedAt = new Date();
    } else if (status === 'delivered') {
      updateData.orderCompletedAt = new Date();
      updateData.actualDeliveryTime = new Date();
    }

    await db.update(orders).set(updateData).where(eq(orders.id, orderId));
  }

  async assignOrderToStaff(orderId: string, staffId: string): Promise<void> {
    await db.update(orders)
      .set({ assignedStaffId: staffId, updatedAt: new Date() })
      .where(eq(orders.id, orderId));
  }

  // Order Item operations
  async createOrderItems(items: InsertOrderItem[]): Promise<OrderItem[]> {
    const createdItems = await db.insert(orderItems).values(items).returning();
    return createdItems;
  }

  async getOrderItems(orderId: string): Promise<(OrderItem & { product: CourseProduct })[]> {
    const itemsWithProducts = await db
      .select()
      .from(orderItems)
      .leftJoin(courseProducts, eq(orderItems.productId, courseProducts.id))
      .where(eq(orderItems.orderId, orderId));

    return itemsWithProducts.map(row => ({
      ...row.order_items,
      product: row.course_products!
    }));
  }

  // Delivery Tracking operations
  async createDeliveryTracking(trackingData: InsertDeliveryTracking): Promise<DeliveryTracking> {
    const [tracking] = await db.insert(deliveryTracking).values(trackingData).returning();
    return tracking;
  }

  async getDeliveryTracking(orderId: string): Promise<DeliveryTracking[]> {
    return await db.select().from(deliveryTracking)
      .where(eq(deliveryTracking.orderId, orderId))
      .orderBy(deliveryTracking.timestamp);
  }

  async updateDeliveryLocation(orderId: string, staffId: string, latitude: number, longitude: number, notes?: string): Promise<void> {
    await this.createDeliveryTracking({
      orderId,
      staffId,
      status: 'en_route',
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      notes
    });

    // Update staff location too
    await this.updateStaffLocation(staffId, latitude, longitude);
  }
  
  // Direct messaging operations
  async getOrCreateConversation(user1Id: string, user2Id: string): Promise<Conversation> {
    const [existing] = await db.select().from(conversations)
      .where(
        or(
          and(eq(conversations.participant1Id, user1Id), eq(conversations.participant2Id, user2Id)),
          and(eq(conversations.participant1Id, user2Id), eq(conversations.participant2Id, user1Id))
        )
      );
    
    if (existing) {
      return existing;
    }
    
    const [conversation] = await db.insert(conversations).values({
      participant1Id: user1Id,
      participant2Id: user2Id,
    }).returning();
    
    return conversation;
  }
  
  async getUserConversations(userId: string): Promise<(Conversation & { 
    lastMessage?: DirectMessage;
    otherUser: Partial<User>;
  })[]> {
    const userConversations = await db.select().from(conversations)
      .where(
        or(
          eq(conversations.participant1Id, userId),
          eq(conversations.participant2Id, userId)
        )
      )
      .orderBy(desc(conversations.lastMessageAt));
    
    const conversationsWithDetails = await Promise.all(
      userConversations.map(async (conversation) => {
        const otherUserId = conversation.participant1Id === userId 
          ? conversation.participant2Id 
          : conversation.participant1Id;
        
        const [otherUser] = await db.select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl
        }).from(users).where(eq(users.id, otherUserId));
        
        const [lastMessage] = await db.select().from(directMessages)
          .where(eq(directMessages.conversationId, conversation.id))
          .orderBy(desc(directMessages.createdAt))
          .limit(1);
        
        return {
          ...conversation,
          otherUser,
          lastMessage
        };
      })
    );
    
    return conversationsWithDetails;
  }
  
  async sendDirectMessage(messageData: InsertDirectMessage): Promise<DirectMessage> {
    const [message] = await db.insert(directMessages).values(messageData).returning();
    
    // Update conversation's last message info
    await db.update(conversations)
      .set({
        lastMessageId: message.id,
        lastMessageAt: new Date(),
      })
      .where(eq(conversations.id, messageData.conversationId));
    
    return message;
  }
  
  async getConversationMessages(conversationId: string, limit = 50): Promise<(DirectMessage & { sender: Partial<User> })[]> {
    const messagesWithSenders = await db
      .select()
      .from(directMessages)
      .leftJoin(users, eq(directMessages.senderId, users.id))
      .where(eq(directMessages.conversationId, conversationId))
      .orderBy(desc(directMessages.createdAt))
      .limit(limit);
    
    return messagesWithSenders.map(row => ({
      ...row.direct_messages,
      sender: row.users ? {
        id: row.users.id,
        firstName: row.users.firstName,
        lastName: row.users.lastName,
        profileImageUrl: row.users.profileImageUrl
      } : {}
    }));
  }
  
  async markMessageAsRead(messageId: string): Promise<void> {
    await db.update(directMessages)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(directMessages.id, messageId));
  }
  
  // User settings operations
  async getUserSettings(userId: string): Promise<UserSettings | null> {
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
    return settings || null;
  }
  
  async updateUserSettings(userId: string, settingsData: Partial<UserSettings>): Promise<UserSettings> {
    const [settings] = await db
      .insert(userSettings)
      .values({ userId, ...settingsData })
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: {
          ...settingsData,
          updatedAt: new Date(),
        },
      })
      .returning();
    
    return settings;
  }
  
  // Shopping cart operations
  async getCartItems(userId: string): Promise<(CartItem & { product: Product })[]> {
    const itemsWithProducts = await db
      .select()
      .from(cartItems)
      .leftJoin(products, eq(cartItems.productId, products.id))
      .where(eq(cartItems.userId, userId));
    
    return itemsWithProducts.map(row => ({
      ...row.cart_items,
      product: row.products!
    }));
  }
  
  async addToCart(userId: string, productId: string, quantity = 1): Promise<CartItem> {
    // Check if item already exists in cart
    const [existing] = await db.select().from(cartItems)
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
    
    if (existing) {
      // Update quantity
      const [updated] = await db.update(cartItems)
        .set({ 
          quantity: existing.quantity + quantity,
          updatedAt: new Date()
        })
        .where(eq(cartItems.id, existing.id))
        .returning();
      return updated;
    } else {
      // Add new item
      const [item] = await db.insert(cartItems).values({
        userId,
        productId,
        quantity
      }).returning();
      return item;
    }
  }
  
  async updateCartItem(userId: string, productId: string, quantity: number): Promise<CartItem | null> {
    if (quantity <= 0) {
      await this.removeFromCart(userId, productId);
      return null;
    }
    
    const [updated] = await db.update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)))
      .returning();
    
    return updated;
  }
  
  async removeFromCart(userId: string, productId: string): Promise<void> {
    await db.delete(cartItems)
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
  }
  
  async clearCart(userId: string): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.userId, userId));
  }
  
  // Player discovery operations
  async getNearbyPlayers(userId: string, radius: number): Promise<any[]> {
    // Get all users except the current user, with basic golfer info
    const nearbyPlayers = await db
      .select({
        id: users.id,
        name: sql`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
        profileImageUrl: users.profileImageUrl,
        // Mock some golf-related data for now
        handicap: sql`FLOOR(RANDOM() * 25) + 5`,
        distance: sql`ROUND(RANDOM() * ${radius}, 1)`,
        availableToday: sql`RANDOM() > 0.3`,
        preferredTime: sql`CASE 
          WHEN RANDOM() < 0.33 THEN 'Morning'
          WHEN RANDOM() < 0.66 THEN 'Afternoon'
          ELSE 'Evening'
        END`,
        location: sql`'Golf Area ' || FLOOR(RANDOM() * 5) + 1`,
        playingStyle: sql`CASE 
          WHEN RANDOM() < 0.33 THEN 'competitive'
          WHEN RANDOM() < 0.66 THEN 'casual'
          ELSE 'learning'
        END`,
        verified: sql`RANDOM() > 0.2`,
      })
      .from(users)
      .where(ne(users.id, userId))
      .limit(20);
    
    return nearbyPlayers.map(player => ({
      ...player,
      golfCourses: ['Pebble Beach', 'Augusta National', 'St. Andrews'][Math.floor(Math.random() * 3)],
    }));
  }

  async sendRoundInvitation(invitation: { senderId: string; receiverId: string; message: string }): Promise<any> {
    // For now, we'll simulate sending an invitation
    // In a real app, this might create a notification or send an email
    return {
      id: Math.random().toString(36).substr(2, 9),
      senderId: invitation.senderId,
      receiverId: invitation.receiverId,
      message: invitation.message,
      status: 'sent',
      createdAt: new Date(),
    };
  }
}

export const storage = new DatabaseStorage();