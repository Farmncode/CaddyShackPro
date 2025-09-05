import { Client } from '@googlemaps/google-maps-services-js';

const client = new Client({});

export interface GooglePlacesCourse {
  place_id: string;
  name: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  rating?: number;
  price_level?: number;
  business_status: string;
  types: string[];
  photos?: Array<{
    photo_reference: string;
    width: number;
    height: number;
  }>;
  vicinity?: string;
  opening_hours?: {
    open_now: boolean;
  };
  formatted_phone_number?: string;
  website?: string;
}

export interface PlaceDetails {
  place_id: string;
  name: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  rating?: number;
  user_ratings_total?: number;
  price_level?: number;
  business_status: string;
  formatted_phone_number?: string;
  website?: string;
  opening_hours?: {
    open_now: boolean;
    weekday_text: string[];
  };
  photos?: Array<{
    photo_reference: string;
    width: number;
    height: number;
  }>;
  reviews?: Array<{
    rating: number;
    text: string;
    time: number;
    author_name: string;
  }>;
  types: string[];
}

export class GooglePlacesService {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.GOOGLE_PLACES_API_KEY!;
    if (!this.apiKey) {
      throw new Error('GOOGLE_PLACES_API_KEY environment variable is required');
    }
  }

  async findGolfCoursesNearby(latitude: number, longitude: number, radius: number = 25000): Promise<GooglePlacesCourse[]> {
    try {
      console.log(`Searching for golf courses near ${latitude}, ${longitude} within ${radius}m`);
      
      const response = await client.placesNearby({
        params: {
          location: { lat: latitude, lng: longitude },
          radius: radius,
          keyword: 'golf course',
          type: 'establishment',
          key: this.apiKey,
        },
      });

      if (response.data.status !== 'OK') {
        console.error('Google Places API error:', response.data.status, response.data.error_message);
        return [];
      }

      console.log(`Found ${response.data.results.length} golf courses`);
      return response.data.results.filter(place => 
        place.business_status === 'OPERATIONAL' &&
        (place.types.includes('golf_course') || 
         place.name.toLowerCase().includes('golf') ||
         place.name.toLowerCase().includes('country club'))
      );
    } catch (error) {
      console.error('Error fetching golf courses from Google Places:', error);
      return [];
    }
  }

  async getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
    try {
      const response = await client.placeDetails({
        params: {
          place_id: placeId,
          fields: [
            'place_id',
            'name', 
            'formatted_address',
            'geometry',
            'rating',
            'user_ratings_total',
            'price_level',
            'business_status',
            'formatted_phone_number',
            'website',
            'opening_hours',
            'photos',
            'reviews',
            'types'
          ],
          key: this.apiKey,
        },
      });

      if (response.data.status !== 'OK') {
        console.error('Google Places Details API error:', response.data.status);
        return null;
      }

      return response.data.result as PlaceDetails;
    } catch (error) {
      console.error('Error fetching place details:', error);
      return null;
    }
  }

  getPhotoUrl(photoReference: string, maxWidth: number = 400): string {
    return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${this.apiKey}`;
  }

  async searchGolfCoursesByText(query: string): Promise<GooglePlacesCourse[]> {
    try {
      console.log(`Text searching for golf courses: ${query}`);
      
      const response = await client.textSearch({
        params: {
          query: query,
          type: 'golf_course',
          key: this.apiKey,
        },
      });

      if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
        console.error('Google Places Text Search API error:', response.data.status);
        return [];
      }

      console.log(`Found ${response.data.results.length} golf courses from text search`);
      return response.data.results.filter(place => 
        place.business_status === 'OPERATIONAL' &&
        (place.types.includes('golf_course') || 
         place.name.toLowerCase().includes('golf') ||
         place.name.toLowerCase().includes('country club'))
      );
    } catch (error) {
      console.error('Error searching golf courses by text:', error);
      return [];
    }
  }

  // Method to get course details for GPS mapping
  async getCourseDetails(placeId: string): Promise<any> {
    try {
      const details = await this.getPlaceDetails(placeId);
      if (!details) return null;

      return {
        id: placeId,
        name: details.name,
        address: details.formatted_address,
        location: {
          lat: details.geometry.location.lat,
          lng: details.geometry.location.lng
        },
        rating: details.rating || 0,
        phone: details.formatted_phone_number,
        website: details.website,
        openingHours: details.opening_hours,
        photoUrl: details.photos?.[0] ? this.getPhotoUrl(details.photos[0].photo_reference, 800) : null
      };
    } catch (error) {
      console.error('Error fetching course details:', error);
      throw error;
    }
  }

  // Enhanced method for GPS caddy integration
  async findNearbyGolfCourses(location: { lat: number; lng: number }, radius: number = 25000) {
    const courses = await this.findGolfCoursesNearby(location.lat, location.lng, radius);
    return courses.map(course => this.transformToGolfCourse(course));
  }

  // Convert Google Places data to our golf course schema
  transformToGolfCourse(place: GooglePlacesCourse, details?: PlaceDetails) {
    const courseData = details || place;
    
    // Estimate price based on Google's price_level (0-4 scale)
    let estimatedPrice = 75; // Default price
    if (courseData.price_level !== undefined) {
      const priceMap = { 0: 25, 1: 45, 2: 75, 3: 120, 4: 200 };
      estimatedPrice = priceMap[courseData.price_level as keyof typeof priceMap] || 75;
    }

    // Determine course type based on name and types
    let courseType = 'public';
    if (place.name.toLowerCase().includes('country club') || 
        place.name.toLowerCase().includes('private')) {
      courseType = 'private';
    }

    // Determine difficulty based on rating and price
    let difficulty = 'medium';
    if (courseData.rating && courseData.rating >= 4.5) {
      difficulty = courseData.price_level && courseData.price_level >= 3 ? 'championship' : 'hard';
    } else if (courseData.price_level && courseData.price_level <= 1) {
      difficulty = 'easy';
    }

    // Basic amenities based on course type and price level
    const amenities = ['pro_shop'];
    if (courseData.price_level && courseData.price_level >= 2) {
      amenities.push('restaurant', 'cart_rental', 'practice_range');
    }
    if (courseData.price_level && courseData.price_level >= 3) {
      amenities.push('club_rental', 'putting_green', 'locker_room');
    }

    // Extract city and state from address
    const addressParts = place.formatted_address?.split(', ') || [];
    let city = '';
    let state = '';
    let zipCode = '';
    
    if (addressParts.length >= 3) {
      city = addressParts[addressParts.length - 3] || '';
      const stateZip = addressParts[addressParts.length - 2] || '';
      const stateZipMatch = stateZip.match(/^([A-Z]{2})\s*(\d{5}(-\d{4})?)?$/);
      if (stateZipMatch) {
        state = stateZipMatch[1];
        zipCode = stateZipMatch[2] || '';
      }
    }

    return {
      id: place.place_id,
      name: place.name || 'Golf Course',
      location: place.formatted_address || 'Location unavailable',
      city,
      state,
      zipCode,
      latitude: place.geometry?.location?.lat || 0,
      longitude: place.geometry?.location?.lng || 0,
      imageUrl: place.photos?.[0] ? this.getPhotoUrl(place.photos[0].photo_reference) : null,
      rating: courseData.rating || 4.0,
      price: estimatedPrice,
      holes: 18, // Default, could be enhanced with additional data sources
      difficulty,
      phoneNumber: details?.formatted_phone_number || null,
      website: details?.website || null,
      amenities,
      courseType,
      driveTimeMinutes: null, // Could be calculated with Google Directions API
      isOpen: courseData.business_status === 'OPERATIONAL' && 
              (details?.opening_hours?.open_now !== false),
      createdAt: new Date(),
    };
  }
}

export const googlePlacesService = new GooglePlacesService();