import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY environment variable is required');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-08-27.basil',
});

// CaddyShack subscription product configuration
export const CADDYSHACK_SUBSCRIPTION = {
  priceId: 'price_1OaKEpJUcqFE8mJfCaddyShack', // This will be created in Stripe
  amount: 499, // $4.99 in cents
  currency: 'usd',
  interval: 'month',
  productName: 'CaddyShack Premium',
  productDescription: 'Access to AI caddy, voice commentary, course booking, and premium golf features'
};

export class StripeService {
  
  // Create customer for new user
  async createCustomer(userEmail: string, userId: string): Promise<Stripe.Customer> {
    return await stripe.customers.create({
      email: userEmail,
      metadata: {
        userId: userId
      }
    });
  }

  // Create subscription checkout session
  async createSubscriptionCheckoutSession(
    customerId: string, 
    successUrl: string, 
    cancelUrl: string
  ): Promise<Stripe.Checkout.Session> {
    return await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: CADDYSHACK_SUBSCRIPTION.currency,
          product_data: {
            name: CADDYSHACK_SUBSCRIPTION.productName,
            description: CADDYSHACK_SUBSCRIPTION.productDescription,
          },
          unit_amount: CADDYSHACK_SUBSCRIPTION.amount,
          recurring: {
            interval: CADDYSHACK_SUBSCRIPTION.interval as 'month',
          },
        },
        quantity: 1,
      }],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
    });
  }

  // Get subscription status
  async getSubscriptionStatus(customerId: string): Promise<{
    isActive: boolean;
    subscriptionId?: string;
    currentPeriodEnd?: Date;
    status?: string;
  }> {
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active',
      limit: 1,
    });

    if (subscriptions.data.length > 0) {
      const subscription = subscriptions.data[0];
      return {
        isActive: true,
        subscriptionId: subscription.id,
        currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
        status: subscription.status,
      };
    }

    return { isActive: false };
  }

  // Cancel subscription
  async cancelSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
  }

  // Handle webhook events
  async handleWebhook(payload: string, signature: string): Promise<Stripe.Event> {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET not configured');
    }

    return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  }

  // Create payment intent for one-time purchases (pro shop)
  async createPaymentIntent(
    amount: number, 
    currency: string = 'usd',
    customerId?: string
  ): Promise<Stripe.PaymentIntent> {
    return await stripe.paymentIntents.create({
      amount,
      currency,
      customer: customerId,
      automatic_payment_methods: {
        enabled: true,
      },
    });
  }
}

export const stripeService = new StripeService();