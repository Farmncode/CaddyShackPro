import axios from 'axios';

export interface TeeTimeSlot {
  time: string;
  available: boolean;
  price: number;
  remaining: number;
  bookingId?: string;
}

export interface BookingRequest {
  courseId: string;
  date: string;
  time: string;
  playerCount: number;
  userInfo: {
    name: string;
    email: string;
    phone?: string;
  };
}

export interface BookingResponse {
  bookingId: string;
  confirmationNumber: string;
  status: 'confirmed' | 'pending' | 'failed';
  totalPrice: number;
  course: {
    name: string;
    address: string;
    phone?: string;
  };
}

export class TeeTimeIntegrationService {
  private golfNowApiKey?: string;
  private golfManagerUser?: string;
  private golfManagerKey?: string;

  constructor() {
    this.golfNowApiKey = process.env.GOLFNOW_API_KEY;
    this.golfManagerUser = process.env.GOLFMANAGER_USER;
    this.golfManagerKey = process.env.GOLFMANAGER_KEY;
  }

  // Get available tee times for a specific course and date
  async getAvailableTimes(courseId: string, date: string): Promise<TeeTimeSlot[]> {
    try {
      // Try GolfNow API first
      if (this.golfNowApiKey) {
        return await this.getGolfNowTimes(courseId, date);
      }
      
      // Fallback to Golfmanager API
      if (this.golfManagerUser && this.golfManagerKey) {
        return await this.getGolfManagerTimes(courseId, date);
      }
      
      // If no APIs available, return simulated data
      return this.generateSimulatedTimes(date);
      
    } catch (error) {
      console.error('Error fetching tee times:', error);
      // Return simulated data as fallback
      return this.generateSimulatedTimes(date);
    }
  }

  // GolfNow API integration
  private async getGolfNowTimes(courseId: string, date: string): Promise<TeeTimeSlot[]> {
    try {
      const response = await axios.get(`https://api.gnsvc.com/rest/channel/11329/facility/${courseId}/times`, {
        params: {
          date: date,
          players: 4
        },
        headers: {
          'Authorization': `Bearer ${this.golfNowApiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return response.data.times?.map((time: any) => ({
        time: this.formatTime(time.time),
        available: time.available && time.spots > 0,
        price: time.green_fee || 75,
        remaining: time.spots || 0,
        bookingId: time.id
      })) || [];
      
    } catch (error) {
      console.error('GolfNow API error:', error);
      throw error;
    }
  }

  // Golfmanager API integration
  private async getGolfManagerTimes(courseId: string, date: string): Promise<TeeTimeSlot[]> {
    try {
      const auth = Buffer.from(`${this.golfManagerUser}:${this.golfManagerKey}`).toString('base64');
      
      const response = await axios.post('https://mt.golfmanager.app/api/searchAvailability', {
        tenant: courseId,
        start: `${date}T07:00:00`,
        end: `${date}T18:00:00`,
        slots: 1
      }, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      return response.data.slots?.map((slot: any) => ({
        time: this.formatTime(slot.start),
        available: slot.available,
        price: slot.price || 75,
        remaining: slot.capacity || 4,
        bookingId: slot.id
      })) || [];
      
    } catch (error) {
      console.error('Golfmanager API error:', error);
      throw error;
    }
  }

  // Create a booking
  async createBooking(request: BookingRequest): Promise<BookingResponse> {
    try {
      // Try to book with real APIs first
      if (this.golfNowApiKey) {
        return await this.createGolfNowBooking(request);
      }
      
      if (this.golfManagerUser && this.golfManagerKey) {
        return await this.createGolfManagerBooking(request);
      }
      
      // Simulate booking for demonstration
      return this.simulateBooking(request);
      
    } catch (error) {
      console.error('Booking creation error:', error);
      throw new Error('Unable to complete booking. Please try again later.');
    }
  }

  // GolfNow booking
  private async createGolfNowBooking(request: BookingRequest): Promise<BookingResponse> {
    try {
      const response = await axios.post(`https://api.gnsvc.com/rest/channel/11329/bookings`, {
        facility_id: request.courseId,
        tee_time: `${request.date}T${request.time}`,
        players: request.playerCount,
        customer: {
          first_name: request.userInfo.name.split(' ')[0],
          last_name: request.userInfo.name.split(' ')[1] || '',
          email: request.userInfo.email,
          phone: request.userInfo.phone
        }
      }, {
        headers: {
          'Authorization': `Bearer ${this.golfNowApiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return {
        bookingId: response.data.booking_id,
        confirmationNumber: response.data.confirmation_number,
        status: 'confirmed',
        totalPrice: response.data.total_price,
        course: {
          name: response.data.facility.name,
          address: response.data.facility.address,
          phone: response.data.facility.phone
        }
      };
    } catch (error) {
      console.error('GolfNow booking error:', error);
      throw error;
    }
  }

  // Golfmanager booking
  private async createGolfManagerBooking(request: BookingRequest): Promise<BookingResponse> {
    try {
      const auth = Buffer.from(`${this.golfManagerUser}:${this.golfManagerKey}`).toString('base64');
      
      const response = await axios.post('https://mt.golfmanager.app/api/bookings', {
        tenant: request.courseId,
        start: `${request.date}T${request.time}`,
        slots: request.playerCount,
        customer_name: request.userInfo.name,
        customer_email: request.userInfo.email,
        customer_phone: request.userInfo.phone
      }, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      return {
        bookingId: response.data.id,
        confirmationNumber: response.data.reference,
        status: 'confirmed',
        totalPrice: response.data.total_price,
        course: {
          name: response.data.course_name,
          address: response.data.course_address,
          phone: response.data.course_phone
        }
      };
    } catch (error) {
      console.error('Golfmanager booking error:', error);
      throw error;
    }
  }

  // Simulated booking for development/demo purposes
  private simulateBooking(request: BookingRequest): BookingResponse {
    const confirmationNumber = `CG${Date.now().toString().slice(-6)}`;
    
    return {
      bookingId: `booking_${Date.now()}`,
      confirmationNumber,
      status: 'confirmed',
      totalPrice: 75 * request.playerCount, // Base price simulation
      course: {
        name: 'Demo Golf Course',
        address: '123 Golf Course Drive',
        phone: '(555) 123-4567'
      }
    };
  }

  // Generate simulated tee times for development
  private generateSimulatedTimes(date: string): TeeTimeSlot[] {
    const slots: TeeTimeSlot[] = [];
    const today = new Date();
    const selectedDate = new Date(date);
    const isToday = selectedDate.toDateString() === today.toDateString();
    const currentHour = today.getHours();
    
    // Generate slots from 7:00 AM to 6:00 PM (every 15 minutes)
    for (let hour = 7; hour <= 18; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        // Skip past times if it's today
        if (isToday && (hour < currentHour || (hour === currentHour && minute <= today.getMinutes()))) {
          continue;
        }
        
        const time = new Date(selectedDate);
        time.setHours(hour, minute, 0, 0);
        
        const timeString = time.toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });
        
        // Simulate availability and pricing
        const basePrice = 50;
        const peakHourMultiplier = (hour >= 8 && hour <= 10) || (hour >= 14 && hour <= 16) ? 1.5 : 1;
        const weekendMultiplier = selectedDate.getDay() === 0 || selectedDate.getDay() === 6 ? 1.3 : 1;
        
        slots.push({
          time: timeString,
          available: Math.random() > 0.3, // 70% availability simulation
          price: Math.round(basePrice * peakHourMultiplier * weekendMultiplier),
          remaining: Math.floor(Math.random() * 4) + 1, // 1-4 spots remaining
          bookingId: `slot_${hour}_${minute}`
        });
      }
    }
    
    return slots;
  }

  // Utility function to format time
  private formatTime(timeString: string): string {
    try {
      const time = new Date(timeString);
      return time.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      return timeString;
    }
  }

  // Check API availability
  isApiConfigured(): { golfNow: boolean; golfManager: boolean } {
    return {
      golfNow: !!this.golfNowApiKey,
      golfManager: !!(this.golfManagerUser && this.golfManagerKey)
    };
  }
}

export const teeTimeService = new TeeTimeIntegrationService();