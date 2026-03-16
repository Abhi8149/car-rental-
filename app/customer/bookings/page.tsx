"use client";

import { useState, useEffect } from "react";
import { Calendar, MapPin, Phone, Car, CreditCard, Star, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { BookingCardSkeleton } from "@/components/loading-skeleton";
import { EmptyState } from "@/components/empty-state";
import { StarRating } from "@/components/star-rating";
import { formatDate, formatCurrency, getStatusColor } from "@/lib/helpers";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Booking {
  _id: string;
  carId: {
    _id: string;
    carName: string;
    carModel: string;
    photos: string[];
    pricePerKm: number;
  };
  ownerId: {
    _id: string;
    name: string;
    phone: string;
    address?: string;
  };
  pickupLocation: {
    address: string;
  };
  dropLocation: {
    address: string;
  };
  numberOfCars: number;
  fromDate: string;
  toDate: string;
  customerBudget?: number;
  status: "pending" | "confirmed" | "rejected" | "completed";
  createdAt: string;
  hasReview?: boolean;
}

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [reviewModal, setReviewModal] = useState<{
    open: boolean;
    bookingId: string;
    carId: string;
    carName: string;
  } | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    fetchBookings();
  }, [filter]);

  const fetchBookings = async () => {
    try {
      const res = await fetch(`/api/bookings?status=${filter}`);
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Failed to fetch bookings");
    } finally {
      setIsLoading(false);
    }
  };

  const canLeaveReview = (booking: Booking) => {
    // Allow review as soon as booking is confirmed, no need to wait for trip end
    if (booking.status !== "confirmed") return false;
    if (booking.hasReview) return false;
    return true;
  };

  const openReviewModal = (booking: Booking) => {
    setReviewModal({
      open: true,
      bookingId: booking._id,
      carId: booking.carId._id,
      carName: booking.carId.carName,
    });
    setRating(0);
    setComment("");
  };

  const submitReview = async () => {
    if (!reviewModal || rating === 0) {
      toast.error("Please select a rating");
      return;
    }

    setIsSubmittingReview(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId: reviewModal.carId,
          bookingId: reviewModal.bookingId,
          rating,
          comment: comment || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to submit review");
      }

      toast.success("Review submitted successfully!");
      setReviewModal(null);
      fetchBookings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit review");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-foreground mb-6">My Bookings</h1>
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-foreground mb-6">My Bookings</h1>

      <Tabs value={filter} onValueChange={setFilter} className="mb-6">
        <TabsList className="grid grid-cols-4 w-full max-w-md">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="confirmed">Confirmed</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>
      </Tabs>

      {bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings found"
          description={
            filter === "all"
              ? "You haven't made any bookings yet. Browse nearby owners to find your perfect car."
              : `No ${filter} bookings found.`
          }
          actionLabel="Find Cars"
          actionHref="/customer/dashboard"
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <Card key={booking._id} className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                {/* Car Image */}
                <div className="w-full md:w-32 h-24 rounded-lg overflow-hidden bg-secondary shrink-0">
                  {booking.carId?.photos?.[0] ? (
                    <img
                      src={booking.carId.photos[0]}
                      alt={booking.carId.carName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Car className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                </div>

                {/* Booking Details */}
                <div className="flex-1 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {booking.carId?.carName || "Car"}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {booking.carId?.carModel} - {formatCurrency(booking.carId?.pricePerKm || 0)}/km
                      </p>
                    </div>
                    <span
                      className={cn(
                        "px-2 py-1 rounded-full text-xs font-medium capitalize",
                        getStatusColor(booking.status)
                      )}
                    >
                      {booking.status}
                    </span>
                  </div>

                  {/* Locations */}
                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">
                        From: <span className="text-foreground">{booking.pickupLocation?.address}</span>
                      </span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">
                        To: <span className="text-foreground">{booking.dropLocation?.address}</span>
                      </span>
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span className="text-foreground">
                        {formatDate(booking.fromDate)} - {formatDate(booking.toDate)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Car className="w-4 h-4 text-muted-foreground" />
                      <span className="text-foreground">{booking.numberOfCars} car(s)</span>
                    </div>
                  </div>

                  {/* Confirmed Booking - Show owner contact */}
                  {booking.status === "confirmed" && (
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 space-y-2">
                      <p className="text-sm font-medium text-green-800 dark:text-green-200">
                        Booking Confirmed! Contact the owner to arrange pickup.
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        <span className="text-foreground font-medium">{booking.ownerId?.name}</span>
                        <a
                          href={`tel:${booking.ownerId?.phone}`}
                          className="flex items-center gap-1 text-primary hover:underline"
                        >
                          <Phone className="w-4 h-4" />
                          {booking.ownerId?.phone}
                        </a>
                      </div>
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <CreditCard className="w-4 h-4" />
                        Payment: Cash on Delivery
                      </div>
                    </div>
                  )}

                  {/* Leave Review Button / Already Reviewed Badge */}
                  {booking.status === "confirmed" && booking.hasReview ? (
                    <div className="flex items-center gap-1.5 mt-2 text-sm text-green-600 dark:text-green-400">
                      <MessageSquare className="w-4 h-4" />
                      Reviewed
                    </div>
                  ) : canLeaveReview(booking) ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openReviewModal(booking)}
                      className="mt-2"
                    >
                      <Star className="w-4 h-4 mr-1" />
                      Leave a Review
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Review Modal */}
      <Dialog
        open={reviewModal?.open || false}
        onOpenChange={(open) => !open && setReviewModal(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review {reviewModal?.carName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm text-muted-foreground">How was your experience?</p>
              <StarRating
                rating={rating}
                size="lg"
                interactive
                onRatingChange={setRating}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Comment (Optional)
              </label>
              <Textarea
                placeholder="Share your experience..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                className="mt-2"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewModal(null)}>
              Cancel
            </Button>
            <Button onClick={submitReview} disabled={isSubmittingReview || rating === 0}>
              {isSubmittingReview ? "Submitting..." : "Submit Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
