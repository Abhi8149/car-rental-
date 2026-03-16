import Link from "next/link";
import { Car, MapPin, CreditCard, Star, ArrowRight, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-card/95 backdrop-blur">
        <div className="flex h-16 items-center justify-between px-4 max-w-6xl mx-auto">
          <Link href="/" className="flex items-center gap-2">
            <Car className="h-7 w-7 text-primary" />
            <span className="text-xl font-bold text-foreground">LocalDrive</span>
          </Link>
          <div className="flex gap-2">
            <Link href="/auth/login">
              <Button variant="outline" size="sm">Login</Button>
            </Link>
            <Link href="/auth/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
        <div className="relative max-w-6xl mx-auto px-4 py-20 md:py-32">
          <div className="max-w-2xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight text-balance">
              Rent Cars from Local Owners Near You
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              LocalDrive connects you with trusted car owners in your neighborhood. 
              Simple booking, cash payment, and personalized service.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <Link href="/auth/register?role=customer">
                <Button size="lg" className="w-full sm:w-auto">
                  Find a Car
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/auth/register?role=owner">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  List Your Car
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-card">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">
            Why Choose LocalDrive?
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <MapPin className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Local First</h3>
              <p className="text-muted-foreground">
                Find cars from owners within 5km of your location. Support local businesses.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
                <CreditCard className="h-7 w-7 text-accent" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Cash on Delivery</h3>
              <p className="text-muted-foreground">
                No online payment hassles. Pay directly to the owner in cash.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Shield className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Trusted Owners</h3>
              <p className="text-muted-foreground">
                Read reviews from other customers. Choose verified and rated owners.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-2 gap-12">
            {/* For Customers */}
            <div className="bg-card rounded-2xl p-8 border border-border">
              <h3 className="text-xl font-semibold text-foreground mb-6 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                  C
                </span>
                For Customers
              </h3>
              <ol className="space-y-4">
                <li className="flex gap-4">
                  <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                    1
                  </span>
                  <div>
                    <p className="font-medium text-foreground">Browse Nearby Owners</p>
                    <p className="text-sm text-muted-foreground">Find car rental shops within 5km of your location</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                    2
                  </span>
                  <div>
                    <p className="font-medium text-foreground">Choose Your Car</p>
                    <p className="text-sm text-muted-foreground">View photos, prices, ratings and book your preferred car</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                    3
                  </span>
                  <div>
                    <p className="font-medium text-foreground">Get Confirmation</p>
                    <p className="text-sm text-muted-foreground">Wait for owner approval, then contact them for pickup</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                    4
                  </span>
                  <div>
                    <p className="font-medium text-foreground">Pay & Drive</p>
                    <p className="text-sm text-muted-foreground">Pay in cash and enjoy your ride!</p>
                  </div>
                </li>
              </ol>
            </div>

            {/* For Owners */}
            <div className="bg-card rounded-2xl p-8 border border-border">
              <h3 className="text-xl font-semibold text-foreground mb-6 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-sm font-bold">
                  O
                </span>
                For Rental Owners
              </h3>
              <ol className="space-y-4">
                <li className="flex gap-4">
                  <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                    1
                  </span>
                  <div>
                    <p className="font-medium text-foreground">Create Your Profile</p>
                    <p className="text-sm text-muted-foreground">Register as a rental owner with your shop details</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                    2
                  </span>
                  <div>
                    <p className="font-medium text-foreground">List Your Cars</p>
                    <p className="text-sm text-muted-foreground">Add photos, pricing, and details for each car</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                    3
                  </span>
                  <div>
                    <p className="font-medium text-foreground">Receive Bookings</p>
                    <p className="text-sm text-muted-foreground">Get notified when customers want to book your cars</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium shrink-0">
                    4
                  </span>
                  <div>
                    <p className="font-medium text-foreground">Earn Money</p>
                    <p className="text-sm text-muted-foreground">Accept bookings and receive cash payments directly</p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-primary-foreground mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-primary-foreground/80 mb-8 max-w-lg mx-auto">
            Join thousands of customers and car owners using LocalDrive for their transportation needs.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/register">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                Create Free Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-card border-t border-border">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Car className="h-5 w-5 text-primary" />
              <span className="font-semibold text-foreground">LocalDrive</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Local car rental marketplace. Cash on delivery.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
