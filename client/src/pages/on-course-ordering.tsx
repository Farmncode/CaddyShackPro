import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Minus, ShoppingCart, MapPin, Clock, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface CourseProduct {
  id: string;
  name: string;
  description: string;
  price: string;
  category: string;
  subcategory: string;
  imageUrl?: string;
  isAvailable: boolean;
  preparationTime: number;
  isAlcoholic: boolean;
  tags: string[];
}

interface CartItem {
  product: CourseProduct;
  quantity: number;
}

interface LocationData {
  latitude: number;
  longitude: number;
  locationName: string;
}

export default function OnCourseOrdering() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Mock course ID - in real app this would come from current course context
  const courseId = "example-course-id";
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("food");

  // Get user's GPS location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            locationName: "Current Location" // Could enhance with reverse geocoding
          });
        },
        (error) => {
          console.error("Error getting location:", error);
          toast({
            title: "Location Error",
            description: "Unable to get your GPS location. Please enable location services.",
            variant: "destructive",
          });
        }
      );
    }
  }, [toast]);

  // Fetch course products
  const { data: productsResponse, isLoading: productsLoading } = useQuery({
    queryKey: [`/api/course/${courseId}/products`, selectedCategory],
    queryFn: () => apiRequest("GET", `/api/course/${courseId}/products?category=${selectedCategory}`),
  });

  // Place order mutation
  const placeOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      return apiRequest("POST", "/api/orders", orderData);
    },
    onSuccess: () => {
      toast({
        title: "Order Placed! 🎉",
        description: "Your order has been sent to the golf course. They'll deliver it to your location!",
      });
      setCart([]);
      queryClient.invalidateQueries({ queryKey: ["/api/user/orders"] });
    },
    onError: (error: any) => {
      toast({
        title: "Order Failed",
        description: error.message || "Failed to place order. Please try again.",
        variant: "destructive",
      });
    },
  });

  const addToCart = (product: CourseProduct) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === productId);
      if (existing && existing.quantity > 1) {
        return prev.map(item =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        );
      }
      return prev.filter(item => item.product.id !== productId);
    });
  };

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + (parseFloat(item.product.price) * item.quantity), 0);
  };

  const getCartItemCount = () => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  const handlePlaceOrder = () => {
    if (!location) {
      toast({
        title: "Location Required",
        description: "Please enable GPS location to place an order.",
        variant: "destructive",
      });
      return;
    }

    if (cart.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to your cart before placing an order.",
        variant: "destructive",
      });
      return;
    }

    const orderData = {
      courseId,
      deliveryLatitude: location.latitude,
      deliveryLongitude: location.longitude,
      deliveryLocationName: location.locationName,
      subtotal: getCartTotal(),
      totalAmount: getCartTotal() * 1.08, // Add 8% tax
      tax: getCartTotal() * 0.08,
      deliveryInstructions: `Deliver to GPS location: ${location.latitude}, ${location.longitude}`,
      items: cart.map(item => ({
        productId: item.product.id,
        quantity: item.quantity,
        unitPrice: parseFloat(item.product.price),
        totalPrice: parseFloat(item.product.price) * item.quantity,
      })),
    };

    placeOrderMutation.mutate(orderData);
  };

  const categories = [
    { id: "food", name: "Food", icon: "🍕" },
    { id: "beverage", name: "Beverages", icon: "🥤" },
    { id: "golf_equipment", name: "Golf", icon: "⛳" },
    { id: "accessories", name: "Accessories", icon: "🧢" },
  ];

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-3xl font-bold mb-4">Please Log In</h1>
        <p>You need to be logged in to place orders on the course.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">On-Course Ordering</h1>
          <p className="text-muted-foreground">Order food, drinks, and golf essentials delivered anywhere on the course</p>
        </div>
        
        {/* Location Status */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4" />
          {location ? "GPS Location Active" : "Getting location..."}
        </div>
      </div>

      {/* Category Tabs */}
      <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-6">
        <TabsList className="grid w-full grid-cols-4">
          {categories.map((category) => (
            <TabsTrigger key={category.id} value={category.id} className="flex items-center gap-2">
              <span>{category.icon}</span>
              {category.name}
            </TabsTrigger>
          ))}
        </TabsList>

        {categories.map((category) => (
          <TabsContent key={category.id} value={category.id}>
            {productsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="h-4 bg-muted rounded w-3/4"></div>
                      <div className="h-3 bg-muted rounded w-1/2"></div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-16 bg-muted rounded mb-4"></div>
                      <div className="h-8 bg-muted rounded"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(productsResponse as CourseProduct[] || []).map((product: CourseProduct) => (
                  <Card key={product.id} className="relative">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg">{product.name}</CardTitle>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-lg font-bold text-primary">${product.price}</span>
                          {product.isAlcoholic && (
                            <Badge variant="secondary" className="text-xs">21+</Badge>
                          )}
                        </div>
                      </div>
                      <CardDescription className="line-clamp-2">{product.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-2 mb-4">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">{product.preparationTime} min</span>
                        {product.tags.map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                        ))}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeFromCart(product.id)}
                          disabled={!cart.find(item => item.product.id === product.id)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        
                        <span className="min-w-[2rem] text-center font-medium">
                          {cart.find(item => item.product.id === product.id)?.quantity || 0}
                        </span>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => addToCart(product)}
                          disabled={!product.isAvailable}
                          data-testid={`button-add-${product.id}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Shopping Cart */}
      {cart.length > 0 && (
        <Card className="fixed bottom-4 right-4 w-80 shadow-lg border-2 border-primary">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Cart ({getCartItemCount()} items)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="max-h-40 overflow-y-auto space-y-1">
              {cart.map((item) => (
                <div key={item.product.id} className="flex justify-between items-center text-sm">
                  <span className="flex-1 truncate">{item.product.name} x{item.quantity}</span>
                  <span className="font-medium">${(parseFloat(item.product.price) * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            
            <div className="border-t pt-2 space-y-1">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span>${getCartTotal().toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Tax (8%):</span>
                <span>${(getCartTotal() * 0.08).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Total:</span>
                <span>${(getCartTotal() * 1.08).toFixed(2)}</span>
              </div>
            </div>
            
            <Button
              className="w-full"
              onClick={handlePlaceOrder}
              disabled={placeOrderMutation.isPending || !location}
              data-testid="button-place-order"
            >
              {placeOrderMutation.isPending ? (
                "Placing Order..."
              ) : (
                <>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Place Order
                </>
              )}
            </Button>
            
            {!location && (
              <p className="text-xs text-muted-foreground text-center">
                Waiting for GPS location...
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}