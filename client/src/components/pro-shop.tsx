import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  category?: string;
  imageUrl?: string;
  inStock: boolean;
}

export default function ProShop() {
  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="h-full overflow-y-auto hide-scrollbar pb-20 p-4">
        <h2 className="text-xl font-bold text-foreground mb-4">Pro Shop</h2>
        <div className="grid grid-cols-2 gap-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <div className="w-full h-32 bg-muted animate-pulse" />
              <div className="p-3 space-y-2">
                <div className="w-24 h-4 bg-muted rounded animate-pulse" />
                <div className="w-16 h-4 bg-muted rounded animate-pulse" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="pro-shop">
      <div className="p-4">
        <h2 className="text-xl font-bold text-foreground mb-4">Pro Shop</h2>

        {/* Categories */}
        <div className="flex space-x-2 overflow-x-auto hide-scrollbar mb-6">
          <Button className="whitespace-nowrap" data-testid="category-all">All Items</Button>
          <Button variant="outline" className="whitespace-nowrap" data-testid="category-clubs">Clubs</Button>
          <Button variant="outline" className="whitespace-nowrap" data-testid="category-apparel">Apparel</Button>
          <Button variant="outline" className="whitespace-nowrap" data-testid="category-accessories">Accessories</Button>
        </div>

        {/* Featured Products */}
        <div className="mb-6">
          <h3 className="font-semibold text-foreground mb-3">Featured Equipment</h3>
          <Card className="overflow-hidden mb-4">
            <img
              src="https://images.unsplash.com/photo-1593111774240-d529f12cf4bb?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200"
              alt="Featured golf equipment"
              className="w-full h-40 object-cover"
            />
            <div className="p-4">
              <h4 className="font-semibold text-foreground mb-1" data-testid="featured-product-name">
                TaylorMade Stealth Driver
              </h4>
              <div className="text-sm text-muted-foreground mb-2" data-testid="featured-product-description">
                Revolutionary carbon crown design for maximum distance
              </div>
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-accent" data-testid="featured-product-price">
                  $549.99
                </span>
                <Button data-testid="button-add-featured">Add to Cart</Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 gap-3">
          {!products || products.length === 0 ? (
            <div className="col-span-2 text-center p-8" data-testid="empty-state-products">
              <i className="fas fa-shopping-bag text-4xl text-muted-foreground mb-4"></i>
              <h3 className="text-lg font-semibold text-foreground mb-2">No products available</h3>
              <p className="text-muted-foreground">Check back later for new golf equipment.</p>
            </div>
          ) : (
            products.map((product) => (
              <Card key={product.id} className="overflow-hidden" data-testid={`product-card-${product.id}`}>
                <img
                  src={product.imageUrl || "https://images.unsplash.com/photo-1593111774240-d529f12cf4bb?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=150"}
                  alt={product.name}
                  className="w-full h-32 object-cover"
                  data-testid={`product-image-${product.id}`}
                />
                <div className="p-3">
                  <h4 className="text-sm font-medium text-foreground mb-1" data-testid={`product-name-${product.id}`}>
                    {product.name}
                  </h4>
                  <div className="text-sm font-bold text-accent mb-2" data-testid={`product-price-${product.id}`}>
                    ${product.price}
                  </div>
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={!product.inStock}
                    data-testid={`button-add-${product.id}`}
                  >
                    {product.inStock ? "Quick Add" : "Out of Stock"}
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Subscription Upsell */}
        <div className="mt-6 bg-gradient-to-r from-primary to-accent rounded-lg p-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold mb-1">Pro Member Benefits</h3>
              <div className="text-sm opacity-90">15% off all Pro Shop items</div>
            </div>
            <Button
              className="bg-white text-primary hover:bg-white/90"
              data-testid="button-upgrade-membership"
            >
              Upgrade
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
