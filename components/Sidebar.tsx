import React from 'react';
import { useLocation } from 'react-router-dom';
import NavigationIcon from './NavigationIcon';

interface SidebarRoute {
  name: string;
  path: string;
  label: string;
  icon?: React.ReactNode;
}

interface SidebarProps {
  routes: SidebarRoute[];
  onNavigate: (path: string) => void;
}

/**
 * Sidebar Component
 * 
 * Desktop-only sidebar navigation with:
 * - Vertical icon layout
 * - Glass morphism design
 * - Smooth transitions and hover effects
 * - Proper spacing and alignment
 * - Fixed positioning
 * 
 * Only visible on desktop (md: breakpoint and above)
 */
const Sidebar: React.FC<SidebarProps> = ({ routes, onNavigate }) => {
  const location = useLocation();

  return (
    <aside 
      className={`
        hidden md:flex fixed left-0 top-16 bottom-0 w-20
        flex-col items-center py-8 gap-8
        bg-glass-100 border-r border-border-glass
        z-40 backdrop-blur-xl
        transition-all duration-300
      `}
      role="navigation"
      aria-label="Desktop sidebar navigation"
    >
      {/* Navigation Icons Container */}
      <div className="flex flex-col gap-8 items-center">
        {routes.map((route) => (
          <div
            key={route.name}
            className="group relative"
            role="menuitem"
          >
            <NavigationIcon 
              name={route.name}
              label={route.label}
              active={location.pathname === route.path}
              onClick={() => onNavigate(route.path)}
              icon={route.icon}
            />
            
            {/* Tooltip on hover */}
            <div 
              className={`
                absolute left-full top-1/2 -translate-y-1/2 ml-4
                px-3 py-1.5 rounded-lg text-sm font-medium
                bg-glass-200 text-strong border border-border-glass
                opacity-0 group-hover:opacity-100
                pointer-events-none transition-opacity duration-200
                whitespace-nowrap
                shadow-lg shadow-black/10
              `}
            >
              {route.label}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};

export default Sidebar;
