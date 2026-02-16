import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../i18n/useTranslation';

interface FloatingAction {
  id: string;
  icon: React.ReactNode;
  label: string;
  action: () => void | Promise<void>;
  color?: string;
}

/**
 * FloatingActionMenu Component
 * 
 * A Material Design-inspired floating action button menu with expandable quick actions.
 * Features:
 * - Smooth expand/collapse animations
 * - Multiple quick action buttons (calls, visits, settings, notifications)
 * - Glass morphism design
 * - Touch-friendly circular buttons
 * - Auto-close on action or outside click
 * - Mobile and desktop responsive
 * 
 * The menu appears as a floating button in the bottom-right corner
 */
const FloatingActionMenu: React.FC = () => {
  const navigate = useNavigate();
  const { language } = useTranslation();
  const isRTL = language === 'ar';

  const [isOpen, setIsOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const actions: FloatingAction[] = [
    {
      id: 'quick-call',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
        </svg>
      ),
      label: 'مكالمة سريعة',
      action: () => navigate('/customers'),
      color: 'from-green-500 to-green-600',
    },
    {
      id: 'quick-visit',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <path d="m9 15 2 2 4-4"/>
        </svg>
      ),
      label: 'زيارة سريعة',
      action: () => navigate('/customers'),
      color: 'from-blue-500 to-blue-600',
    },
    {
      id: 'previous-visits',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
      ),
      label: 'الزيارات السابقة',
      action: () => navigate('/visits'),
      color: 'from-purple-500 to-purple-600',
    },
    {
      id: 'settings',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
      ),
      label: 'الإعدادات',
      action: () => navigate('/settings'),
      color: 'from-orange-500 to-orange-600',
    },
  ];

  // Calculate positions for action buttons in a vertical column upwards
  const getActionPosition = (index: number) => {
    const offset = 72; // Distance between buttons
    const y = -(index + 1) * offset; // Stack upwards from the main FAB
    return { x: 0, y };
  };

  const handleActionClick = useCallback(async (action: FloatingAction) => {
    setIsAnimating(true);
    await action.action();
    setIsOpen(false);
    setTimeout(() => setIsAnimating(false), 300);
  }, []);

  const handleClose = useCallback(() => {
    if (isOpen) {
      setIsOpen(false);
      setIsAnimating(true);
      setTimeout(() => setIsAnimating(false), 300);
    }
  }, [isOpen]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-fab-menu]')) {
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isOpen, handleClose]);

  // Close menu on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, handleClose]);

  return (
    <div 
      data-fab-menu
      className={`fixed ${isRTL ? 'left-4' : 'right-4'} bottom-24 md:bottom-8 z-30`}
    >
      {/* Action Buttons */}
      {(isOpen || isAnimating) && (
        <div className="absolute bottom-0 w-24 h-96 pointer-events-none">
          {actions.map((action, index) => {
            const { x, y } = getActionPosition(index);
            const scale = isOpen ? 1 : 0.3;
            const opacity = isOpen ? 1 : 0;

            return (
              <button
                key={action.id}
                onClick={() => handleActionClick(action)}
                className={`
                  absolute bottom-0 left-1/2 -translate-x-1/2
                  w-14 h-14 rounded-full
                  flex items-center justify-center
                  bg-gradient-to-br ${action.color}
                  text-white shadow-lg shadow-black/20
                  hover:shadow-xl hover:shadow-black/30
                  transition-all duration-300
                  group pointer-events-auto
                  hover:scale-110
                `}
                style={{
                  transform: `translate(${isRTL ? -x : x}px, ${y}px) scale(${scale})`,
                  opacity: opacity,
                  transitionProperty: 'transform, opacity',
                  transitionDuration: '300ms',
                  transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
                title={action.label}
                aria-label={action.label}
              >
                <span className="flex items-center justify-center text-xl group-hover:scale-110 transition-transform">
                  {action.icon}
                </span>

                {/* Tooltip */}
                <div className={`
                  absolute ${isRTL ? 'right-20' : 'left-20'} top-1/2 -translate-y-1/2
                  px-3 py-1.5 rounded-lg bg-glass-200 text-strong text-sm font-medium
                  opacity-0 group-hover:opacity-100 pointer-events-none
                  transition-opacity duration-200 whitespace-nowrap
                  border border-border-glass
                `}>
                  {action.label}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Main FAB Button with Notifications Badge */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          relative isolate w-16 h-16 rounded-2xl
          flex items-center justify-center
          transition-all duration-300 ease-out
          hover:scale-105
          active:scale-95
          group overflow-hidden
        `}
        title="القائمة السريعة"
        aria-label="القائمة السريعة"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        {/* Plus Icon with modern morph animation */}
        <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="blue" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
  <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
  <path d="M5 3v4"/><path d="M3 5h4"/><path d="M21 17v4"/><path d="M19 19h4"/>
</svg>
      </button>

      {/* Backdrop overlay when open */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-20"
          onClick={handleClose}
          style={{ pointerEvents: 'none' }}
        />
      )}
    </div>
  );
};

export default FloatingActionMenu;
