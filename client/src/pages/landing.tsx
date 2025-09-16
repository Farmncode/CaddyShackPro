import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative h-screen flex items-center justify-center">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url('https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&h=1080')"
          }}
        />
        
        <div className="relative z-10 text-center text-white max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-center space-x-3 mb-6">
            <i className="fas fa-golf-ball text-5xl text-accent"></i>
            <h1 className="text-5xl font-bold">CaddyShack</h1>
            <span className="text-lg bg-accent text-accent-foreground px-3 py-1 rounded-full font-medium">PRO</span>
          </div>
          
          <p className="text-xl mb-8 opacity-90">
            The ultimate golf platform blending real-world services with cutting-edge AI
          </p>
          
          <div className="space-y-4 sm:space-y-0 sm:space-x-4 sm:flex sm:justify-center">
            <Button 
              size="lg" 
              className="w-full sm:w-auto bg-accent hover:bg-accent/90 text-accent-foreground"
              onClick={async () => {
                try {
                  const response = await fetch('/api/create-subscription', {
                    method: 'POST',
                    credentials: 'include'
                  });
                  
                  if (response.status === 401) {
                    // Not authenticated, redirect to login first
                    window.location.href = '/api/login';
                    return;
                  }
                  
                  const data = await response.json();
                  if (data.checkoutUrl) {
                    window.location.href = data.checkoutUrl;
                  } else {
                    console.error('No checkout URL received');
                  }
                } catch (error) {
                  console.error('Error starting subscription:', error);
                  // Fallback to login
                  window.location.href = '/api/login';
                }
              }}
              data-testid="button-subscribe"
            >
              Get Started - $4.99/month
            </Button>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Revolutionary Golf Features</h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-robot text-primary-foreground text-xl"></i>
                </div>
                <CardTitle>AI Caddy Assistant</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Get real-time shot analysis, club recommendations, and strategic insights powered by advanced AI technology.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-users text-accent-foreground text-xl"></i>
                </div>
                <CardTitle>Caddy Marketplace</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Book professional caddies on-demand, just like rideshare apps. Browse ratings, specialties, and availability.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-share-alt text-secondary-foreground text-xl"></i>
                </div>
                <CardTitle>Social Golf Network</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Share your rounds, connect with other golfers, and build your golf community with our social features.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-clipboard-list text-primary-foreground text-xl"></i>
                </div>
                <CardTitle>Digital Scorecards</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Keep track of your game with intuitive digital scorecards for up to 4 players, with AI-powered insights.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-accent rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-calendar-alt text-accent-foreground text-xl"></i>
                </div>
                <CardTitle>Tee Time Booking</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Book tee times at top courses with integrated pricing and availability from our partner network.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-shopping-bag text-secondary-foreground text-xl"></i>
                </div>
                <CardTitle>Pro Shop</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Shop premium golf equipment with exclusive member discounts and AI-powered recommendations.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-eye text-white text-xl"></i>
                </div>
                <CardTitle>AR Golf Tracker</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Revolutionary augmented reality club and ball trajectory visualization with real-time swing analysis.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-tv text-white text-xl"></i>
                </div>
                <CardTitle>Virtual Golf</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Indoor golf experience with famous courses, realistic physics, and camera motion tracking.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="py-20 px-4 bg-muted">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-8">Simple, Transparent Pricing</h2>
          
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle className="text-2xl">CaddyShack Pro</CardTitle>
              <div className="text-4xl font-bold text-accent">$4.99<span className="text-lg text-muted-foreground">/month</span></div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-left mb-6">
                <li className="flex items-center">
                  <i className="fas fa-check text-accent mr-3"></i>
                  AI Caddy with voice commands
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-accent mr-3"></i>
                  Unlimited caddy bookings
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-accent mr-3"></i>
                  Digital scorecards & analytics
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-accent mr-3"></i>
                  Social golf network access
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-accent mr-3"></i>
                  Pro Shop member discounts
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-accent mr-3"></i>
                  Premium commentator voices
                </li>
                <li className="flex items-center">
                  <i className="fas fa-check text-accent mr-3"></i>
                  AR Golf Tracker & Virtual Golf
                </li>
              </ul>
              
              <Button 
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-subscribe"
              >
                Start Your Golf Journey
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-8 px-4 border-t">
        <div className="max-w-4xl mx-auto text-center text-muted-foreground">
          <p>&copy; 2024 CaddyShack Pro. Elevating your golf experience with AI and community.</p>
        </div>
      </footer>
    </div>
  );
}
