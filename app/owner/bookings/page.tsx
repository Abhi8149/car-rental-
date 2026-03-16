"use client";

import { useState, useEffect } from "react";
import { Calendar, MapPin, Phone, User, Car, IndianRupee, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingCardSkeleton } from "@/components/loading-skeleton";
import { EmptyState } from "@/components/empty-state";
import { formatDate, formatCurrency, getStatusColor } from "@/lib/helpers";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Booking {
  _id: string;
  customerId: {
    _id: string;
    name: string;
    phone: string;
  };
  carId: {
    _id: string;
    carName: string;
    carModel: string;
    photos: string[];
    pricePerKm: number;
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
  additionalNote?: string;
  status: "pending" | "confirmed" | "rejected" | "completed";
  createdAt: string;
}

export default function OwnerBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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

  const updateBookingStatus = async (bookingId: string, status: "confirmed" | "rejected") => {
    setUpdatingId(bookingId);
    
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) throw new Error("Failed to update");

      setBookings(prev =>
        prev.map(booking =>
          booking._id === bookingId ? { ...booking, status } : booking
        )
      );

      toast.success(`Booking ${status === "confirmed" ? "accepted" : "rejected"}`);
    } catch (error) {
      toast.error("Failed to update booking");
    } finally {
      setUpdatingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-foreground mb-6">Booking Requests</h1>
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
      <h1 className="text-2xl font-bold text-foreground mb-6">Booking Requests</h1>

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
              ? "You haven't received any booking requests yet. Share your listings to attract customers."
              : `No ${filter} bookings found.`
          }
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
                        {booking.carId?.carModel}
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

                  {/* Customer Info */}
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                    <div className="flex items-center gap-1.5 text-foreground">
                      <User className="w-4 h-4 text-muted-foreground" />
                      {booking.customerId?.name}
                    </div>
                    <a
                      href={`tel:${booking.customerId?.phone}`}
                      className="flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Phone className="w-4 h-4" />
                      {booking.customerId?.phone}
                    </a>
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

                  {/* Dates & Budget */}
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
                    {booking.customerBudget && (
                      <div className="flex items-center gap-1.5">
                        <IndianRupee className="w-4 h-4 text-muted-foreground" />
                        <span className="text-foreground">
                          Budget: {formatCurrency(booking.customerBudget)}
                        </span>
                      </div>
                    )}
                  </div>

                  {booking.additionalNote && (
                    <p className="text-sm text-muted-foreground bg-secondary/50 p-2 rounded">
                      Note: {booking.additionalNote}
                    </p>
                  )}

                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    Requested {formatDate(booking.createdAt)}
                  </div>

                  {/* Action Buttons */}
                  {booking.status === "pending" && (
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        onClick={() => updateBookingStatus(booking._id, "confirmed")}
                        disabled={updatingId === booking._id}
                      >
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateBookingStatus(booking._id, "rejected")}
                        disabled={updatingId === booking._id}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
