"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { toast } from "sonner";
import Link from "next/link";

interface FormData {
  carName: string;
  carModel: string;
  pricePerKm: string;
  isAC: boolean;
  additionalDetails: string;
  photos: string[];
  videos: string[];
}

interface FormErrors {
  carName?: string;
  carModel?: string;
  pricePerKm?: string;
  photos?: string;
}

export default function AddCarPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  // ✅ isUploading removed — Cloudinary widget manages its own loading state internally
  
  const [formData, setFormData] = useState<FormData>({
    carName: "",
    carModel: "",
    pricePerKm: "",
    isAC: false,
    additionalDetails: "",
    photos: [],
    videos: [],
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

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

  // ✅ CHANGE 2: Replaced handleImageUpload (which used /api/upload) with openCloudinaryWidget.
  // The widget opens Cloudinary's built-in UI where the user selects a photo,
  // crops it to a fixed 16:9 ratio, and Cloudinary uploads it directly — no server call needed.
  const openCloudinaryWidget = () => {
    if (formData.photos.length >= 5) {
      toast.error("Maximum 5 photos allowed");
      return;
    }

    // @ts-ignore — cloudinary is loaded via the <script> tag in layout.tsx
    window.cloudinary.openUploadWidget(
      {
        cloudName: "dlre37z09",           // your Cloudinary cloud name
        uploadPreset: "car_rental_preset", // ⚠️ replace with your unsigned preset name from Cloudinary dashboard
        sources: ["local", "camera"],
        multiple: false,
        cropping: true,                    // enables the crop step
        croppingAspectRatio: 16 / 9,       // fixed landscape ratio for car photos
        croppingShowDimensions: true,
        showSkipCropButton: false,         // forces user to always crop
        maxFiles: 5 - formData.photos.length,
      },
      (error: Error | null, result: { event: string; info: { secure_url: string } }) => {
        if (error) {
          toast.error("Upload failed");
          return;
        }
        if (result.event === "success") {
          setFormData(prev => ({
            ...prev,
            photos: [...prev.photos, result.info.secure_url],
          }));
          toast.success("Photo uploaded!");
        }
      }
    );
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
    
    setIsLoading(true);
    
    try {
      const res = await fetch("/api/cars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carName: formData.carName,
          carModel: formData.carModel,
          pricePerKm: parseFloat(formData.pricePerKm),
          isAC: formData.isAC,
          additionalDetails: formData.additionalDetails,
          photos: formData.photos,
          videos: formData.videos,
        }),
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to add car");
      }
      
      toast.success("Car added successfully!");
      router.push("/owner/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add car");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/owner/dashboard">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Add New Car</h1>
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
                {/* ✅ CHANGE 3: Replaced <label>+<input type=file> with a plain <button> that opens the Cloudinary widget.
                     Clicking this button launches Cloudinary's crop-then-upload flow instead of a file picker. */}
                {formData.photos.length < 5 && (
                  <button
                    type="button"
                    onClick={openCloudinaryWidget}
                    className="aspect-square rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center hover:border-primary/50 transition-colors"
                  >
                    <Upload className="w-6 h-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground mt-1">Upload</span>
                  </button>
                )}
              </div>
              {errors.photos && <FieldError>{errors.photos}</FieldError>}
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
              <Button type="submit" className="flex-1" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  "Add Car"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
