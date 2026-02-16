import React from 'react';
import { Route } from '../types';
import { formatDistance } from '../utils/location';

interface RouteCardProps {
  route: Route;
  isSelected: boolean;
  onClick: (route: Route) => void;
  onViewMap: (route: Route) => void;
}

const RouteCard: React.FC<RouteCardProps> = ({ route, isSelected, onClick, onViewMap }) => {
  const customerCount = route.customers.length;
  const avgDistancePerCustomer = (route.totalDistance / Math.max(customerCount, 1)).toFixed(1);
  const estimatedDurationLabel = route.estimatedDuration != null ? `${route.estimatedDuration}m` : '—';

  return (
    <div
      onClick={() => onClick(route)}
      data-tour="dashboard-route-card"
      className={`p-5 rounded-2xl border-2 transition-all cursor-pointer group ${
        isSelected
          ? 'bg-brand-500/20 border-brand-500 shadow-lg shadow-brand-500/20'
          : 'bg-glass-100 border-border-glass hover:border-brand-400 hover:bg-glass-200'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-bold text-strong">Route {route.routeNumber}</h3>
            {isSelected && (
              <div className="px-2 py-0.5 bg-brand-500 text-on-accent text-xs font-semibold rounded-full">
                Selected
              </div>
            )}
          </div>
          <p className="text-sm text-glass-muted">
            {customerCount} {customerCount === 1 ? 'customer' : 'customers'} to visit
          </p>
        </div>
        <button
          onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.stopPropagation();
            onViewMap(route);
            // Create Google Maps URL with all stops as path segments
            const stops = route.customers.map(c => `${c.location.lat},${c.location.lng}`);
            // Optionally, include the start location if available
            const start = route.startLocation ? `${route.startLocation.lat},${route.startLocation.lng}` : stops[0];
            const mapsUrl = `https://www.google.com/maps/dir/${[start, ...stops].join('/')}`;
            window.open(mapsUrl, '_blank');
          }}
          aria-label="Open route in Google Maps"
          className="p-2 text-glass-muted hover:text-blue-400 hover:bg-blue-400/10 bg-gray-200 text-strong rounded-lg transition-colors opacity-1 group-hover:opacity-100"
          title="Open route in Google Maps"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="3 11 22 2 13 21 11 13 3 11" />
          </svg>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-glass-200 rounded-lg p-3 text-center">
          <div className="text-xs text-glass-muted mb-1">Total Distance</div>
          <div className="text-lg font-bold text-strong">{formatDistance(route.totalDistance)}</div>
        </div>
        <div className="bg-glass-200 rounded-lg p-3 text-center">
          <div className="text-xs text-glass-muted mb-1">Avg per Stop</div>
          <div className="text-lg font-bold text-strong">{formatDistance(parseFloat(avgDistancePerCustomer))}</div>
        </div>
        <div className="bg-glass-200 rounded-lg p-3 text-center">
          <div className="text-xs text-glass-muted mb-1">Est. Time</div>
          <div className="text-lg font-bold text-strong">{estimatedDurationLabel}</div>
        </div>
      </div>

      {/* Customer List Preview */}
      <div className="space-y-2" data-tour="dashboard-route-description">
        <div className="text-xs font-semibold text-glass-muted uppercase tracking-wider">
          Optimized Order
        </div>
        <div className="space-y-1 max-h-40 overflow-y-auto custom-scrollbar">
          {route.customers.map((customer, idx) => (
            <div key={customer.id} className="flex items-start gap-2 text-sm p-2 rounded-lg hover:bg-glass-200 transition-colors">
              <div className="w-6 h-6 rounded-full bg-brand-500 text-on-accent text-xs font-bold flex items-center justify-center flex-shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-strong font-medium truncate">{customer.name}</div>
                <div className="text-xs text-glass-muted">{customer.district}</div>
              </div>
              <div className="text-xs text-glass-muted flex-shrink-0">
                {formatDistance(customer.distance || 0)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Selection checkbox visual indicator */}
      <div className="mt-4 pt-4 border-t border-border-glass/50 flex items-center justify-between">
        <div className="text-xs text-glass-muted">
          {isSelected ? '✓ Ready to start' : 'Click to select'}
        </div>
        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
          isSelected
            ? 'bg-brand-500 border-brand-500'
            : 'border-glass-muted hover:border-brand-400'
        }`}>
          {isSelected && (
            <svg
              className="w-3 h-3 text-strong"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
};

export default RouteCard;


