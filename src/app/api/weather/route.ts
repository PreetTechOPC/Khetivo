import { NextRequest, NextResponse } from "next/server";

const GOOGLE_WEATHER_API_KEY =
  process.env.GOOGLE_WEATHER_API_KEY || "AIzaSyC1-3S4-voDyu3NLKmXS5SggVBYxHrOOcY";

const DEFAULT_COORDS = { lat: 30.901, lng: 75.8573, name: "Ludhiana", region: "Punjab" };

async function resolveCoordinates(q: string): Promise<{
  lat: number;
  lng: number;
  name: string;
  region: string;
}> {
  const coordMatch = q.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coordMatch) {
    return {
      lat: parseFloat(coordMatch[1]),
      lng: parseFloat(coordMatch[2]),
      name: `${parseFloat(coordMatch[1]).toFixed(2)}, ${parseFloat(coordMatch[2]).toFixed(2)}`,
      region: "GPS Location",
    };
  }

  try {
    const geoRes = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        q
      )}&key=${GOOGLE_WEATHER_API_KEY}`,
      { next: { revalidate: 86400 } }
    );
    if (geoRes.ok) {
      const geoData = await geoRes.json();
      const first = geoData?.results?.[0];
      if (first?.geometry?.location) {
        return {
          lat: first.geometry.location.lat,
          lng: first.geometry.location.lng,
          name: first.address_components?.[0]?.long_name || q,
          region: first.address_components?.[1]?.long_name || "India",
        };
      }
    }
  } catch {
    // Fallback to default coordinates if geocoding fails
  }

  return { ...DEFAULT_COORDS, name: q || DEFAULT_COORDS.name };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "Ludhiana";
    const days = Math.min(Math.max(Number(searchParams.get("days") || "7"), 1), 10);

    const coords = await resolveCoordinates(q);
    const baseQuery = `key=${GOOGLE_WEATHER_API_KEY}&location.latitude=${coords.lat}&location.longitude=${coords.lng}`;

    const [currentRes, forecastRes, alertsRes] = await Promise.all([
      fetch(`https://weather.googleapis.com/v1/currentConditions:lookup?${baseQuery}`, {
        next: { revalidate: 300 },
      }),
      fetch(
        `https://weather.googleapis.com/v1/forecast/days:lookup?${baseQuery}&days=${days}&pageSize=${days}`,
        { next: { revalidate: 300 } }
      ),
      fetch(`https://weather.googleapis.com/v1/publicAlerts:lookup?${baseQuery}`, {
        next: { revalidate: 300 },
      }),
    ]);

    if (!currentRes.ok) {
      const errText = await currentRes.text();
      return NextResponse.json(
        { error: "Google Weather API error", details: errText },
        { status: currentRes.status }
      );
    }

    const currentData = await currentRes.json();
    const forecastData = forecastRes.ok ? await forecastRes.json() : { forecastDays: [] };
    const alertsData = alertsRes.ok ? await alertsRes.json() : { weatherAlerts: [] };

    const forecastday = (forecastData.forecastDays || []).map((fd: any) => {
      const y = fd.displayDate?.year;
      const m = String(fd.displayDate?.month || 1).padStart(2, "0");
      const d = String(fd.displayDate?.day || 1).padStart(2, "0");
      const dateStr = y ? `${y}-${m}-${d}` : new Date().toISOString().split("T")[0];
      const dayPart = fd.daytimeForecast || {};
      const iconUri = dayPart.weatherCondition?.iconBaseUri
        ? `${dayPart.weatherCondition.iconBaseUri}.png`
        : "";

      return {
        date: dateStr,
        day: {
          maxtemp_c: fd.maxTemperature?.degrees ?? 28,
          mintemp_c: fd.minTemperature?.degrees ?? 15,
          daily_chance_of_rain: dayPart.precipitation?.probability?.percent ?? 0,
          totalprecip_mm: dayPart.precipitation?.qpf?.quantity ?? 0,
          condition: {
            text: dayPart.weatherCondition?.description?.text || "Clear",
            icon: iconUri.replace(/^https:/, ""),
          },
        },
      };
    });

    const currentIcon = currentData.weatherCondition?.iconBaseUri
      ? `${currentData.weatherCondition.iconBaseUri}.png`.replace(/^https:/, "")
      : "";

    const normalized = {
      location: {
        name: coords.name,
        region: coords.region,
        lat: coords.lat,
        lon: coords.lng,
      },
      current: {
        temp_c: currentData.temperature?.degrees ?? 22,
        wind_kph: currentData.wind?.speed?.value ?? 0,
        wind_dir: currentData.wind?.direction?.cardinal || "NW",
        humidity: currentData.relativeHumidity ?? 0,
        chance_of_rain: currentData.precipitation?.probability?.percent ?? 0,
        precip_mm: currentData.precipitation?.qpf?.quantity ?? 0,
        is_day: currentData.isDaytime ? 1 : 0,
        last_updated: new Date().toISOString().replace("T", " ").slice(0, 16),
        condition: {
          text: currentData.weatherCondition?.description?.text || "Clear",
          icon: currentIcon,
        },
      },
      forecast: {
        forecastday,
      },
      alerts: {
        alert: alertsData.weatherAlerts || [],
      },
    };

    return NextResponse.json(normalized);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to fetch weather data" },
      { status: 500 }
    );
  }
}
