import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useStore } from '../store';
import {
  getNotificationPermissionState,
  requestNativeNotificationPermission,
  showNativeNotification
} from '../utils/deviceNotifications';
import { getCurrentPosition } from '../utils/location';
import {
  getPwaLaunchUrl,
  getPwaTargetFromPath,
  getPwaTargetFromSearch,
  PwaAppTarget
} from '../utils/pwaManifest';

type LocationPermissionState = PermissionState | 'unknown';

const DISMISS_KEY_PREFIX = 'salespro-pwa-banner-dismissed-';
const REDIRECT_ONCE_KEY_PREFIX = 'salespro-pwa-open-redirect-';

const normalizeHashPath = (hashPath: string, target: PwaAppTarget): string => {
  if (!hashPath || hashPath === '/') return target === 'admin' ? '/admin' : '/dashboard';
  return hashPath.startsWith('/') ? hashPath : `/${hashPath}`;
};

const getInstallIntentUrl = (target: PwaAppTarget, hashPath: string): string => {
  const scopePath = target === 'admin' ? '/admin/' : '/sales/';
  const normalizedHashPath = normalizeHashPath(hashPath, target);
  return `${scopePath}?app=${target}&pwa=${target}&install=${target}#${normalizedHashPath}`;
};

const PwaExperienceBanner: React.FC = () => {
  const location = useLocation();
  const explicitTarget = getPwaTargetFromSearch(window.location.search);
  const target = explicitTarget || getPwaTargetFromPath(location.pathname);

  const { user, setUserLocation } = useStore();
  const { canInstall, isInstalled, isStandalone, requestInstall, setInstallTarget } = usePwaInstall(target);

  const [notificationPermission, setNotificationPermission] = useState(getNotificationPermissionState());
  const [locationPermission, setLocationPermission] = useState<LocationPermissionState>('unknown');
  const [hasRelatedInstall, setHasRelatedInstall] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [isEnablingServices, setIsEnablingServices] = useState(false);

  useEffect(() => {
    setInstallTarget(target);
  }, [target, setInstallTarget]);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(`${DISMISS_KEY_PREFIX}${target}`) === '1');
    } catch {
      setDismissed(false);
    }
  }, [target]);

  useEffect(() => {
    setNotificationPermission(getNotificationPermissionState());
  }, [location.key, target]);

  useEffect(() => {
    let cancelled = false;
    let permissionStatus: PermissionStatus | null = null;
    let onPermissionChange: (() => void) | null = null;

    const syncPermission = async () => {
      if (!navigator.permissions?.query) {
        if (!cancelled) setLocationPermission('unknown');
        return;
      }

      try {
        permissionStatus = await navigator.permissions.query({
          name: 'geolocation' as PermissionName
        });
        if (cancelled) return;

        setLocationPermission(permissionStatus.state);
        onPermissionChange = () => setLocationPermission(permissionStatus?.state || 'unknown');
        permissionStatus.addEventListener('change', onPermissionChange);
      } catch {
        if (!cancelled) setLocationPermission('unknown');
      }
    };

    void syncPermission();

    return () => {
      cancelled = true;
      if (permissionStatus && onPermissionChange) {
        permissionStatus.removeEventListener('change', onPermissionChange);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const detectRelatedInstall = async () => {
      let installed = false;
      const relatedAppsGetter = (
        navigator as Navigator & {
          getInstalledRelatedApps?: () => Promise<Array<{ id?: string; url?: string; platform?: string }>>;
        }
      ).getInstalledRelatedApps;

      try {
        installed =
          localStorage.getItem('salespro-pwa-installed') === '1' ||
          localStorage.getItem(`salespro-pwa-installed-${target}`) === '1';
      } catch {
        // Ignore storage errors and continue with runtime detection.
      }

      if (typeof relatedAppsGetter === 'function') {
        try {
          const relatedApps = await relatedAppsGetter.call(navigator);
          const expectedManifestId = target === 'admin' ? '/admin-db' : '/sales-app';
          if (relatedApps.some((app) => app.id === expectedManifestId)) {
            installed = true;
          }
        } catch {
          // Silent fallback when related-apps API is unavailable.
        }
      }

      if (!cancelled) {
        setHasRelatedInstall(installed);
      }
    };

    void detectRelatedInstall();
    return () => {
      cancelled = true;
    };
  }, [target, isInstalled]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const installTarget = params.get('install');
    if ((installTarget !== 'sales' && installTarget !== 'admin') || installTarget !== target) {
      return;
    }

    if (isInstalled || !canInstall) {
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        await requestInstall(installTarget);
      } finally {
        if (cancelled) return;
        const nextParams = new URLSearchParams(window.location.search);
        nextParams.delete('install');
        const nextSearch = nextParams.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [canInstall, isInstalled, requestInstall, target, location.key]);

  const shouldOfferOpenApp = useMemo(() => {
    return !isStandalone && (isInstalled || hasRelatedInstall);
  }, [hasRelatedInstall, isInstalled, isStandalone]);

  useEffect(() => {
    if (!shouldOfferOpenApp) return;

    const storageKey = `${REDIRECT_ONCE_KEY_PREFIX}${target}`;
    try {
      if (sessionStorage.getItem(storageKey) === '1') return;
      sessionStorage.setItem(storageKey, '1');
    } catch {
      // Continue even if session storage is unavailable.
    }

    const launchUrl = getPwaLaunchUrl(target, location.pathname);
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (currentUrl !== launchUrl) {
      window.location.replace(launchUrl);
    }
  }, [location.pathname, shouldOfferOpenApp, target]);

  const handleDismiss = useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(`${DISMISS_KEY_PREFIX}${target}`, '1');
    } catch {
      // Ignore storage errors.
    }
  }, [target]);

  const handleInstall = useCallback(async () => {
    setIsInstalling(true);
    try {
      if (canInstall) {
        await requestInstall(target);
        return;
      }
      window.location.assign(getInstallIntentUrl(target, location.pathname));
    } finally {
      setIsInstalling(false);
    }
  }, [canInstall, requestInstall, target, location.pathname]);

  const handleOpenApp = useCallback(() => {
    window.location.replace(getPwaLaunchUrl(target, location.pathname));
  }, [target, location.pathname]);

  const requestLocationPermission = useCallback(async (): Promise<boolean> => {
    try {
      const position = await getCurrentPosition();
      setUserLocation(position);
      setLocationPermission('granted');
      return true;
    } catch (error) {
      const errorCode = (error as { code?: number } | null)?.code;
      if (errorCode === 1) {
        setLocationPermission('denied');
      }
      return false;
    }
  }, [setUserLocation]);

  const handleEnableServices = useCallback(async () => {
    setIsEnablingServices(true);
    try {
      const nextNotificationPermission =
        notificationPermission === 'granted'
          ? 'granted'
          : await requestNativeNotificationPermission();

      setNotificationPermission(nextNotificationPermission);

      if (nextNotificationPermission === 'granted') {
        await showNativeNotification('SalesPro is ready', {
          body: 'Native notifications and background services are enabled.',
          icon: '/icons/icon-192x192.png',
          badge: '/icons/icon-192x192.png',
          tag: 'salespro-services-ready'
        });
      }

      await requestLocationPermission();
    } finally {
      setIsEnablingServices(false);
    }
  }, [notificationPermission, requestLocationPermission]);

  const needsInstall = !isInstalled;
  const needsNotification = notificationPermission === 'default';
  const needsLocation = !user.location && locationPermission !== 'granted';
  const shouldShowBanner =
    !dismissed && (needsInstall || needsNotification || needsLocation || shouldOfferOpenApp);

  if (!shouldShowBanner) {
    return null;
  }

  return (
    <div className="fixed inset-x-3 bottom-24 md:bottom-6 z-[90] md:left-auto md:w-[420px]">
      <div className="rounded-2xl border border-border-glass bg-glass-100/95 backdrop-blur-xl shadow-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-strong">App Services Setup</p>
            <p className="text-xs text-glass-muted">
              {target === 'admin'
                ? 'Admin mode install, notification, and location services'
                : 'Sales mode install, notification, and location services'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="text-glass-muted hover:text-strong transition-colors"
            aria-label="Dismiss PWA setup banner"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m18 6-12 12" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs text-glass-muted">
          <span>Install: {isInstalled ? 'Ready' : 'Required'}</span>
          <span>Notifications: {notificationPermission === 'granted' ? 'Granted' : 'Pending'}</span>
          <span>Location: {locationPermission === 'granted' || user.location ? 'Granted' : 'Pending'}</span>
          <span>Mode: {target === 'admin' ? 'Admin' : 'Sales'}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {needsInstall && (
            <button
              type="button"
              onClick={handleInstall}
              disabled={isInstalling}
              className="px-3 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-on-accent text-xs font-semibold disabled:opacity-60"
            >
              {isInstalling ? 'Installing...' : 'Install App'}
            </button>
          )}

          {(needsNotification || needsLocation) && (
            <button
              type="button"
              onClick={handleEnableServices}
              disabled={isEnablingServices}
              className="px-3 py-2 rounded-lg border border-border-glass bg-glass-200 hover:bg-glass-300 text-strong text-xs font-semibold disabled:opacity-60"
            >
              {isEnablingServices ? 'Requesting...' : 'Enable Notifications & Location'}
            </button>
          )}

          {shouldOfferOpenApp && (
            <button
              type="button"
              onClick={handleOpenApp}
              className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold"
            >
              Open Installed App
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PwaExperienceBanner;
