import React from 'react';
import { useLocation } from 'react-router-dom';
import NavigationIcon from './NavigationIcon';

interface BottomNavigationRoute {
  name: string;
  path: string;
  label: string;
  icon?: React.ReactNode;
}

interface BottomNavigationProps {
  routes: BottomNavigationRoute[];
  onNavigate: (path: string) => void;
  onAIVoiceClick?: () => void;
}

const BottomNavigation: React.FC<BottomNavigationProps> = ({ routes, onNavigate }) => {
  const location = useLocation();
  const visibleRoutes = routes.slice(0, 5);

  return (
    <>
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-40 px-2 pb-2"
        role="navigation"
        aria-label="Mobile navigation"
      >
        <div className="relative h-20 rounded-3xl border border-border-glass bg-glass-100/80 shadow-2xl shadow-black/10 backdrop-blur-2xl transition-all duration-300">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/30" />
          <div className="pointer-events-none absolute inset-x-8 top-0 h-12 rounded-full bg-white/10 blur-xl" />
          <div className="pointer-events-none absolute -top-6 left-1/2 h-12 w-36 -translate-x-1/2 rounded-full bg-white/10 blur-2xl" />

          <div className="relative flex h-full w-full items-center justify-between px-2 sm:px-4">
            {visibleRoutes.map((route) => (
              <div key={route.name} className="flex min-w-0 items-center justify-center">
                <NavigationIcon
                  name={route.name}
                  label={route.label}
                  active={location.pathname === route.path}
                  onClick={() => onNavigate(route.path)}
                  icon={route.icon}
                />
              </div>
            ))}
          </div>
        </div>
      </nav>

      <div
        className="md:hidden fixed inset-x-0 bottom-0 pointer-events-none z-30"
        style={{ paddingBottom: 'max(0px, env(safe-area-inset-bottom))' }}
      />
    </>
  );
};

export default BottomNavigation;
