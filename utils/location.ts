import { Coordinates, Customer, Route } from '../types';

/**
 * Calculates the distance between two coordinates in kilometers using the Haversine formula.
 */
export const calculateDistance = (
  coord1: Coordinates,
  coord2: Coordinates
): number => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(coord2.lat - coord1.lat);
  const dLon = deg2rad(coord2.lng - coord1.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(coord1.lat)) *
      Math.cos(deg2rad(coord2.lat)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
};

const deg2rad = (deg: number): number => {
  return deg * (Math.PI / 180);
};

export const formatDistance = (km: number): string => {
  if (km < 1) {
    return `${Math.round(km * 1000)}m`;
  }
  return `${km.toFixed(1)}km`;
};

export const getCurrentPosition = (): Promise<Coordinates> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    const toCoords = (position: GeolocationPosition): Coordinates => ({
      lat: position.coords.latitude,
      lng: position.coords.longitude
    });

    const requestPosition = (options: PositionOptions) =>
      new Promise<GeolocationPosition>((innerResolve, innerReject) => {
        const timeoutId = setTimeout(() => {
          innerReject(new Error('Geolocation request timed out'));
        }, options.timeout ?? 20000);

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            clearTimeout(timeoutId);
            innerResolve(pos);
          },
          (err) => {
            clearTimeout(timeoutId);
            innerReject(err);
          },
          options
        );
      });

    let attempts = 0;
    const maxAttempts = 2;

    (async () => {
      while (attempts < maxAttempts) {
        try {
          const precise = await requestPosition({
            enableHighAccuracy: attempts === 0,
            timeout: 20000,
            maximumAge: attempts === 0 ? 0 : 5 * 60 * 1000
          });
          const coords = toCoords(precise);
          if (attempts > 0) {
            console.warn('Precise location timed out; using fallback geolocation.');
          }
          resolve(coords);
          return;
        } catch (err) {
          const errorCode = (err as { code?: number } | null)?.code;
          if (errorCode === 1) {
            // Permission denied should not retry and should not flood the console.
            reject(err);
            return;
          }

          attempts++;
          if (attempts >= maxAttempts) {
            console.error('Geolocation error:', err);
            reject(err);
            return;
          }
        }
      }
    })();
  });
};

/**
 * Optimizes route using a Greedy Nearest Neighbor algorithm.
 * Start at user location -> find nearest target -> move there -> repeat.
 */
export const optimizeRoute = (startLocation: Coordinates, targets: Customer[]): Customer[] => {
  if (!targets.length) return [];
  
  let currentLocation = startLocation;
  // Create a copy to avoid mutating the original array
  const remaining = [...targets];
  const route: Customer[] = [];

  while (remaining.length > 0) {
    let nearestIndex = -1;
    let minDistance = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const dist = calculateDistance(currentLocation, remaining[i].location);
      if (dist < minDistance) {
        minDistance = dist;
        nearestIndex = i;
      }
    }

    if (nearestIndex !== -1) {
      const nextStop = remaining[nearestIndex];
      route.push(nextStop);
      currentLocation = nextStop.location; // Move current location to this stop for next iteration
      remaining.splice(nearestIndex, 1); // Remove from remaining
    } else {
      break; 
    }
  }

  return route;
};

/**
 * Optimizes single route using Greedy Nearest Neighbor algorithm.
 * Sorts customers by distance from current location (nearest to farthest).
 */
export const optimizeSingleRoute = (startLocation: Coordinates, targets: Customer[]): Customer[] => {
  if (!targets.length) return [];
  
  // Calculate distances for all targets from start location
  const targetsWithDistance = targets.map(customer => ({
    ...customer,
    distance: calculateDistance(startLocation, customer.location)
  }));

  // Greedy nearest neighbor from the start
  let currentLocation = startLocation;
  const remaining = [...targetsWithDistance];
  const route: Customer[] = [];

  while (remaining.length > 0) {
    let nearestIndex = -1;
    let minDistance = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const dist = calculateDistance(currentLocation, remaining[i].location);
      if (dist < minDistance) {
        minDistance = dist;
        nearestIndex = i;
      }
    }

    if (nearestIndex !== -1) {
      const nextStop = remaining[nearestIndex];
      route.push(nextStop);
      currentLocation = nextStop.location;
      remaining.splice(nearestIndex, 1);
    } else {
      break;
    }
  }

  return route;
};

/**
 * Calculates total distance for a route (sum of distances between consecutive customers).
 */
export const calculateRouteTotalDistance = (route: Customer[], startLocation: Coordinates): number => {
  if (route.length === 0) return 0;

  let totalDistance = 0;
  let currentLocation = startLocation;

  for (const customer of route) {
    totalDistance += calculateDistance(currentLocation, customer.location);
    currentLocation = customer.location;
  }

  return totalDistance;
};

/**
 * Estimates duration in minutes for a route (assuming average speed of 30km/h for city travel).
 */
export const estimateRouteDuration = (totalDistanceKm: number): number => {
  const AVERAGE_SPEED_KMH = 30; // City travel average
  const STOP_TIME_MINUTES = 30; // Average time spent at each customer
  const travelTimeMinutes = (totalDistanceKm / AVERAGE_SPEED_KMH) * 60;
  return Math.round(travelTimeMinutes + (STOP_TIME_MINUTES * 10)); // Rough estimate
};

/**
 * Generates multiple optimized routes from a list of target customers.
 * Maximum 15 customers per route.
 * Routes are ordered from nearest to farthest based on start location.
 */
export const generateOptimizedRoutes = (startLocation: Coordinates, targets: Customer[]): Route[] => {
  if (!targets.length) return [];

  const MAX_CUSTOMERS_PER_ROUTE = 15;
  const routes: Route[] = [];

  // First, separate targets into chunks of max 15 customers each
  // Sort targets by distance from start location to distribute them fairly
  const sortedTargets = [...targets].sort((a, b) => {
    const distA = calculateDistance(startLocation, a.location);
    const distB = calculateDistance(startLocation, b.location);
    return distA - distB;
  });

  // Create routes by chunking sorted targets
  for (let i = 0; i < sortedTargets.length; i += MAX_CUSTOMERS_PER_ROUTE) {
    const routeTargets = sortedTargets.slice(i, i + MAX_CUSTOMERS_PER_ROUTE);
    
    // Optimize each route chunk
    const optimizedRouteCustomers = optimizeSingleRoute(startLocation, routeTargets);
    
    const totalDistance = calculateRouteTotalDistance(optimizedRouteCustomers, startLocation);
    const estimatedDuration = estimateRouteDuration(totalDistance);

    const route: Route = {
      id: `route_${Date.now()}_${routes.length}`,
      routeNumber: routes.length + 1,
      customers: optimizedRouteCustomers,
      totalDistance,
      estimatedDuration,
      startLocation,
      isSelected: false
    };

    routes.push(route);
  }

  return routes;
};

