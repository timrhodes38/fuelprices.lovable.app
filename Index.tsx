import { useState, useEffect, useMemo, useCallback } from "react";
import { Fuel, MapPin, Loader2, AlertCircle, ArrowUpDown, List, Map, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import StationCard from "@/components/StationCard";
import StationMap from "@/components/StationMap";
import MotStationCard from "@/components/MotStationCard";
import MotStationMap from "@/components/MotStationMap";
import LocationSearch from "@/components/LocationSearch";
import VehicleLookup from "@/components/VehicleLookup";
import { useFavourites } from "@/hooks/useFavourites";
import {
  FuelStation,
  FuelType,
  fuelTypeLabels,
  fetchNearbyStations,
} from "@/lib/fuelData";
import { MotStation, fetchNearbyMotStations } from "@/lib/motStations";

type SortBy = "distance" | "price";
type ViewMode = "list" | "map";
type AppMode = "fuel" | "mot";

const Index = () => {
  const [stations, setStations] = useState<FuelStation[]>([]);
  const [motStations, setMotStations] = useState<MotStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFuel, setSelectedFuel] = useState<FuelType>("E10");
  const [sortBy, setSortBy] = useState<SortBy>("distance");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [appMode, setAppMode] = useState<AppMode>("fuel");
  const [userLocation, setUserLocation] = useState({ lat: 51.5074, lng: -0.1278 });
  const [locationLabel, setLocationLabel] = useState("");
  const [locating, setLocating] = useState(false);
  const { favourites, toggleFavourite, isFavourite } = useFavourites();

  const loadStations = useCallback(async (lat: number, lng: number) => {
    setLoading(true);
    setError(null);
    try {
      if (appMode === "fuel") {
        const data = await fetchNearbyStations(lat, lng);
        setStations(data);
      } else {
        const data = await fetchNearbyMotStations(lat, lng);
        setMotStations(data);
      }
    } catch (err) {
      console.error("Failed to fetch stations:", err);
      setError(appMode === "fuel"
        ? "Failed to load fuel prices. Please try again."
        : "Failed to load MOT stations. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [appMode]);

  useEffect(() => {
    if (!navigator.geolocation) {
      loadStations(51.5074, -0.1278);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setUserLocation({ lat, lng });
        loadStations(lat, lng);
      },
      () => {
        loadStations(51.5074, -0.1278);
      }
    );
  }, [loadStations]);

  const handleLocationSelect = useCallback((lat: number, lng: number, label: string) => {
    setUserLocation({ lat, lng });
    setLocationLabel(label);
    loadStations(lat, lng);
  }, [loadStations]);

  const handleUseMyLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setUserLocation({ lat, lng });
        setLocationLabel("");
        loadStations(lat, lng);
        setLocating(false);
      },
      () => setLocating(false)
    );
  }, [loadStations]);

  const sortedStations = useMemo(() => {
    const copy = [...stations];
    if (sortBy === "price") {
      copy.sort((a, b) => {
        const priceA = a.fuelPrices.find((f) => f.type === selectedFuel)?.price ?? 999;
        const priceB = b.fuelPrices.find((f) => f.type === selectedFuel)?.price ?? 999;
        return priceA - priceB;
      });
    }
    copy.sort((a, b) => {
      const aFav = favourites.has(a.id) ? 0 : 1;
      const bFav = favourites.has(b.id) ? 0 : 1;
      return aFav - bFav;
    });
    return copy;
  }, [stations, sortBy, selectedFuel, favourites]);

  const fuelTypes: FuelType[] = ["E10", "E5", "B7_STANDARD", "B7_PREMIUM"];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="container max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <Fuel className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">FuelFinder</h1>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  Live prices · Gov.uk data
                </p>
              </div>
            </div>
            <div className="flex rounded-lg border border-border overflow-hidden">
              <button
                onClick={() => setViewMode("list")}
                className={`px-3 py-1.5 flex items-center gap-1.5 text-xs font-medium transition-colors ${
                  viewMode === "list"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:bg-muted"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List
              </button>
              <button
                onClick={() => setViewMode("map")}
                className={`px-3 py-1.5 flex items-center gap-1.5 text-xs font-medium transition-colors ${
                  viewMode === "map"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:bg-muted"
                }`}
              >
                <Map className="w-3.5 h-3.5" />
                Map
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-2xl mx-auto px-4 py-5">
        <div className="mb-4">
          <LocationSearch
            onLocationSelect={handleLocationSelect}
            currentLabel={locationLabel}
            onUseMyLocation={handleUseMyLocation}
            locating={locating}
          />
        </div>

        <div className="mb-4">
          <VehicleLookup onFuelTypeDetected={(fuelType) => {
            const ft = fuelType.toUpperCase();
            if (ft.includes("PETROL") || ft.includes("GASOLINE")) setSelectedFuel("E10");
            else if (ft.includes("DIESEL")) setSelectedFuel("B7_STANDARD");
          }} />
        </div>

        {/* Mode toggle: Fuel vs MOT */}
        <div className="flex gap-2 mb-4">
          <Button
            variant={appMode === "fuel" ? "default" : "outline"}
            size="sm"
            className="gap-1.5 flex-1"
            onClick={() => setAppMode("fuel")}
          >
            <Fuel className="w-3.5 h-3.5" />
            Fuel Stations
          </Button>
          <Button
            variant={appMode === "mot" ? "default" : "outline"}
            size="sm"
            className="gap-1.5 flex-1"
            onClick={() => setAppMode("mot")}
          >
            <Wrench className="w-3.5 h-3.5" />
            MOT Stations
          </Button>
        </div>

        {/* Fuel type filter - only in fuel mode */}
        {appMode === "fuel" && (
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
            {fuelTypes.map((type) => (
              <Badge
                key={type}
                variant={selectedFuel === type ? "default" : "secondary"}
                className="cursor-pointer whitespace-nowrap px-3 py-1.5 text-sm transition-colors"
                onClick={() => setSelectedFuel(type)}
              >
                {fuelTypeLabels[type]}
              </Badge>
            ))}
          </div>
        )}

        {appMode === "fuel" && viewMode === "list" && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {stations.length} stations found
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-muted-foreground"
              onClick={() => setSortBy(sortBy === "distance" ? "price" : "distance")}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortBy === "distance" ? "By distance" : `By ${fuelTypeLabels[selectedFuel]} price`}
            </Button>
          </div>
        )}

        {appMode === "mot" && viewMode === "list" && !loading && !error && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {motStations.length} MOT stations found
            </p>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">
              {appMode === "fuel" ? "Loading live fuel prices…" : "Finding MOT stations…"}
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
            <AlertCircle className="w-8 h-8 text-destructive" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button variant="outline" size="sm" onClick={() => loadStations(userLocation.lat, userLocation.lng)}>
              Retry
            </Button>
          </div>
        ) : appMode === "mot" ? (
          viewMode === "map" ? (
            <MotStationMap
              stations={motStations}
              userLat={userLocation.lat}
              userLng={userLocation.lng}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {motStations.map((station) => (
                <MotStationCard key={station.siteNumber} station={station} />
              ))}
            </div>
          )
        ) : viewMode === "map" ? (
          <StationMap
            stations={sortedStations}
            userLat={userLocation.lat}
            userLng={userLocation.lng}
            onMapClick={(lat, lng) => {
              setUserLocation({ lat, lng });
              setLocationLabel(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
              loadStations(lat, lng);
            }}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {sortedStations.map((station) => (
              <StationCard
                key={station.id}
                station={station}
                isFavourite={isFavourite(station.id)}
                onToggleFavourite={toggleFavourite}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
