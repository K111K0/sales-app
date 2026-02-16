import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { getCurrentPosition, calculateDistance } from '../utils/location';
import { api } from '../services/api';

interface LocationStatusProps {
  showModal?: boolean;
  onLocationGranted?: () => void;
}

let activeRequestId = 0;
const TRACK_INTERVAL_MS = 2 * 60 * 1000;
const MIN_TRACK_DISTANCE_KM = 0.05;

type GeolocationPermissionState = PermissionState | 'unknown';

const getGeolocationPermissionState = async (): Promise<GeolocationPermissionState> => {
  if (!navigator.permissions?.query) {
    return 'unknown';
  }

  try {
    const permissionStatus = await navigator.permissions.query({
      name: 'geolocation' as PermissionName
    });
    return permissionStatus.state;
  } catch {
    return 'unknown';
  }
};

const LocationStatus: React.FC<LocationStatusProps> = ({ showModal = true, onLocationGranted }) => {
  const { user, setUserLocation } = useStore();
  const [isRequesting, setIsRequesting] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const trackingRef = useRef<{ lastAt: number; lastLocation: { lat: number; lng: number } | null }>({
    lastAt: 0,
    lastLocation: null
  });

  const hasLocation = !!user.location;

  useEffect(() => {
    trackingRef.current = { lastAt: 0, lastLocation: null };
  }, [user.id]);

  useEffect(() => {
    if (user.location && !hasUserInteracted) {
      setHasUserInteracted(true);
    }
  }, [user.location, hasUserInteracted]);

  const pushLocationToSupabase = useCallback(
    async (
      location: { lat: number; lng: number },
      metadata?: { accuracy?: number; altitude?: number; heading?: number; speed?: number }
    ) => {
      if (!user.isAuthenticated) return;

      const now = Date.now();
      const lastLocation = trackingRef.current.lastLocation;
      const movedEnough = !lastLocation || calculateDistance(lastLocation, location) >= MIN_TRACK_DISTANCE_KM;
      const intervalElapsed = now - trackingRef.current.lastAt >= TRACK_INTERVAL_MS;

      if (!movedEnough && !intervalElapsed) {
        return;
      }

      const result = await api.trackLocation(location.lat, location.lng, metadata);
      if (result?.success === false) return;

      trackingRef.current = {
        lastAt: now,
        lastLocation: location
      };
    },
    [user.isAuthenticated]
  );

  const requestLocation = useCallback(async () => {
    // Prevent multiple simultaneous requests
    if (isRequesting) {
      return;
    }
    
    setIsRequesting(true);
    setLocationError(null);
    const requestId = ++activeRequestId;
    
    try {
      const loc = await getCurrentPosition();
      if (requestId !== activeRequestId) {
        return;
      }
      setUserLocation(loc);
      void pushLocationToSupabase(loc);
      if (onLocationGranted) {
        onLocationGranted();
      }
      setLocationError(null);
      setShowWarningModal(false);
      setRetryCount(0); // Reset retry count on success
    } catch (error: any) {
      if (requestId !== activeRequestId) {
        return;
      }
      if (hasLocation) {
        setShowWarningModal(false);
        return;
      }
      const errorCode = (error as { code?: number } | null)?.code;
      if (errorCode !== 1) {
        console.warn("Location permission denied or unavailable", error);
      }
      const errorMessage = error.message || 
        (error.code === 1 ? "You denied location access. Please enable it in browser settings or click 'Enable Location' to try again." :
         error.code === 2 ? "Location service is unavailable. Check your internet connection." :
         error.code === 3 ? "Location request timed out. Please try again." :
         "Unable to access location. Please check browser settings.");
      setLocationError(errorMessage);
      if (showModal) {
        setShowWarningModal(true);
      }
      setRetryCount(prev => prev + 1);
    } finally {
      if (requestId === activeRequestId) {
        setIsRequesting(false);
      }
    }
  }, [isRequesting, setUserLocation, pushLocationToSupabase, onLocationGranted, hasLocation, showModal]);

  useEffect(() => {
    if (!user.isAuthenticated || !navigator.geolocation) return;

    let watchId: number | null = null;
    let cancelled = false;

    const startWatch = async () => {
      const permissionState = await getGeolocationPermissionState();
      if (cancelled) return;

      if (permissionState === 'granted' && !hasUserInteracted) {
        setHasUserInteracted(true);
      }

      const canWatch =
        permissionState === 'granted' ||
        (hasUserInteracted && permissionState === 'unknown' && hasLocation);

      if (!canWatch) {
        return;
      }

      watchId = navigator.geolocation.watchPosition(
        (position) => {
          if (cancelled) return;
          const liveLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };

          setUserLocation(liveLocation);
          void pushLocationToSupabase(liveLocation, {
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude ?? undefined,
            heading: position.coords.heading ?? undefined,
            speed: position.coords.speed ?? undefined
          });
        },
        (error) => {
          if (error.code !== 1) {
            console.warn('Location watch failed', error);
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 60000,
          timeout: 20000
        }
      );
    };

    void startWatch();

    return () => {
      cancelled = true;
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [user.isAuthenticated, hasLocation, hasUserInteracted, setUserLocation, pushLocationToSupabase]);

  const handleRetry = (e?: React.MouseEvent) => {
    // Stop event propagation to prevent triggering parent onClick
    if (e) {
      e.stopPropagation();
    }
    setHasUserInteracted(true);
    setShowWarningModal(false);
    // Add small delay to ensure modal closes before requesting
    setTimeout(() => {
      requestLocation();
    }, 1000);
  };

  const handleDismiss = (e: React.MouseEvent) => {
    // Stop event propagation
    e.stopPropagation();
    setShowWarningModal(false);
  };

  const handleLEDClick = (e: React.MouseEvent) => {
    // Stop event propagation
    e.stopPropagation();
    setHasUserInteracted(true);
    if (!hasLocation && !isRequesting) {
      requestLocation();
    }
  };

  if (!user.isAuthenticated) {
    return null;
  }

  return (
    <>
      {/* LED Status Indicator - Clickable to retry */}
      <div 
        className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
        onClick={handleLEDClick}
        title={hasLocation ? 'Location Active (Click to refresh)' : 'Location Inactive (Click to enable)'}
      >
        <div 
          className={`w-3 h-3 rounded-full transition-all ${
            hasLocation 
              ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50 animate-pulse' 
              : isRequesting
              ? 'bg-yellow-500 shadow-lg shadow-yellow-500/50 animate-pulse'
              : 'bg-red-500 shadow-lg shadow-red-500/50'
          }`}
        />
        <span className="text-xs text-glass-muted hidden sm:inline">
          {hasLocation ? 'GPS Active' : isRequesting ? 'Requesting...' : 'GPS Offline'}
        </span>
      </div>

      {/* Warning Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300" onClick={handleDismiss}>
          <div className="bg-glass-100 border border-border-glass rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in duration-300" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-400">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-strong mb-2">Location Required</h3>
                <p className="text-glass-muted text-sm mb-4">
                  This app requires location access to function properly. Location is needed for:
                </p>
                <ul className="text-sm text-glass-muted space-y-1 mb-4 list-disc list-inside">
                  <li>Finding nearby customers</li>
                  <li>Route optimization</li>
                  <li>Geofence verification for check-ins</li>
                  <li>Distance calculations</li>
                </ul>
                {locationError && (
                  <p className="text-xs text-red-400 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                    {locationError}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={handleRetry}
                    disabled={isRequesting}
                    className="flex-1 px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:bg-brand-500/50 disabled:cursor-not-allowed text-on-accent rounded-lg font-medium transition-colors"
                  >
                    {isRequesting ? `Requesting... (${retryCount > 0 ? retryCount + 1 : 1})` : 'Enable Location'}
                  </button>
                  <button
                    onClick={handleDismiss}
                    className="px-4 py-2 bg-glass-200 hover:bg-glass-300 border border-border-glass text-glass-muted rounded-lg transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
                <p className="text-xs text-glass-muted mt-3">
                  {retryCount > 2 
                    ? "If location requests keep failing, please check your browser settings and ensure location permissions are enabled for this site."
                    : "You can enable location in your browser settings if you dismissed this."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default LocationStatus;


