"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Calendar as CalendarIcon, Car, IndianRupee, Loader2, CreditCard, Star, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { StarRating } from "@/components/star-rating";
import { formatCurrency, formatDate } from "@/lib/helpers";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface CarDetails {
  _id: string;
  carName: string;
  carModel: string;
  photos: string[];
  pricePerKm: number;
  isAC: boolean;
  averageRating: number;
  totalRatings: number;
  ownerId: {
    _id: string;
    name: string;
  };
}

interface Review {
  _id: string;
  customerId: { name: string };
  rating: number;
  comment?: string;
  createdAt: string;
}

interface FormData {
  pickupAddress: string;
  dropAddress: string;
  numberOfCars: number;
  fromDate: Date | undefined;
  toDate: Date | undefined;
  customerBudget: string;
  additionalNote: string;
}

interface FormErrors {
  pickupAddress?: string;
  dropAddress?: string;
  numberOfCars?: string;
  fromDate?: string;
  toDate?: string;
}

export default function BookCarPage({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = use(params);
  const router = useRouter();
  const [car, setCar] = useState<CarDetails | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    pickupAddress: "",
    dropAddress: "",
    numberOfCars: 1,
    fromDate: undefined,
    toDate: undefined,
    customerBudget: "",
    additionalNote: "",
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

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
    } catch {
      // non-critical, reviews failing shouldn't block the booking form
    }
  };

  const validate = () => {
    const newErrors: FormErrors = {};
    
    if (!formData.pickupAddress.trim()) {
      newErrors.pickupAddress = "Pickup location is required";
    }
    
    if (!formData.dropAddress.trim()) {
      newErrors.dropAddress = "Drop location is required";
    }
    
    if (formData.numberOfCars < 1) {
      newErrors.numberOfCars = "At least 1 car is required";
    }
    
    if (!formData.fromDate) {
      newErrors.fromDate = "Start date is required";
    }
    
    if (!formData.toDate) {
      newErrors.toDate = "End date is required";
    } else if (formData.fromDate && formData.toDate < formData.fromDate) {
      newErrors.toDate = "End date must be after start date";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    setIsSubmitting(true);
    
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId,
          pickupLocation: {
            address: formData.pickupAddress,
          },
          dropLocation: {
            address: formData.dropAddress,
          },
          numberOfCars: formData.numberOfCars,
          fromDate: formData.fromDate,
          toDate: formData.toDate,
          customerBudget: formData.customerBudget ? parseFloat(formData.customerBudget) : undefined,
          additionalNote: formData.additionalNote || undefined,
        }),
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create booking");
      }
      
      toast.success("Booking request sent! Wait for owner confirmation.");
      router.push("/customer/bookings");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create booking");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-24 w-full rounded-lg mb-6" />
        <Skeleton className="h-96 w-full rounded-lg" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="p-4 max-w-2xl mx-auto">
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
    <div className="p-4 max-w-2xl mx-auto">
      {/* Back Button */}
      <div className="flex items-center gap-4 mb-6">
        <Link href={`/customer/car/${carId}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Book Car</h1>
      </div>

      {/* Car Summary */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="w-20 h-20 rounded-lg overflow-hidden bg-secondary shrink-0">
              {car.photos?.[0] ? (
                <img
                  src={car.photos[0]}
                  alt={car.carName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Car className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">{car.carName}</h3>
              <p className="text-sm text-muted-foreground">{car.carModel}</p>
              <p className="text-primary font-semibold mt-1">
                {formatCurrency(car.pricePerKm)}/km
              </p>
              {car.totalRatings > 0 && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <StarRating rating={car.averageRating} size="sm" />
                  <span className="text-xs text-muted-foreground">
                    {car.averageRating.toFixed(1)} ({car.totalRatings} review{car.totalRatings !== 1 ? "s" : ""})
                  </span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Booking Form */}
      <Card>
        <CardHeader>
          <CardTitle>Booking Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="pickupAddress">Pickup Location</FieldLabel>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-green-600" />
                  <Textarea
                    id="pickupAddress"
                    placeholder="Enter pickup address"
                    value={formData.pickupAddress}
                    onChange={(e) => setFormData(prev => ({ ...prev, pickupAddress: e.target.value }))}
                    className="pl-10 min-h-[80px]"
                  />
                </div>
                {errors.pickupAddress && <FieldError>{errors.pickupAddress}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="dropAddress">Drop Location</FieldLabel>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-red-600" />
                  <Textarea
                    id="dropAddress"
                    placeholder="Enter drop address"
                    value={formData.dropAddress}
                    onChange={(e) => setFormData(prev => ({ ...prev, dropAddress: e.target.value }))}
                    className="pl-10 min-h-[80px]"
                  />
                </div>
                {errors.dropAddress && <FieldError>{errors.dropAddress}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="numberOfCars">Number of Cars</FieldLabel>
                <Input
                  id="numberOfCars"
                  type="number"
                  min={1}
                  max={10}
                  value={formData.numberOfCars}
                  onChange={(e) => setFormData(prev => ({ ...prev, numberOfCars: parseInt(e.target.value) || 1 }))}
                />
                {errors.numberOfCars && <FieldError>{errors.numberOfCars}</FieldError>}
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel>From Date</FieldLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !formData.fromDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.fromDate ? format(formData.fromDate, "dd MMM yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.fromDate}
                        onSelect={(date) => setFormData(prev => ({ ...prev, fromDate: date }))}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.fromDate && <FieldError>{errors.fromDate}</FieldError>}
                </Field>

                <Field>
                  <FieldLabel>To Date</FieldLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !formData.toDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.toDate ? format(formData.toDate, "dd MMM yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.toDate}
                        onSelect={(date) => setFormData(prev => ({ ...prev, toDate: date }))}
                        disabled={(date) => date < (formData.fromDate || new Date())}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.toDate && <FieldError>{errors.toDate}</FieldError>}
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="customerBudget">Your Budget (Optional)</FieldLabel>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="customerBudget"
                    type="number"
                    placeholder="Enter your expected price"
                    min={0}
                    value={formData.customerBudget}
                    onChange={(e) => setFormData(prev => ({ ...prev, customerBudget: e.target.value }))}
                    className="pl-10"
                  />
                </div>
              </Field>

              <Field>
                <FieldLabel htmlFor="additionalNote">Additional Notes (Optional)</FieldLabel>
                <Textarea
                  id="additionalNote"
                  placeholder="Any special requirements..."
                  value={formData.additionalNote}
                  onChange={(e) => setFormData(prev => ({ ...prev, additionalNote: e.target.value }))}
                  rows={3}
                />
              </Field>
            </FieldGroup>

            {/* Payment Info */}
            <div className="bg-accent/10 rounded-lg p-4 flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-foreground">Cash on Delivery</p>
                <p className="text-sm text-muted-foreground">
                  Payment will be made directly to the owner in cash at the time of pickup.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Link href={`/customer/car/${carId}`} className="flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" className="flex-1" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Confirm Booking"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Star className="w-4 h-4 text-accent fill-accent" />
              What customers say ({reviews.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {reviews.map((review) => (
              <div
                key={review._id}
                className="border-b border-border last:border-0 pb-4 last:pb-0"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {review.customerId?.name}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDate(review.createdAt)}
                  </span>
                </div>
                <div className="ml-9">
                  <StarRating rating={review.rating} size="sm" />
                  {review.comment && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {review.comment}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
