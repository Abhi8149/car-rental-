"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Car, Snowflake, Edit, Trash2, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { CarCardSkeleton } from "@/components/loading-skeleton";
import { EmptyState } from "@/components/empty-state";
import { StarRating } from "@/components/star-rating";
import { formatCurrency } from "@/lib/helpers";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSession } from "next-auth/react";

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

export default function OwnerDashboardPage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteCarId, setDeleteCarId] = useState<string | null>(null);
  const {data:session, status}=useSession();

  useEffect(() => {
    fetchCars();
  }, []);

  const fetchCars = async () => {
    try {
      const res = await fetch(`/api/cars?ownerId=${session?.user.id}`);
      const data = await res.json();
      
       
      
      if (session?.user?.id) {
        const ownerCars = Array.isArray(data) 
          ? data.filter((car: Car & { ownerId: string | { _id: string } }) => {
              const ownerId = typeof car.ownerId === 'object' ? car.ownerId._id : car.ownerId;
              return ownerId === session.user.id;
            })
          : [];
        setCars(ownerCars);
      }
    } catch (error) {
      toast.error("Failed to fetch cars");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAvailability = async (carId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/cars/${carId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !currentStatus }),
      });

      if (!res.ok) throw new Error("Failed to update");

      setCars((prev) =>
        prev.map((car) =>
          car._id === carId ? { ...car, isAvailable: !currentStatus } : car
        )
      );

      toast.success(`Car marked as ${!currentStatus ? "available" : "unavailable"}`);
    } catch (error) {
      toast.error("Failed to update car availability");
    }
  };

  const deleteCar = async () => {
    if (!deleteCarId) return;

    try {
      const res = await fetch(`/api/cars/${deleteCarId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete");

      setCars((prev) => prev.filter((car) => car._id !== deleteCarId));
      toast.success("Car deleted successfully");
    } catch (error) {
      toast.error("Failed to delete car");
    } finally {
      setDeleteCarId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground">My Cars</h1>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <CarCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-6xl mx-auto pb-24">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">My Cars</h1>
        <span className="text-muted-foreground">{cars.length} listed</span>
      </div>

      {cars.length === 0 ? (
        <EmptyState
          icon={Car}
          title="No cars listed yet"
          description="Start by adding your first car to attract customers in your area."
          actionLabel="Add Your First Car"
          actionHref="/owner/add-car"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => (
            <Card key={car._id} className="overflow-hidden">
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
                {!car.isAvailable && (
                  <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                    <span className="text-muted-foreground font-medium">Unavailable</span>
                  </div>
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

                <div className="flex items-center gap-2 mb-4">
                  <StarRating rating={car.averageRating} size="sm" />
                  <span className="text-sm text-muted-foreground">
                    ({car.totalRatings})
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={car.isAvailable}
                      onCheckedChange={() => toggleAvailability(car._id, car.isAvailable)}
                    />
                    <span className="text-sm text-muted-foreground">
                      {car.isAvailable ? "Available" : "Unavailable"}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <Link href={`/owner/edit-car/${car._id}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteCarId(car._id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Floating Add Button */}
      <Link
        href="/owner/add-car"
        className="fixed bottom-6 right-6 md:bottom-8 md:right-8"
      >
        <Button size="lg" className="rounded-full h-14 w-14 shadow-lg">
          <Plus className="w-6 h-6" />
          <span className="sr-only">Add Car</span>
        </Button>
      </Link>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteCarId} onOpenChange={() => setDeleteCarId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this car?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the car
              listing from your account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteCar}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
