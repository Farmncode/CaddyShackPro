import { useState } from 'react';
import { ArrowLeft, Search, Filter, Star, ShoppingCart, Heart } from 'lucide-react';

export default function ProShop() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cart, setCart] = useState<number[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);

  const categories = [
    { id: 'all', name: 'All', emoji: '🏌️' },
    { id: 'clubs', name: 'Clubs', emoji: '🏌️‍♂️' },
    { id: 'balls', name: 'Balls', emoji: '⚪' },
    { id: 'apparel', name: 'Apparel', emoji: '👕' },
    { id: 'accessories', name: 'Accessories', emoji: '🧤' },
    { id: 'tech', name: 'Tech', emoji: '📱' }
  ];

  const [products] = useState([
    {
      id: 1,
      name: 'TaylorMade Stealth 2 Driver',
      price: 599,
      rating: 4.8,
      reviews: 127,
      image: '🏌️‍♂️',
      category: 'clubs',
      brand: 'TaylorMade',
      description: 'Advanced carbon face technology for maximum distance'
    },
    {
      id: 2,
      name: 'Titleist Pro V1 Golf Balls (Dozen)',
      price: 58,
      rating: 4.9,
      reviews: 234,
      image: '⚪',
      category: 'balls',
      brand: 'Titleist',
      description: 'Tour-level performance with exceptional control'
    },
    {
      id: 3,
      name: 'Nike Dri-FIT Golf Polo',
      price: 75,
      rating: 4.6,
      reviews: 89,
      image: '👕',
      category: 'apparel',
      brand: 'Nike',
      description: 'Moisture-wicking technology for all-day comfort'
    },
    {
      id: 4,
      name: 'Callaway Mavrik Irons (Set)',
      price: 899,
      rating: 4.7,
      reviews: 156,
      image: '⛳',
      category: 'clubs',
      brand: 'Callaway',
      description: 'AI-designed face for incredible ball speed'
    },
    {
      id: 5,
      name: 'Garmin Approach S62 GPS Watch',
      price: 499,
      rating: 4.5,
      reviews: 78,
      image: '⌚',
      category: 'tech',
      brand: 'Garmin',
      description: 'Premium GPS golf watch with color mapping'
    },
    {
      id: 6,
      name: 'FootJoy Pro SL Golf Shoes',
      price: 199,
      rating: 4.4,
      reviews: 112,
      image: '👟',
      category: 'apparel',
      brand: 'FootJoy',
      description: 'Spikeless design with superior traction'
    },
    {
      id: 7,
      name: 'Bridgestone Tour B XS Balls',
      price: 52,
      rating: 4.6,
      reviews: 95,
      image: '🟡',
      category: 'balls',
      brand: 'Bridgestone',
      description: 'Tour-proven performance for low handicappers'
    },
    {
      id: 8,
      name: 'Ping G425 Hybrid',
      price: 279,
      rating: 4.8,
      reviews: 143,
      image: '🏌️',
      category: 'clubs',
      brand: 'Ping',
      description: 'Maraging steel face for maximum ball speed'
    }
  ]);

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const addToCart = (productId: number) => {
    if (!cart.includes(productId)) {
      setCart([...cart, productId]);
    }
  };

  const toggleFavorite = (productId: number) => {
    if (favorites.includes(productId)) {
      setFavorites(favorites.filter(id => id !== productId));
    } else {
      setFavorites([...favorites, productId]);
    }
  };

  const getTotalPrice = () => {
    return cart.reduce((total, productId) => {
      const product = products.find(p => p.id === productId);
      return total + (product?.price || 0);
    }, 0);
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
              <ShoppingCart className="h-6 w-6 text-gray-700" />
              {cart.length > 0 && (
                <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {cart.length}
                </div>
              )}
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
                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl flex items-center justify-center text-3xl">
                  {product.image}
                </div>

                {/* Product Info */}
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm leading-tight">{product.name}</h3>
                      <p className="text-xs text-gray-500 mt-1">{product.brand}</p>
                    </div>
                    <button
                      onClick={() => toggleFavorite(product.id)}
                      className="p-1"
                      data-testid={`button-favorite-${product.id}`}
                    >
                      <Heart 
                        className={`h-5 w-5 ${
                          favorites.includes(product.id) ? 'text-red-500 fill-current' : 'text-gray-400'
                        }`}
                      />
                    </button>
                  </div>

                  <p className="text-xs text-gray-600 mb-2 leading-tight">{product.description}</p>

                  <div className="flex items-center space-x-2 mb-3">
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 text-yellow-500 fill-current" />
                      <span className="text-sm text-gray-600">{product.rating}</span>
                    </div>
                    <span className="text-xs text-gray-400">({product.reviews} reviews)</span>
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
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 p-4">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-gray-900">Cart Total:</span>
            <span className="text-xl font-bold text-green-600">${getTotalPrice()}</span>
          </div>
          <button 
            className="w-full btn-gradient py-3 text-lg font-bold"
            data-testid="button-checkout"
          >
            🛒 Checkout ({cart.length} items)
          </button>
        </div>
      )}
    </div>
  );
}