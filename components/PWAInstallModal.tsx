import React, { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PWAInstallModalProps {
  onClose?: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({ onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if app is already installed (running in standalone mode)
    const checkInstalled = () => {
      const isStandalonMode = window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true;
      setIsStandalone(isStandalonMode);
      setIsInstalled(isStandalonMode);
    };

    checkInstalled();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstalled(false);
      setIsVisible(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Show modal on first load if not installed
    const hasSeenPrompt = localStorage.getItem('pwa-prompt-shown');
    if (!hasSeenPrompt && !isStandalone && deferredPrompt) {
      setTimeout(() => setIsVisible(true), 1500);
      localStorage.setItem('pwa-prompt-shown', 'true');
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [deferredPrompt]);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsVisible(false);
      setIsInstalled(true);
    }
  };

  const handleStayOnWeb = () => {
    setIsVisible(false);
    localStorage.setItem('pwa-dismissed', 'true');
    if (onClose) onClose();
  };

  const handleOpenApp = () => {
    handleStayOnWeb();
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-2xl border border-slate-700 max-w-sm w-full transform transition-all duration-300 animate-scale-in">
        {/* Header with Close */}
        <div className="flex items-start justify-between p-5 border-b border-slate-700">
          <div>
            <h2 className="text-lg font-bold text-strong">Hello,There!</h2>
            <p className="text-xs text-slate-400 mt-1">install the app to get the best experience</p>
          </div>
          <button
            onClick={handleStayOnWeb}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1 -mr-1"
            aria-label="Close modal"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-5 py-4">
          {isInstalled ? (
            <div className="space-y-3">
              <div className="bg-gradient-to-r from-emerald-900/40 to-emerald-800/40 rounded-lg p-3 text-center border border-emerald-700/40">
                <p className="text-sm font-semibold text-emerald-300 mb-1">✓ App Installed</p>
                <p className="text-xs text-emerald-200/80">Access directly from your home screen</p>
              </div>
              <button
                onClick={handleOpenApp}
                className="w-full bg-gradient-to-r from-brand-500 to-purple-600 text-on-accent font-semibold py-2 rounded-lg hover:shadow-lg hover:shadow-brand-500/30 transition-all text-sm"
              >
                Continue in App
              </button>
              <button
                onClick={handleStayOnWeb}
                className="w-full bg-slate-700 text-slate-100 font-semibold py-2 rounded-lg hover:bg-slate-600 transition-colors text-sm"
              >
                Stay on Web
              </button>
            </div>
          ) : (
            <div className="space-y-3">

              <div className="space-y-2">
                <button
                  onClick={handleInstall}
                  className="w-full bg-gradient-to-r from-brand-500 to-purple-600 text-on-accent font-semibold py-2 rounded-lg hover:shadow-lg hover:shadow-brand-500/30 transition-all text-sm"
                >
                  Install Now
                </button>
                <button
                  onClick={handleStayOnWeb}
                  className="w-full bg-slate-700 text-slate-100 font-semibold py-2 rounded-lg hover:bg-slate-600 transition-colors text-sm"
                >
                  Stay on Web
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .animate-scale-in {
          animation: scale-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};


