export interface Coordinates {
  lat: number;
  lng: number;
}

function isValidCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function normalizeCoordinates(location: unknown): Coordinates | undefined {
  if (!location || typeof location !== "object") return undefined;

  const maybeLocation = location as { lat?: unknown; lng?: unknown };
  const lat = Number(maybeLocation.lat);
  const lng = Number(maybeLocation.lng);

  if (!isValidCoordinate(lat) || !isValidCoordinate(lng)) {
    return undefined;
  }

  return { lat, lng };
}

export async function geocodeAddress(address: string): Promise<Coordinates | undefined> {
  const key = process.env.LOCATIONIQ_API_KEY;

  if (!key || !address?.trim()) {
    return undefined;
  }

  const endpoint = `https://us1.locationiq.com/v1/search.php?key=${encodeURIComponent(
    key
  )}&q=${encodeURIComponent(address)}&format=json&limit=1`;

  const response = await fetch(endpoint, { cache: "no-store" });
  if (!response.ok) {
    return undefined;
  }

  const payload = (await response.json()) as Array<{ lat?: string; lon?: string }>;

  if (!Array.isArray(payload) || !payload.length) {
    return undefined;
  }

  const firstResult = payload[0];
  const lat = Number(firstResult?.lat);
  const lng = Number(firstResult?.lon);

  if (!isValidCoordinate(lat) || !isValidCoordinate(lng)) {
    return undefined;
  }

  return { lat, lng };
}

export async function reverseGeocodeCoordinates(
  lat: number,
  lng: number
): Promise<string | undefined> {
  const key = process.env.LOCATIONIQ_API_KEY;

  if (!key || !isValidCoordinate(lat) || !isValidCoordinate(lng)) {
    return undefined;
  }

  const endpoint = `https://us1.locationiq.com/v1/reverse.php?key=${encodeURIComponent(
    key
  )}&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(
    String(lng)
  )}&format=json`;

  const response = await fetch(endpoint, { cache: "no-store" });
  if (!response.ok) {
    return undefined;
  }

  const payload = (await response.json()) as { display_name?: string };
  return payload.display_name;
}
