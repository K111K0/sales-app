import { useCallback, useEffect, useState } from 'react';
import { applyPwaManifest, PwaAppTarget } from '../utils/pwaManifest';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const isStandaloneDisplayMode = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches || Boolean((window.navigator as any).standalone);
};

const INSTALL_RECORD_KEY = 'salespro-pwa-installed';
const INSTALL_TARGET_KEY_PREFIX = 'salespro-pwa-installed-';

const hasInstallRecord = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(INSTALL_RECORD_KEY) === '1';
  } catch {
    return false;
  }
};

export const usePwaInstall = (defaultTarget: PwaAppTarget = 'sales') => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => isStandaloneDisplayMode());
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandaloneDisplayMode() || hasInstallRecord());
  const [installTarget, setInstallTargetState] = useState<PwaAppTarget>(defaultTarget);

  const persistInstalledState = useCallback((target: PwaAppTarget) => {
    try {
      localStorage.setItem(INSTALL_RECORD_KEY, '1');
      localStorage.setItem(`${INSTALL_TARGET_KEY_PREFIX}${target}`, '1');
    } catch {
      // Ignore storage failures in strict environments.
    }
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      persistInstalledState(installTarget);
      setIsInstalled(true);
      setIsStandalone(isStandaloneDisplayMode());
      setDeferredPrompt(null);
    };

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = () => {
      const nextStandalone = isStandaloneDisplayMode();
      setIsStandalone(nextStandalone);
      if (nextStandalone) {
        setIsInstalled(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    mediaQuery.addEventListener('change', handleDisplayModeChange);

    const standalone = isStandaloneDisplayMode();
    setIsStandalone(standalone);
    setIsInstalled(standalone || hasInstallRecord());

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
      mediaQuery.removeEventListener('change', handleDisplayModeChange);
    };
  }, [installTarget, persistInstalledState]);

  const setInstallTarget = useCallback((target: PwaAppTarget) => {
    setInstallTargetState(target);
    applyPwaManifest(target);
  }, []);

  const requestInstall = useCallback(async (target: PwaAppTarget = defaultTarget): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    setInstallTargetState(target);
    applyPwaManifest(target);

    if (!deferredPrompt || isInstalled) {
      return 'unavailable';
    }

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      persistInstalledState(target);
      setDeferredPrompt(null);
      setIsInstalled(true);
      return 'accepted';
    }

    return 'dismissed';
  }, [defaultTarget, deferredPrompt, isInstalled, persistInstalledState]);

  return {
    canInstall: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isStandalone,
    requestInstall,
    setInstallTarget
  };
};
