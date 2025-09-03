import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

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
}

export default function CaddyMarketplace() {
  const { data: caddies, isLoading } = useQuery<Caddy[]>({
    queryKey: ["/api/caddies"],
    retry: false,
  });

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
        <h2 className="text-xl font-bold text-foreground mb-4">Find a Caddy</h2>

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
            caddies.map((caddy) => (
              <Card key={caddy.id} className="p-4" data-testid={`caddy-card-${caddy.id}`}>
                <div className="flex items-start space-x-3">
                  <img
                    src={caddy.profileImageUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=60&h=60"}
                    alt={`${caddy.name} avatar`}
                    className="w-15 h-15 rounded-full object-cover"
                    data-testid={`avatar-${caddy.id}`}
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-foreground" data-testid={`name-${caddy.id}`}>
                        {caddy.name}
                      </span>
                      <div className="flex items-center">
                        <i className="fas fa-star text-accent text-sm"></i>
                        <span className="text-sm text-foreground ml-1" data-testid={`rating-${caddy.id}`}>
                          {caddy.rating}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground mb-2" data-testid={`experience-${caddy.id}`}>
                      {caddy.experience}
                    </div>
                    {caddy.availableCourses.length > 0 && (
                      <div className="text-sm text-muted-foreground mb-3" data-testid={`courses-${caddy.id}`}>
                        Familiar with: {caddy.availableCourses.slice(0, 3).join(", ")}
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-accent" data-testid={`rate-${caddy.id}`}>
                        ${caddy.hourlyRate}/hour
                      </span>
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
            ))
          )}
        </div>
      </div>
    </div>
  );
}
