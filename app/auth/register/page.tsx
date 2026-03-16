"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { User, Phone, Lock, MapPin, Upload, Loader2, Store, Navigation } from "lucide-react";

interface FormData {
  name: string;
  phone: string;
  password: string;
  confirmPassword: string;
  address: string;
  shopImage: string;
  lat: string;
  lng: string;
}

interface FormErrors {
  name?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  address?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<"customer" | "owner">("customer");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    name: "",
    phone: "",
    password: "",
    confirmPassword: "",
    address: "",
    shopImage: "",
    lat: "",
    lng: "",
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = () => {
    const newErrors: FormErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }
    
    if (!formData.phone) {
      newErrors.phone = "Phone number is required";
    } else if (!/^[0-9]{10}$/.test(formData.phone)) {
      newErrors.phone = "Enter a valid 10-digit phone number";
    }
    
    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }
    
    if (role === "owner" && !formData.address.trim()) {
      newErrors.address = "Address is required for rental owners";
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0;
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploading(true);
    
    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);
      
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formDataUpload,
      });
      
      if (!res.ok) throw new Error("Upload failed");
      
      const data = await res.json();
      setFormData(prev => ({ ...prev, shopImage: data.url }));
      toast.success("Image uploaded successfully");
    } catch (error) {
      toast.error("Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  const fillShopAddressFromCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setIsFetchingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          const res = await fetch(`/api/geocode/reverse?lat=${lat}&lng=${lng}`);
          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.error || "Unable to get current address");
          }

          setFormData((prev) => ({
            ...prev,
            address: data.address,
            lat: lat.toString(),
            lng: lng.toString(),
          }));

          setErrors((prev) => ({ ...prev, address: undefined }));
          toast.success("Shop location captured from your current position");
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : "Unable to get current address"
          );
        } finally {
          setIsFetchingLocation(false);
        }
      },
      () => {
        setIsFetchingLocation(false);
        toast.error("Location permission is required to fetch your shop address");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    setIsLoading(true);
    
    try {
      const payload = {
        name: formData.name,
        phone: formData.phone,
        password: formData.password,
        role,
        ...(role === "owner" && {
          address: formData.address,
          shopImage: formData.shopImage,
          location: formData.lat && formData.lng
            ? { lat: parseFloat(formData.lat), lng: parseFloat(formData.lng) }
            : undefined,
        }),
      };
      
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }
      
      toast.success("Registration successful! Please login.");
      router.push("/auth/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Create Account</CardTitle>
        <CardDescription>
          Join LocalDrive today
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={role} onValueChange={(v) => setRole(v as "customer" | "owner")}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="customer">Customer</TabsTrigger>
            <TabsTrigger value="owner">Rental Owner</TabsTrigger>
          </TabsList>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">Full Name</FieldLabel>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="pl-10"
                  />
                </div>
                {errors.name && <FieldError>{errors.name}</FieldError>}
              </Field>
              
              <Field>
                <FieldLabel htmlFor="phone">Phone Number</FieldLabel>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      phone: e.target.value.replace(/\D/g, "").slice(0, 10) 
                    }))}
                    className="pl-10"
                  />
                </div>
                {errors.phone && <FieldError>{errors.phone}</FieldError>}
              </Field>
              
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Create a password"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="pl-10"
                  />
                </div>
                {errors.password && <FieldError>{errors.password}</FieldError>}
              </Field>
              
              <Field>
                <FieldLabel htmlFor="confirmPassword">Confirm Password</FieldLabel>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    className="pl-10"
                  />
                </div>
                {errors.confirmPassword && <FieldError>{errors.confirmPassword}</FieldError>}
              </Field>
              
              {role === "owner" && (
                <>
                  <Field>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <FieldLabel htmlFor="address">Shop Address</FieldLabel>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={fillShopAddressFromCurrentLocation}
                        disabled={isFetchingLocation}
                      >
                        {isFetchingLocation ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Detecting...
                          </>
                        ) : (
                          <>
                            <Navigation className="mr-2 h-4 w-4" />
                            Use Current Location
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Textarea
                        id="address"
                        placeholder="Enter your shop address or use current location"
                        value={formData.address}
                        onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                        className="pl-10 min-h-[80px]"
                      />
                    </div>
                    {errors.address && <FieldError>{errors.address}</FieldError>}
                  </Field>
                  
                  <Field>
                    <FieldLabel>Shop Image (Optional)</FieldLabel>
                    <div className="flex items-center gap-3">
                      {formData.shopImage ? (
                        <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-border">
                          <img
                            src={formData.shopImage}
                            alt="Shop"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-20 h-20 rounded-lg border border-dashed border-border flex items-center justify-center bg-secondary">
                          <Store className="w-8 h-8 text-muted-foreground" />
                        </div>
                      )}
                      <label className="flex-1">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          disabled={isUploading}
                          asChild
                        >
                          <span>
                            {isUploading ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Uploading...
                              </>
                            ) : (
                              <>
                                <Upload className="mr-2 h-4 w-4" />
                                Upload Image
                              </>
                            )}
                          </span>
                        </Button>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          disabled={isUploading}
                        />
                      </label>
                    </div>
                  </Field>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <Field>
                      <FieldLabel htmlFor="lat">Latitude</FieldLabel>
                      <Input
                        id="lat"
                        type="text"
                        placeholder="e.g. 28.6139"
                        value={formData.lat}
                        onChange={(e) => setFormData(prev => ({ ...prev, lat: e.target.value }))}
                        readOnly={isFetchingLocation}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="lng">Longitude</FieldLabel>
                      <Input
                        id="lng"
                        type="text"
                        placeholder="e.g. 77.2090"
                        value={formData.lng}
                        onChange={(e) => setFormData(prev => ({ ...prev, lng: e.target.value }))}
                        readOnly={isFetchingLocation}
                      />
                    </Field>
                  </div>
                </>
              )}
            </FieldGroup>
            
            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                `Register as ${role === "owner" ? "Rental Owner" : "Customer"}`
              )}
            </Button>
          </form>
        </Tabs>
        
        <div className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/auth/login" className="text-primary font-medium hover:underline">
            Sign in here
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
