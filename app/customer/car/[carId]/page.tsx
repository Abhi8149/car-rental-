"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { ArrowLeft, Snowflake, Car, Phone, MapPin, ChevronLeft, ChevronRight, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StarRating } from "@/components/star-rating";
import { EmptyState } from "@/components/empty-state";
import { formatCurrency, formatDate } from "@/lib/helpers";
import { toast } from "sonner";

interface Owner {
  _id: string;
  name: string;
  phone: string;
  address?: string;
  shopImage?: string;
}

interface Car {
  _id: string;
  ownerId: Owner;
  carName: string;
  carModel: string;
  photos: string[];
  pricePerKm: number;
  isAC: boolean;
  isAvailable: boolean;
  additionalDetails?: string;
  averageRating: number;
  totalRatings: number;
}

interface Review {
  _id: string;
  customerId: {
    name: string;
  };
  rating: number;
  comment?: string;
  createdAt: string;
}

export default function CarDetailPage({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = use(params);
  const [car, setCar] = useState<Car | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  useEffect(() => {
    fetchCarDetails();
    fetchReviews();
  }, [carId]);

  const fetchCarDetails = async () => {
    try {
      const res = await fetch(`/api/cars/${carId}`);
      if (!res.ok) throw new Error("Car not found");
      
      const data = await res.json();
      setCar(data);
    } catch (error) {
      toast.error("Failed to fetch car details");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await fetch(`/api/reviews?carId=${carId}`);
      const data = await res.json();
      setReviews(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch reviews");
    }
  };

  const nextPhoto = () => {
    if (car?.photos) {
      setCurrentPhotoIndex((prev) => (prev + 1) % car.photos.length);
    }
  };

  const prevPhoto = () => {
    if (car?.photos) {
      setCurrentPhotoIndex((prev) => (prev - 1 + car.photos.length) % car.photos.length);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-64 w-full rounded-lg mb-6" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="p-4 max-w-4xl mx-auto">
        <EmptyState
          icon={Car}
          title="Car not found"
          description="This car doesn't exist or has been removed."
          actionLabel="Back to Dashboard"
          actionHref="/customer/dashboard"
        />
      </div>
    );
  }

  return (
    <div className="p-4 max-w-4xl mx-auto pb-24">
      {/* Back Button */}
      <div className="flex items-center gap-4 mb-6">
        <Link href={`/customer/owner/${car.ownerId._id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">{car.carName}</h1>
      </div>

      {/* Photo Carousel */}
      <div className="relative rounded-lg overflow-hidden bg-secondary mb-6">
        <div className="aspect-video">
          {car.photos && car.photos.length > 0 ? (
            <img
              src={car.photos[currentPhotoIndex]}
              alt={`${car.carName} photo ${currentPhotoIndex + 1}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Car className="w-16 h-16 text-muted-foreground" />
            </div>
          )}
        </div>
        
        {car.photos && car.photos.length > 1 && (
          <>
            <button
              onClick={prevPhoto}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 flex items-center justify-center hover:bg-background transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={nextPhoto}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 flex items-center justify-center hover:bg-background transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
              {car.photos.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentPhotoIndex(index)}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentPhotoIndex ? "bg-primary" : "bg-background/60"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {car.isAC && (
          <span className="absolute top-4 right-4 bg-primary text-primary-foreground text-sm font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <Snowflake className="w-4 h-4" />
            AC
          </span>
        )}
      </div>

      {/* Car Details */}
      <Card className="p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-semibold text-foreground">{car.carName}</h2>
            <p className="text-muted-foreground">{car.carModel}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary">
              {formatCurrency(car.pricePerKm)}
              <span className="text-sm font-normal text-muted-foreground">/km</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <StarRating rating={car.averageRating} size="md" />
          <span className="text-muted-foreground">
            {car.averageRating.toFixed(1)} ({car.totalRatings} review{car.totalRatings !== 1 ? "s" : ""})
          </span>
        </div>

        {car.additionalDetails && (
          <div className="bg-secondary/50 rounded-lg p-4 mb-6">
            <h3 className="font-medium text-foreground mb-2">Additional Details</h3>
            <p className="text-muted-foreground">{car.additionalDetails}</p>
          </div>
        )}

        {/* Owner Info */}
        <div className="border-t border-border pt-6">
          <h3 className="font-medium text-foreground mb-3">Rental Owner</h3>
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <p className="font-medium text-foreground">{car.ownerId.name}</p>
              {car.ownerId.address && (
                <p className="text-sm text-muted-foreground flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                  {car.ownerId.address}
                </p>
              )}
              <a
                href={`tel:${car.ownerId.phone}`}
                className="text-sm text-primary flex items-center gap-1.5 hover:underline"
              >
                <Phone className="w-4 h-4" />
                {car.ownerId.phone}
              </a>
            </div>
          </div>
        </div>
      </Card>

      {/* Reviews Section */}
      <Card className="p-6">
        <h3 className="font-semibold text-foreground mb-4">
          Customer Reviews ({reviews.length})
        </h3>

        {reviews.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">
            No reviews yet. Be the first to review after your trip!
          </p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review._id} className="border-b border-border last:border-0 pb-4 last:pb-0">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                      <User className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <span className="font-medium text-foreground">{review.customerId?.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</span>
                </div>
                <StarRating rating={review.rating} size="sm" />
                {review.comment && (
                  <p className="text-muted-foreground mt-2">{review.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Book Button */}
      {car.isAvailable && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t border-border">
          <div className="max-w-4xl mx-auto">
            <Link href={`/customer/book/${car._id}`}>
              <Button size="lg" className="w-full">
                Book This Car
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
