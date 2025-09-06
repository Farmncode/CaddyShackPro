import { useState } from 'react';
import { ArrowLeft, Search, Filter, Star, ShoppingCart, Heart, Minus, Plus } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  imageUrl?: string;
  category: string;
  brand: string;
}

interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  product: Product;
}

export default function ProShop() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showCartModal, setShowCartModal] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch products from backend
  const { data: products, isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    retry: false,
  });

  // Fetch cart items from backend
  const { data: cartItems, isLoading: cartLoading } = useQuery<CartItem[]>({
    queryKey: ["/api/cart"],
    retry: false,
  });

  const categories = [
    { id: 'all', name: 'All', emoji: '🏌️' },
    { id: 'clubs', name: 'Clubs', emoji: '🏌️‍♂️' },
    { id: 'balls', name: 'Balls', emoji: '⚪' },
    { id: 'apparel', name: 'Apparel', emoji: '👕' },
    { id: 'accessories', name: 'Accessories', emoji: '🧤' },
    { id: 'tech', name: 'Tech', emoji: '📱' }
  ];

  // Shopping cart mutations
  const addToCartMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity?: number }) => {
      await apiRequest("POST", "/api/cart", { productId, quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Added to Cart",
        description: "Item has been added to your cart.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Please Sign In",
          description: "You need to be logged in to add items to cart.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to add item to cart.",
        variant: "destructive",
      });
    },
  });

  const updateCartMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      await apiRequest("PUT", `/api/cart/${productId}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update cart item.",
        variant: "destructive",
      });
    },
  });

  const removeFromCartMutation = useMutation({
    mutationFn: async (productId: string) => {
      await apiRequest("DELETE", `/api/cart/${productId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Removed from Cart",
        description: "Item has been removed from your cart.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to remove item from cart.",
        variant: "destructive",
      });
    },
  });

  // Filter products based on search and category
  const filteredProducts = products?.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  }) || [];

  // Helper functions
  const getTotalPrice = () => {
    if (!cartItems) return 0;
    return cartItems.reduce((total, item) => {
      return total + (item.product.price * item.quantity);
    }, 0);
  };

  const getTotalItemsInCart = () => {
    if (!cartItems) return 0;
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };

  const addToCart = (productId: string, quantity = 1) => {
    addToCartMutation.mutate({ productId, quantity });
  };

  const updateCartItemQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCartMutation.mutate(productId);
    } else {
      updateCartMutation.mutate({ productId, quantity });
    }
  };

  const handlePurchase = async (product: any) => {
    try {
      // Create payment intent for the product
      const response = await fetch('/api/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          amount: product.price
        })
      });

      if (response.status === 401) {
        alert('Please log in to make a purchase');
        window.location.href = '/api/login';
        return;
      }

      if (response.ok) {
        const { clientSecret } = await response.json();
        
        // In a real app, you'd integrate with Stripe Elements here
        // For now, show a success message
        alert(`Payment processing initiated for ${product.name}! (Client Secret: ${clientSecret.slice(0, 20)}...)`);
        
        // Add to cart as confirmation
        addToCart(product.id);
      } else {
        const error = await response.json();
        alert(`Payment failed: ${error.message}`);
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      alert('Payment processing failed. Please try again.');
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Instagram-style Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => window.location.href = '/'}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <ArrowLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-xl font-bold text-gradient">CaddyShack Pro Shop</h1>
          </div>
          <div className="flex items-center space-x-2">
            <div className="relative">
              <button 
                onClick={() => setShowCartModal(true)}
                className="relative"
                data-testid="button-cart"
              >
                <ShoppingCart className="h-6 w-6 text-gray-700" />
                {getTotalItemsInCart() > 0 && (
                  <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {getTotalItemsInCart()}
                  </div>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="p-4">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search golf equipment..."
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            data-testid="input-search"
          />
        </div>

        {/* Categories */}
        <div className="flex space-x-2 overflow-x-auto hide-scrollbar mb-4">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl flex-shrink-0 transition-colors ${
                selectedCategory === category.id
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              data-testid={`category-${category.id}`}
            >
              <span>{category.emoji}</span>
              <span className="text-sm font-medium">{category.name}</span>
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <div className="space-y-4 pb-24">
          {filteredProducts.map((product) => (
            <div key={product.id} className="feed-card p-4">
              <div className="flex space-x-4">
                {/* Product Image */}
                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl flex items-center justify-center overflow-hidden">
                  <img 
                    src={product.imageUrl || `https://images.unsplash.com/photo-1593111774240-d529f12cf4bb?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80`}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Product Info */}
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm leading-tight">{product.name}</h3>
                      <p className="text-xs text-gray-500 mt-1">{product.brand}</p>
                    </div>
                    <button
                      onClick={() => addToCart(product.id)}
                      className="p-1 hover:bg-gray-100 rounded"
                      data-testid={`button-add-${product.id}`}
                    >
                      <ShoppingCart className="h-5 w-5 text-blue-600" />
                    </button>
                  </div>

                  <p className="text-xs text-gray-600 mb-2 leading-tight">{product.description}</p>

                  <div className="flex items-center space-x-2 mb-3">
                    <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">{product.category}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="text-lg font-bold text-green-600">
                      ${product.price}
                    </div>
                    <button
                      onClick={() => handlePurchase(product)}
                      className="px-4 py-2 rounded-xl text-sm font-medium transition-colors bg-gradient-to-r from-green-500 to-blue-600 text-white hover:from-green-600 hover:to-blue-700"
                      data-testid={`button-purchase-${product.id}`}
                    >
                      Buy Now ${product.price}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cart Summary - Fixed Bottom */}
      {getTotalItemsInCart() > 0 && (
        <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 p-4">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-gray-900">Cart Total:</span>
            <span className="text-xl font-bold text-green-600">${getTotalPrice()}</span>
          </div>
          <button 
            className="w-full btn-gradient py-3 text-lg font-bold"
            data-testid="button-checkout"
          >
            🛒 Checkout ({getTotalItemsInCart()} items)
          </button>
        </div>
      )}
    </div>
  );
}