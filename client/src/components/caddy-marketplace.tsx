import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Caddy {
  id: string;
  name: string;
  profileImageUrl?: string;
  experience: string;
  rating: number;
  hourlyRate: number;
  specialties: string[];
  availableCourses: string[];
  isAvailable: boolean;
  completedRounds?: number;
  joinedDate?: string;
  verified?: boolean;
  platformFeePercentage?: number;
}

export default function CaddyMarketplace() {
  const [showBecomeACaddy, setShowBecomeACaddy] = useState(false);
  const [selectedCaddy, setSelectedCaddy] = useState<Caddy | null>(null);
  
  const { data: caddies, isLoading } = useQuery<Caddy[]>({
    queryKey: ["/api/caddies"],
    retry: false,
  });

  const calculateCaddyEarnings = (hourlyRate: number, hours: number = 4) => {
    const gross = hourlyRate * hours;
    const platformFee = gross * 0.15; // 15% platform fee
    const net = gross - platformFee;
    return { gross, platformFee, net };
  };

  if (isLoading) {
    return (
      <div className="h-full overflow-y-auto hide-scrollbar pb-20 p-4">
        <h2 className="text-xl font-bold text-foreground mb-4">Find a Caddy</h2>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="p-4">
              <div className="flex items-start space-x-3">
                <div className="w-15 h-15 bg-muted rounded-full animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="w-32 h-4 bg-muted rounded animate-pulse" />
                  <div className="w-48 h-3 bg-muted rounded animate-pulse" />
                  <div className="w-40 h-3 bg-muted rounded animate-pulse" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="caddy-marketplace">
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground">Find a Caddy</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowBecomeACaddy(!showBecomeACaddy)}
            data-testid="button-become-caddy"
          >
            <i className="fas fa-plus mr-1"></i>
            Become a Caddy
          </Button>
        </div>

        {/* Become a Caddy Section */}
        {showBecomeACaddy && (
          <Card className="p-4 mb-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950">
            <h3 className="font-semibold text-foreground mb-3 flex items-center">
              <i className="fas fa-star text-accent mr-2"></i>
              Join Our Caddy Network
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Platform Commission:</span>
                <span className="font-semibold text-primary">15%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">You Keep:</span>
                <span className="font-semibold text-green-600">85%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Example: $50/hr round:</span>
                <span className="font-semibold text-green-600">You earn $170</span>
              </div>
              <div className="text-xs text-muted-foreground bg-accent/10 p-2 rounded">
                💡 Top caddies earn $200-400 per round. Set your own rates and schedule.
              </div>
              <Button className="w-full" data-testid="button-apply-caddy">
                Apply to Become a Caddy
              </Button>
            </div>
          </Card>
        )}

        {/* Search and Filters */}
        <div className="mb-4 space-y-3">
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-3.5 text-muted-foreground"></i>
            <Input
              type="text"
              placeholder="Search by course or caddy name"
              className="pl-10"
              data-testid="input-search-caddies"
            />
          </div>
          <div className="flex space-x-2 overflow-x-auto hide-scrollbar">
            <Button className="whitespace-nowrap" data-testid="filter-all">All Caddies</Button>
            <Button variant="outline" className="whitespace-nowrap" data-testid="filter-available">Available Now</Button>
            <Button variant="outline" className="whitespace-nowrap" data-testid="filter-top-rated">Top Rated</Button>
            <Button variant="outline" className="whitespace-nowrap" data-testid="filter-verified">Verified</Button>
            <Button variant="outline" className="whitespace-nowrap" data-testid="filter-nearby">Nearby</Button>
          </div>
        </div>

        {/* Caddy Cards */}
        <div className="space-y-4">
          {!caddies || caddies.length === 0 ? (
            <div className="text-center p-8" data-testid="empty-state-caddies">
              <i className="fas fa-users text-4xl text-muted-foreground mb-4"></i>
              <h3 className="text-lg font-semibold text-foreground mb-2">No caddies available</h3>
              <p className="text-muted-foreground">Check back later for available caddies in your area.</p>
            </div>
          ) : (
            caddies.map((caddy) => {
              const earnings = calculateCaddyEarnings(caddy.hourlyRate);
              return (
                <Card key={caddy.id} className="p-4" data-testid={`caddy-card-${caddy.id}`}>
                  <div className="flex items-start space-x-3">
                    <div className="relative">
                      <img
                        src={caddy.profileImageUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"}
                        alt={`${caddy.name} avatar`}
                        className="w-15 h-15 rounded-full object-cover"
                        data-testid={`avatar-${caddy.id}`}
                      />
                      {caddy.verified && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                          <i className="fas fa-check text-white text-xs"></i>
                        </div>
                      )}
                      {caddy.isAvailable && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background"></div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-foreground" data-testid={`name-${caddy.id}`}>
                            {caddy.name}
                          </span>
                          {caddy.verified && (
                            <Badge variant="secondary" className="text-xs">Verified</Badge>
                          )}
                        </div>
                        <div className="flex items-center">
                          <i className="fas fa-star text-accent text-sm"></i>
                          <span className="text-sm text-foreground ml-1" data-testid={`rating-${caddy.id}`}>
                            {caddy.rating}
                          </span>
                          {caddy.completedRounds && (
                            <span className="text-xs text-muted-foreground ml-2">
                              ({caddy.completedRounds} rounds)
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground mb-2" data-testid={`experience-${caddy.id}`}>
                        {caddy.experience}
                      </div>
                      {caddy.specialties && caddy.specialties.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {caddy.specialties.slice(0, 3).map((specialty, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {specialty}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {caddy.availableCourses.length > 0 && (
                        <div className="text-sm text-muted-foreground mb-3" data-testid={`courses-${caddy.id}`}>
                          Familiar with: {caddy.availableCourses.slice(0, 2).join(", ")}
                          {caddy.availableCourses.length > 2 && ` +${caddy.availableCourses.length - 2} more`}
                        </div>
                      )}
                      <div className="bg-muted/50 p-2 rounded text-xs mb-3">
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Your cost (4hr round):</span>
                          <span className="font-semibold text-accent">${earnings.gross}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Platform fee (15%):</span>
                          <span className="text-red-600">-${earnings.platformFee}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Caddy receives:</span>
                          <span className="font-semibold text-green-600">${earnings.net}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="font-semibold text-accent" data-testid={`rate-${caddy.id}`}>
                            ${caddy.hourlyRate}/hour
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Base rate
                          </span>
                        </div>
                        <Button
                          className={caddy.isAvailable ? "" : "opacity-50"}
                          disabled={!caddy.isAvailable}
                          data-testid={`button-book-${caddy.id}`}
                        >
                          {caddy.isAvailable ? "Book Now" : "Unavailable"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
