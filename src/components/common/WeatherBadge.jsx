import React, { useEffect, useState } from "react";

const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=-1.6779&longitude=29.2564&current=temperature_2m,weather_code&timezone=Africa%2FKigali";

const CACHE_KEY = "rt.weather";
const CACHE_TTL = 30 * 60 * 1000;

const getWeatherIcon = (code) => {
  const value = Number(code);

  if (value === 0) return "☀️";
  if (value === 1 || value === 2) return "🌤️";
  if (value === 3) return "☁️";
  if (value === 45 || value === 48) return "🌫️";
  if (value >= 51 && value <= 57) return "🌦️";
  if (value >= 61 && value <= 67) return "🌧️";
  if (value >= 71 && value <= 77) return "🌨️";
  if (value >= 80 && value <= 82) return "🌧️";
  if (value === 85 || value === 86) return "🌨️";
  if (value >= 95) return "⛈️";

  return "🌤️";
};

const getWeatherLabel = (code) => {
  const value = Number(code);

  if (value === 0) return "Izuba";
  if (value >= 1 && value <= 3) return "Ibicu";
  if (value === 45 || value === 48) return "Igihu";
  if (value >= 51 && value <= 67) return "Imvura";
  if (value >= 71 && value <= 86) return "Urubura";
  if (value >= 95) return "Inkuba";

  return "Igihe";
};

const readCache = () => {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.temperature !== "number") return null;
    if (Date.now() - Number(parsed.savedAt || 0) > CACHE_TTL) return null;

    return parsed;
  } catch {
    return null;
  }
};

const WeatherBadge = () => {
  const [weather, setWeather] = useState(() => readCache());

  useEffect(() => {
    if (weather) return undefined;

    const controller = new AbortController();
    let mounted = true;

    fetch(WEATHER_URL, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!mounted || !data || !data.current) return;

        const next = {
          temperature: Math.round(Number(data.current.temperature_2m)),
          code: Number(data.current.weather_code),
          savedAt: Date.now(),
        };

        if (Number.isNaN(next.temperature)) return;

        setWeather(next);

        try {
          window.localStorage.setItem(CACHE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors.
        }
      })
      .catch(() => {
        // Weather is optional; stay silent on failure.
      });

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [weather]);

  if (!weather || typeof weather.temperature !== "number") {
    return null;
  }

  return (
    <span
      className="hidden items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-yellow-400 sm:inline-flex"
      title={`Rubavu: ${getWeatherLabel(weather.code)}`}
      aria-label={`Rubavu ubushyuhe ${weather.temperature} degrees Celsius`}
    >
      <span aria-hidden="true">{getWeatherIcon(weather.code)}</span>
      <span>Rubavu {weather.temperature}°C</span>
    </span>
  );
};

export default WeatherBadge;
