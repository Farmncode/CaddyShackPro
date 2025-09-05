import { Client } from '@googlemaps/google-maps-services-js';

interface GolfCourse {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  rating: number;
  reviews: number;
  priceRange: string;
  distance: number;
  holes: number;
  difficulty: string;
  amenities: string[];
  phone: string;
  website: string;
  image: string;
  description: string;
  availableToday: boolean;
  nextAvailableTime?: string;
  latitude: number;
  longitude: number;
}

interface Location {
  lat: number;
  lng: number;
}

export class GooglePlacesService {
  private client: Client;

  constructor() {
    this.client = new Client({});
  }

  async findNearbyGolfCourses(location: Location, radius: number = 25000): Promise<GolfCourse[]> {
    if (!process.env.GOOGLE_PLACES_API_KEY) {
      throw new Error('Google Places API key not configured');
    }

    try {
      // Search for golf courses using Places API
      const response = await this.client.placesNearby({
        params: {
          location: location,
          radius: radius,
          type: 'establishment',
          keyword: 'golf course',
          key: process.env.GOOGLE_PLACES_API_KEY,
        },
      });

      const places = response.data.results || [];
      const golfCourses: GolfCourse[] = [];

      for (const place of places.slice(0, 20)) {
        if (!place.place_id || !place.geometry?.location) continue;

        try {
          // Get detailed information for each golf course
          const detailsResponse = await this.client.placeDetails({
            params: {
              place_id: place.place_id,
              fields: [
                'name',
                'formatted_address',
                'rating',
                'user_ratings_total',
                'price_level',
                'opening_hours',
                'formatted_phone_number',
                'website',
                'photos',
                'geometry',
                'vicinity'
              ].join(','),
              key: process.env.GOOGLE_PLACES_API_KEY,
            },
          });

          const details = detailsResponse.data.result;
          if (!details) continue;

          // Calculate distance
          const distance = this.calculateDistance(
            location.lat, location.lng,
            place.geometry.location.lat, place.geometry.location.lng
          );

          // Determine price range based on price_level
          const priceRange = this.getPriceRange(details.price_level);
          
          // Extract city and state from address
          const addressParts = details.formatted_address?.split(', ') || [];
          const state = addressParts[addressParts.length - 2]?.split(' ')[0] || '';
          const city = addressParts[addressParts.length - 3] || place.vicinity || '';

          const golfCourse: GolfCourse = {
            id: place.place_id,
            name: details.name || place.name || 'Unknown Golf Course',
            address: details.formatted_address || '',
            city: city,
            state: state,
            rating: details.rating || 0,
            reviews: details.user_ratings_total || 0,
            priceRange: priceRange,
            distance: Math.round(distance * 10) / 10,
            holes: 18, // Default, could be enhanced with additional data
            difficulty: this.getDifficulty(details.rating || 0),
            amenities: this.getAmenities(),
            phone: details.formatted_phone_number || '',
            website: details.website || '',
            image: this.getGolfEmoji(),
            description: `${details.name} - ${city}, ${state}`,
            availableToday: Math.random() > 0.3, // Simulated availability
            nextAvailableTime: this.getRandomTeeTime(),
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng,
          };

          golfCourses.push(golfCourse);
        } catch (error) {
          console.error('Error fetching course details:', error);
          continue;
        }
      }

      // Sort by distance
      return golfCourses.sort((a, b) => a.distance - b.distance);

    } catch (error) {
      console.error('Google Places API Error:', error);
      throw new Error('Failed to search for golf courses');
    }
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 3959; // Earth's radius in miles
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI/180);
  }

  private getPriceRange(priceLevel?: number): string {
    switch (priceLevel) {
      case 0: return '$25-$50';
      case 1: return '$50-$100';
      case 2: return '$100-$200';
      case 3: return '$200-$400';
      case 4: return '$400+';
      default: return '$50-$150';
    }
  }

  private getDifficulty(rating: number): string {
    if (rating >= 4.5) return 'Championship';
    if (rating >= 4.0) return 'Advanced';
    if (rating >= 3.5) return 'Intermediate';
    return 'Beginner';
  }

  private getAmenities(): string[] {
    const allAmenities = [
      'Pro Shop',
      'Restaurant',
      'Driving Range',
      'Putting Green',
      'Cart Rental',
      'Club Rental',
      'Lessons Available',
      'Snack Bar',
      'Locker Room',
      'Practice Facility'
    ];
    // Return 3-5 random amenities
    const count = Math.floor(Math.random() * 3) + 3;
    return allAmenities.sort(() => 0.5 - Math.random()).slice(0, count);
  }

  private getGolfEmoji(): string {
    const emojis = ['🏌️‍♂️', '⛳', '🌲', '🌊', '🏞️', '⚡', '🌟', '🔥', '🏆', '💎'];
    return emojis[Math.floor(Math.random() * emojis.length)];
  }

  private getRandomTeeTime(): string {
    const times = [
      '7:00 AM', '7:30 AM', '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM',
      '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM',
      '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM', '3:00 PM'
    ];
    return times[Math.floor(Math.random() * times.length)];
  }

  // Get detailed course information for hole mapping
  async getCourseDetails(placeId: string): Promise<{ name: string; location: { lat: number; lng: number } } | null> {
    if (!process.env.GOOGLE_PLACES_API_KEY) {
      throw new Error('Google Places API key not configured');
    }

    try {
      const detailsResponse = await this.client.placeDetails({
        params: {
          place_id: placeId,
          fields: ['name', 'geometry'].join(','),
          key: process.env.GOOGLE_PLACES_API_KEY,
        },
      });

      const details = detailsResponse.data.result;
      if (!details || !details.geometry?.location) {
        return null;
      }

      return {
        name: details.name || 'Unknown Golf Course',
        location: {
          lat: details.geometry.location.lat,
          lng: details.geometry.location.lng
        }
      };
    } catch (error) {
      console.error('Error fetching course details:', error);
      return null;
    }
  }

  // Search for golf courses by text query
  async searchGolfCoursesByText(query: string): Promise<GolfCourse[]> {
    if (!process.env.GOOGLE_PLACES_API_KEY) {
      throw new Error('Google Places API key not configured');
    }

    try {
      const response = await this.client.textSearch({
        params: {
          query: query,
          type: 'establishment',
          key: process.env.GOOGLE_PLACES_API_KEY,
        },
      });

      const places = response.data.results || [];
      const golfCourses: GolfCourse[] = [];

      for (const place of places.slice(0, 20)) {
        if (!place.place_id || !place.geometry?.location) continue;

        try {
          const detailsResponse = await this.client.placeDetails({
            params: {
              place_id: place.place_id,
              fields: [
                'name',
                'formatted_address',
                'rating',
                'user_ratings_total',
                'price_level',
                'opening_hours',
                'formatted_phone_number',
                'website',
                'photos',
                'geometry',
                'vicinity'
              ].join(','),
              key: process.env.GOOGLE_PLACES_API_KEY,
            },
          });

          const details = detailsResponse.data.result;
          if (!details) continue;

          const addressParts = details.formatted_address?.split(', ') || [];
          const state = addressParts[addressParts.length - 2]?.split(' ')[0] || '';
          const city = addressParts[addressParts.length - 3] || place.vicinity || '';

          const golfCourse: GolfCourse = {
            id: place.place_id,
            name: details.name || place.name || 'Unknown Golf Course',
            address: details.formatted_address || '',
            city: city,
            state: state,
            rating: details.rating || 0,
            reviews: details.user_ratings_total || 0,
            priceRange: this.getPriceRange(details.price_level),
            distance: 0, // Text search doesn't provide distance
            holes: 18,
            difficulty: this.getDifficulty(details.rating || 0),
            amenities: this.getAmenities(),
            phone: details.formatted_phone_number || '',
            website: details.website || '',
            image: this.getGolfEmoji(),
            description: `${details.name} - ${city}, ${state}`,
            availableToday: Math.random() > 0.3,
            nextAvailableTime: this.getRandomTeeTime(),
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng,
          };

          golfCourses.push(golfCourse);
        } catch (error) {
          console.error('Error fetching course details:', error);
          continue;
        }
      }

      return golfCourses;
    } catch (error) {
      console.error('Google Places Text Search Error:', error);
      throw new Error('Failed to search for golf courses');
    }
  }
}