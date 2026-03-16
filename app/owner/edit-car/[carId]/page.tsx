"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import Link from "next/link";

interface FormData {
  carName: string;
  carModel: string;
  pricePerKm: string;
  isAC: boolean;
  isAvailable: boolean;
  additionalDetails: string;
  photos: string[];
  videos: string[];
}

interface FormErrors {
  carName?: string;
  carModel?: string;
  pricePerKm?: string;
}

export default function EditCarPage({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = use(params);
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    carName: "",
    carModel: "",
    pricePerKm: "",
    isAC: false,
    isAvailable: true,
    additionalDetails: "",
    photos: [],
    videos: [],
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    fetchCar();
  }, [carId]);

  const fetchCar = async () => {
    try {
      const res = await fetch(`/api/cars/${carId}`);
      if (!res.ok) throw new Error("Car not found");
      
      const car = await res.json();
      setFormData({
        carName: car.carName,
        carModel: car.carModel,
        pricePerKm: car.pricePerKm.toString(),
        isAC: car.isAC,
        isAvailable: car.isAvailable,
        additionalDetails: car.additionalDetails || "",
        photos: car.photos || [],
        videos: car.videos || [],
      });
    } catch (error) {
      toast.error("Failed to fetch car details");
      router.push("/owner/dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  const validate = () => {
    const newErrors: FormErrors = {};
    
    if (!formData.carName.trim()) {
      newErrors.carName = "Car name is required";
    }
    
    if (!formData.carModel.trim()) {
      newErrors.carModel = "Car model is required";
    }
    
    if (!formData.pricePerKm) {
      newErrors.pricePerKm = "Price per km is required";
    } else if (parseFloat(formData.pricePerKm) <= 0) {
      newErrors.pricePerKm = "Price must be greater than 0";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    if (formData.photos.length + files.length > 5) {
      toast.error("Maximum 5 photos allowed");
      return;
    }
    
    setIsUploading(true);
    
    try {
      const uploadedUrls: string[] = [];
      
      for (const file of Array.from(files)) {
        const formDataUpload = new FormData();
        formDataUpload.append("file", file);
        
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formDataUpload,
        });
        
        if (!res.ok) throw new Error("Upload failed");
        
        const data = await res.json();
        uploadedUrls.push(data.url);
      }
      
      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, ...uploadedUrls],
      }));
      
      toast.success("Photos uploaded successfully");
    } catch (error) {
      toast.error("Failed to upload photos");
    } finally {
      setIsUploading(false);
    }
  };

  const removePhoto = (index: number) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    setIsSaving(true);
    
    try {
      const res = await fetch(`/api/cars/${carId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carName: formData.carName,
          carModel: formData.carModel,
          pricePerKm: parseFloat(formData.pricePerKm),
          isAC: formData.isAC,
          isAvailable: formData.isAvailable,
          additionalDetails: formData.additionalDetails,
          photos: formData.photos,
          videos: formData.videos,
        }),
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update car");
      }
      
      toast.success("Car updated successfully!");
      router.push("/owner/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update car");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-40" />
        </div>
        <Card>
          <CardContent className="pt-6 space-y-6">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/owner/dashboard">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Edit Car</h1>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Photo Upload */}
            <Field>
              <FieldLabel>Car Photos (Max 5)</FieldLabel>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-2">
                {formData.photos.map((photo, index) => (
                  <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-border">
                    <img src={photo} alt={`Car ${index + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      className="absolute top-1 right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {formData.photos.length < 5 && (
                  <label className="aspect-square rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors">
                    {isUploading ? (
                      <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
                    ) : (
                      <>
                        <Upload className="w-6 h-6 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground mt-1">Upload</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                )}
              </div>
            </Field>

            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="carName">Car Name</FieldLabel>
                <Input
                  id="carName"
                  placeholder="e.g. Maruti Swift"
                  value={formData.carName}
                  onChange={(e) => setFormData(prev => ({ ...prev, carName: e.target.value }))}
                />
                {errors.carName && <FieldError>{errors.carName}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="carModel">Car Model</FieldLabel>
                <Input
                  id="carModel"
                  placeholder="e.g. 2022 VXI"
                  value={formData.carModel}
                  onChange={(e) => setFormData(prev => ({ ...prev, carModel: e.target.value }))}
                />
                {errors.carModel && <FieldError>{errors.carModel}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="pricePerKm">Price Per Kilometer (INR)</FieldLabel>
                <Input
                  id="pricePerKm"
                  type="number"
                  placeholder="e.g. 12"
                  min="0"
                  step="0.5"
                  value={formData.pricePerKm}
                  onChange={(e) => setFormData(prev => ({ ...prev, pricePerKm: e.target.value }))}
                />
                {errors.pricePerKm && <FieldError>{errors.pricePerKm}</FieldError>}
              </Field>

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="isAC" className="mb-0">Air Conditioned</FieldLabel>
                  <Switch
                    id="isAC"
                    checked={formData.isAC}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isAC: checked }))}
                  />
                </div>
              </Field>

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="isAvailable" className="mb-0">Available for Booking</FieldLabel>
                  <Switch
                    id="isAvailable"
                    checked={formData.isAvailable}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isAvailable: checked }))}
                  />
                </div>
              </Field>

              <Field>
                <FieldLabel htmlFor="additionalDetails">Additional Details (Optional)</FieldLabel>
                <Textarea
                  id="additionalDetails"
                  placeholder="Any additional requirements or notes about the car..."
                  value={formData.additionalDetails}
                  onChange={(e) => setFormData(prev => ({ ...prev, additionalDetails: e.target.value }))}
                  rows={4}
                />
              </Field>
            </FieldGroup>

            <div className="flex gap-3 pt-4">
              <Link href="/owner/dashboard" className="flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" className="flex-1" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
