"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MapPin, Search, Phone, Car, Store, Navigation, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { OwnerCardSkeleton } from "@/components/loading-skeleton";
import { EmptyState } from "@/components/empty-state";
import { toast } from "sonner";

interface Owner {
  _id: string;
  name: string;
  phone: string;
  address: string;
  shopImage?: string;
  carCount: number;
}

export default function CustomerDashboardPage() {
  const [owners, setOwners] = useState<Owner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    requestLocation();
  }, []);

  useEffect(() => {
    if (location) {
      fetchOwners();
    } else {
      setOwners([]);
      setIsLoading(false);
    }
  }, [location, search]);

  const requestLocation = () => {
    setIsLocating(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setIsLocating(false);
      },
      () => {
        setLocation(null);
        setOwners([]);
        setLocationError("Location permission is required to show shops within 10km.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const fetchOwners = async () => {
    if (!location) {
      setOwners([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const params = new URLSearchParams();
      params.append("lat", location.lat.toString());
      params.append("lng", location.lng.toString());
      params.append("radius", "10");
      if (search) {
        params.append("search", search);
      }

      const res = await fetch(`/api/owners/nearby?${params.toString()}`);
      const data = await res.json();
      setOwners(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Failed to fetch nearby owners");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOwners();
  };

  if (isLocating) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <Navigation className="w-8 h-8 text-primary animate-pulse" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">Finding your location</h2>
        <p className="text-muted-foreground text-center max-w-sm">
          Please allow location access to find car rentals near you.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground mb-2">Find Rental Cars</h1>
        {location ? (
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <MapPin className="w-4 h-4 text-green-600" />
            Showing owners within 10km of your location
          </p>
        ) : (
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <MapPin className="w-4 h-4" />
            {locationError || "Allow location to see shops within 10km of you"}
          </p>
        )}
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button type="submit">Search</Button>
        </div>
      </form>

      {/* Owners List */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <OwnerCardSkeleton key={i} />
          ))}
        </div>
      ) : !location ? (
        <EmptyState
          icon={Navigation}
          title="Location Access Required"
          description={
            locationError ||
            "Allow location access to see rental shops available within 10km of your current location."
          }
          actionLabel="Use My Location"
          onAction={requestLocation}
        />
      ) : owners.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No rental owners found"
          description={
            search
              ? "Try a different search term or clear your search."
              : "No rental owners found in your area. Try expanding your search."
          }
          actionLabel="Clear Search"
          onAction={() => setSearch("")}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {owners.map((owner) => (
            <Link key={owner._id} href={`/customer/owner/${owner._id}`}>
              <Card className="overflow-hidden hover:border-primary/50 transition-colors cursor-pointer">
                <div className="relative h-32">
                  {owner.shopImage ? (
                    <img
                      src={owner.shopImage}
                      alt={owner.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-secondary flex items-center justify-center">
                      <Store className="w-10 h-10 text-muted-foreground" />
                    </div>
                  )}
                  <div className="absolute bottom-2 right-2 bg-background/90 backdrop-blur px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                    <Car className="w-3 h-3" />
                    {owner.carCount} car{owner.carCount !== 1 ? "s" : ""}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-foreground mb-1">{owner.name}</h3>
                  {owner.address && (
                    <p className="text-sm text-muted-foreground flex items-start gap-1.5 mb-2">
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{owner.address}</span>
                    </p>
                  )}
                  <a
                    href={`tel:${owner.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-sm text-primary flex items-center gap-1.5 hover:underline"
                  >
                    <Phone className="w-4 h-4" />
                    {owner.phone}
                  </a>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
