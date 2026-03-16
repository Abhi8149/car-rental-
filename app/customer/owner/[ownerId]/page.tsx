"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, Phone, Car, Snowflake, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CarCardSkeleton } from "@/components/loading-skeleton";
import { EmptyState } from "@/components/empty-state";
import { StarRating } from "@/components/star-rating";
import { formatCurrency } from "@/lib/helpers";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

interface Owner {
  _id: string;
  name: string;
  phone: string;
  address?: string;
  shopImage?: string;
}

interface Car {
  _id: string;
  carName: string;
  carModel: string;
  photos: string[];
  pricePerKm: number;
  isAC: boolean;
  isAvailable: boolean;
  averageRating: number;
  totalRatings: number;
}

export default function OwnerDetailPage({
  params,
}: {
  params: Promise<{ ownerId: string }>;
}) {
  const { ownerId } = use(params);
  const [owner, setOwner] = useState<Owner | null>(null);
  const [cars, setCars] = useState<Car[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchOwnerDetails();
  }, [ownerId]);

  const fetchOwnerDetails = async () => {
    try {
      const res = await fetch(`/api/owners/${ownerId}`);
      if (!res.ok) throw new Error("Owner not found");
      
      const data = await res.json();
      setOwner(data.owner);
      setCars(data.cars.filter((car: Car) => car.isAvailable));
    } catch (error) {
      toast.error("Failed to fetch owner details");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-40 w-full rounded-lg mb-6" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <CarCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="p-4 max-w-6xl mx-auto">
        <EmptyState
          icon={Store}
          title="Owner not found"
          description="This rental owner doesn't exist or has been removed."
          actionLabel="Back to Dashboard"
          actionHref="/customer/dashboard"
        />
      </div>
    );
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      {/* Back Button */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/customer/dashboard">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">{owner.name}</h1>
      </div>

      {/* Owner Card */}
      <Card className="overflow-hidden mb-8">
        <div className="flex flex-col md:flex-row">
          <div className="md:w-64 h-40 md:h-auto">
            {owner.shopImage ? (
              <img
                src={owner.shopImage}
                alt={owner.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-secondary flex items-center justify-center">
                <Store className="w-12 h-12 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="flex-1 p-6">
            <h2 className="text-xl font-semibold text-foreground mb-4">{owner.name}</h2>
            <div className="space-y-3">
              {owner.address && (
                <div className="flex items-start gap-2 text-muted-foreground">
                  <MapPin className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{owner.address}</span>
                </div>
              )}
              <a
                href={`tel:${owner.phone}`}
                className="flex items-center gap-2 text-primary hover:underline"
              >
                <Phone className="w-5 h-5" />
                {owner.phone}
              </a>
            </div>
          </div>
        </div>
      </Card>

      {/* Cars Section */}
      <div>
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Available Cars ({cars.length})
        </h2>

        {cars.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No cars available"
            description="This owner doesn't have any cars available for booking right now."
            actionLabel="Back to Dashboard"
            actionHref="/customer/dashboard"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((car) => (
              <Link key={car._id} href={`/customer/car/${car._id}`}>
                <Card className="overflow-hidden hover:border-primary/50 transition-colors cursor-pointer">
                  <div className="relative aspect-video">
                    {car.photos && car.photos[0] ? (
                      <img
                        src={car.photos[0]}
                        alt={car.carName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-secondary flex items-center justify-center">
                        <Car className="w-12 h-12 text-muted-foreground" />
                      </div>
                    )}
                    {car.isAC && (
                      <span className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                        <Snowflake className="w-3 h-3" />
                        AC
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h3 className="font-semibold text-foreground">{car.carName}</h3>
                        <p className="text-sm text-muted-foreground">{car.carModel}</p>
                      </div>
                      <p className="text-primary font-semibold whitespace-nowrap">
                        {formatCurrency(car.pricePerKm)}/km
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StarRating rating={car.averageRating} size="sm" />
                      <span className="text-sm text-muted-foreground">
                        ({car.totalRatings})
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
