import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";

interface GolfCourse {
  id: string;
  name: string;
  location: string;
  imageUrl?: string;
  rating: number;
  price: number;
}

interface TeeTimeBooking {
  id: string;
  bookingDate: string;
  timeSlot: string;
  playerCount: number;
  totalPrice: number;
  course?: GolfCourse;
}

const availableTimes = [
  "7:30 AM", "9:15 AM", "11:00 AM", "1:45 PM", "3:30 PM", "5:15 PM"
];

export default function TeeTimeBooking() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState("11:00 AM");
  const [selectedCourse, setSelectedCourse] = useState<GolfCourse | null>(null);
  const [playerCount, setPlayerCount] = useState(4);

  const { data: courses, isLoading: coursesLoading } = useQuery<GolfCourse[]>({
    queryKey: ["/api/courses"],
    retry: false,
  });

  const { data: bookings } = useQuery<TeeTimeBooking[]>({
    queryKey: ["/api/bookings"],
    retry: false,
  });

  const bookingMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/bookings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      toast({
        title: "Success",
        description: "Tee time booked successfully!",
      });
      setSelectedCourse(null);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to book tee time",
        variant: "destructive",
      });
    },
  });

  const handleConfirmBooking = () => {
    if (!selectedCourse) {
      toast({
        title: "Error",
        description: "Please select a golf course",
        variant: "destructive",
      });
      return;
    }

    bookingMutation.mutate({
      courseId: selectedCourse.id,
      bookingDate: new Date(`${selectedDate} ${selectedTime}`),
      timeSlot: selectedTime,
      playerCount,
      totalPrice: selectedCourse.price * playerCount,
    });
  };

  if (coursesLoading) {
    return (
      <div className="h-full overflow-y-auto hide-scrollbar pb-20 p-4">
        <h2 className="text-xl font-bold text-foreground mb-4">Book Tee Time</h2>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="p-4">
              <div className="flex">
                <div className="w-20 h-20 bg-muted rounded animate-pulse" />
                <div className="p-3 flex-1 space-y-2">
                  <div className="w-32 h-4 bg-muted rounded animate-pulse" />
                  <div className="w-24 h-3 bg-muted rounded animate-pulse" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="tee-time-booking">
      <div className="p-4">
        <h2 className="text-xl font-bold text-foreground mb-4">Book Tee Time</h2>

        {/* Date Selection */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-foreground mb-2">Select Date</label>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full"
            data-testid="input-date"
          />
        </div>

        {/* Available Times */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-3">Available Times</label>
          <div className="grid grid-cols-3 gap-2">
            {availableTimes.map((time) => (
              <Button
                key={time}
                variant={selectedTime === time ? "default" : "outline"}
                className="text-sm font-medium"
                onClick={() => setSelectedTime(time)}
                data-testid={`button-time-${time.replace(/[: ]/g, '-').toLowerCase()}`}
              >
                {time}
              </Button>
            ))}
          </div>
        </div>

        {/* Player Count */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-2">Number of Players</label>
          <Input
            type="number"
            min="1"
            max="4"
            value={playerCount}
            onChange={(e) => setPlayerCount(parseInt(e.target.value) || 1)}
            className="w-full"
            data-testid="input-player-count"
          />
        </div>

        {/* Course Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-3">Select Course</label>
          <div className="space-y-3">
            {!courses || courses.length === 0 ? (
              <div className="text-center p-6" data-testid="empty-state-courses">
                <i className="fas fa-golf-ball text-4xl text-muted-foreground mb-4"></i>
                <h3 className="text-lg font-semibold text-foreground mb-2">No courses available</h3>
                <p className="text-muted-foreground">Check back later for available courses.</p>
              </div>
            ) : (
              courses.map((course) => (
                <Card
                  key={course.id}
                  className={`cursor-pointer transition-colors ${
                    selectedCourse?.id === course.id ? "ring-2 ring-primary" : ""
                  }`}
                  onClick={() => setSelectedCourse(course)}
                  data-testid={`course-card-${course.id}`}
                >
                  <div className="flex">
                    <img
                      src={course.imageUrl || "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=150"}
                      alt={course.name}
                      className="w-20 h-20 object-cover rounded-l-lg"
                      data-testid={`course-image-${course.id}`}
                    />
                    <div className="p-3 flex-1">
                      <div className="font-medium text-foreground" data-testid={`course-name-${course.id}`}>
                        {course.name}
                      </div>
                      <div className="text-sm text-muted-foreground" data-testid={`course-location-${course.id}`}>
                        {course.location}
                      </div>
                      <div className="flex items-center mt-1">
                        <div className="flex items-center text-xs text-accent">
                          <i className="fas fa-star"></i>
                          <span className="ml-1" data-testid={`course-rating-${course.id}`}>
                            {course.rating}
                          </span>
                        </div>
                        <span className="ml-3 text-sm font-semibold text-accent" data-testid={`course-price-${course.id}`}>
                          ${course.price}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Booking Summary */}
        {selectedCourse && (
          <Card className="p-4 mb-4 bg-muted" data-testid="booking-summary">
            <h3 className="font-medium text-foreground mb-3">Booking Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Course:</span>
                <span className="text-foreground" data-testid="summary-course">
                  {selectedCourse.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date:</span>
                <span className="text-foreground" data-testid="summary-date">
                  {new Date(selectedDate).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Time:</span>
                <span className="text-foreground" data-testid="summary-time">
                  {selectedTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Players:</span>
                <span className="text-foreground" data-testid="summary-players">
                  {playerCount}
                </span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className="text-foreground">Total:</span>
                <span className="text-accent" data-testid="summary-total">
                  ${selectedCourse.price * playerCount}
                </span>
              </div>
            </div>
          </Card>
        )}

        <Button
          onClick={handleConfirmBooking}
          disabled={!selectedCourse || bookingMutation.isPending}
          className="w-full"
          data-testid="button-confirm-booking"
        >
          {bookingMutation.isPending ? "Booking..." : "Confirm Booking"}
        </Button>

        {/* Recent Bookings */}
        {bookings && bookings.length > 0 && (
          <div className="mt-8">
            <h3 className="font-semibold text-foreground mb-3">Recent Bookings</h3>
            <div className="space-y-3">
              {bookings.slice(0, 3).map((booking) => (
                <Card key={booking.id} className="p-3" data-testid={`booking-${booking.id}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium text-foreground">
                        {booking.course?.name || "Golf Course"}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(booking.bookingDate).toLocaleDateString()} at {booking.timeSlot}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-accent">
                        ${booking.totalPrice}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {booking.playerCount} players
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
