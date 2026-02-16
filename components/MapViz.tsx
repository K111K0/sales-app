import React, { useState } from 'react';
import { MapPoint, MapRoute } from '../types';
import { Flag, Navigation, MapPin } from 'lucide-react';

interface MapVizProps {
    points: MapPoint[];
    routes: MapRoute[];
    activeDate: string | null;
}

export const MapViz: React.FC<MapVizProps> = ({ points, routes, activeDate }) => {
    const [hoverPoint, setHoverPoint] = useState<MapPoint | null>(null);

    const filteredPoints = activeDate 
        ? points.filter(p => p.timestamp.toDateString() === activeDate)
        : points;

    const filteredRoutes = activeDate
        ? routes.filter(r => new Date(r.date).toDateString() === activeDate)
        : routes;

    return (
        <div className="w-full h-full relative bg-[#0f172a] rounded-xl overflow-hidden border border-white/10 group shadow-2xl">
            {/* Tactical Grid Background */}
            <div className="absolute inset-0 opacity-20" 
                 style={{ 
                     backgroundImage: 'linear-gradient(rgba(56,189,248,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.1) 1px, transparent 1px)', 
                     backgroundSize: '40px 40px' 
                 }}>
            </div>
            
            {/* Map SVG */}
            <svg 
                viewBox="0 0 100 100" 
                preserveAspectRatio="xMidYMid meet" 
                className="w-full h-full drop-shadow-[0_0_15px_rgba(56,189,248,0.2)]"
            >
                <defs>
                    {/* Heatmap Gradient */}
                    <radialGradient id="heatGradient" cx="0.5" cy="0.5" r="0.5">
                        <stop offset="0%" stopColor="#818cf8" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
                    </radialGradient>
                    
                    {/* Direction Arrow Marker */}
                    <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
                        <path d="M0,0 L0,6 L6,3 z" fill="#38bdf8" />
                    </marker>

                    {/* Start/End Markers for more tactical look */}
                    <filter id="glow">
                        <feGaussianBlur stdDeviation="1" result="coloredBlur"/>
                        <feMerge>
                            <feMergeNode in="coloredBlur"/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>
                </defs>

                {/* 1. Heatmap Layer (Pulsating) */}
                {filteredPoints.map((p, i) => (
                    <circle 
                        key={`heat-${i}`}
                        cx={p.x}
                        cy={p.y}
                        r={12}
                        fill="url(#heatGradient)"
                        opacity={activeDate ? 0.3 : 0.15}
                        style={{ mixBlendMode: 'screen' }}
                        className={activeDate ? "animate-pulse" : ""}
                    />
                ))}

                {/* 2. Route Path Layer with Arrows */}
                {filteredRoutes.map((route, i) => (
                    <g key={`route-${i}`}>
                        <polyline
                            points={route.points.map(p => `${p.x},${p.y}`).join(' ')}
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth={activeDate ? "0.8" : "0.4"}
                            strokeDasharray={activeDate ? "none" : "2 2"}
                            opacity={activeDate ? 0.9 : 0.5}
                            markerEnd="url(#arrow)"
                            filter="url(#glow)"
                        />
                        
                        {/* Start/End Flags for specific date */}
                        {activeDate && route.points.length > 0 && (
                            <>
                                {/* Start Point */}
                                <g transform={`translate(${route.points[0].x}, ${route.points[0].y})`}>
                                    <circle r="3" fill="#10b981" fillOpacity="0.3" className="animate-ping" />
                                    <circle r="1.5" fill="#10b981" stroke="#fff" strokeWidth="0.2" />
                                    <text y="-3" x="0" textAnchor="middle" fontSize="3" fill="#10b981" fontWeight="bold">START</text>
                                </g>

                                {/* End Point */}
                                <g transform={`translate(${route.points[route.points.length-1].x}, ${route.points[route.points.length-1].y})`}>
                                    <circle r="3" fill="#ef4444" fillOpacity="0.3" className="animate-ping" />
                                    <circle r="1.5" fill="#ef4444" stroke="#fff" strokeWidth="0.2" />
                                    <text y="-3" x="0" textAnchor="middle" fontSize="3" fill="#ef4444" fontWeight="bold">END</text>
                                </g>
                            </>
                        )}
                    </g>
                ))}

                {/* 3. Points Layer */}
                {filteredPoints.map((p, i) => {
                    const isSuccess = p.ref && 'successStatus' in p.ref && (p.ref.successStatus.includes('ناجحة') || p.ref.successStatus.includes('Successful'));
                    const isHovered = hoverPoint === p;
                    return (
                        <g key={`pt-${i}`} 
                           onMouseEnter={() => setHoverPoint(p)}
                           onMouseLeave={() => setHoverPoint(null)}
                           className="cursor-pointer"
                        >
                            <circle 
                                cx={p.x}
                                cy={p.y}
                                r={isHovered ? 3 : (activeDate ? 1.8 : 1.2)}
                                fill={isSuccess ? '#10b981' : '#f43f5e'}
                                stroke="#fff"
                                strokeWidth={isHovered ? 0.5 : 0.2}
                                className="transition-all duration-300 ease-out"
                            />
                            {/* Sequence Number if filtered by date */}
                            {activeDate && (
                                <text 
                                    x={p.x} 
                                    y={p.y + 0.5} 
                                    fontSize="1.5" 
                                    fill="#fff" 
                                    textAnchor="middle" 
                                    pointerEvents="none"
                                >
                                    {i + 1}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>

            {/* Hover Tooltip (Bottom Left) */}
            {hoverPoint && (
                <div className="absolute bottom-4 left-4 right-4 md:right-auto bg-slate-900/90 backdrop-blur-xl border border-white/20 p-4 rounded-xl text-xs z-50 shadow-2xl animate-fade-in max-w-xs">
                    <div className="flex items-start justify-between mb-2">
                         <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                             hoverPoint.ref && 'successStatus' in hoverPoint.ref && (hoverPoint.ref.successStatus.includes('ناجحة') || hoverPoint.ref.successStatus.includes('Successful')) 
                             ? 'bg-emerald-500/20 text-emerald-400' 
                             : 'bg-rose-500/20 text-rose-400'
                         }`}>
                             {hoverPoint.ref && 'result' in hoverPoint.ref ? hoverPoint.ref.result : 'Tracking Log'}
                         </span>
                         <span className="text-gray-400 font-mono">{hoverPoint.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                    <p className="font-bold text-strong text-sm mb-1 line-clamp-2">{(hoverPoint.ref as any).customer || 'Unknown Location'}</p>
                    <p className="text-gray-400 mb-2 flex items-center gap-1">
                        <MapPin size={10} />
                        {hoverPoint.lat.toFixed(5)}, {hoverPoint.lng.toFixed(5)}
                    </p>
                </div>
            )}

            {/* Tactical Legend (Top Right) */}
            <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md p-3 rounded-lg border border-white/10 text-[10px] space-y-2 shadow-xl">
                <div className="uppercase tracking-widest text-gray-500 text-[9px] mb-1 font-bold">Map Key</div>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div> 
                    <span className="text-gray-200">Converted</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]"></div> 
                    <span className="text-gray-200">No Deal</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-6 h-0.5 bg-sky-400 relative">
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-0 h-0 border-t-[3px] border-t-transparent border-l-[4px] border-l-sky-400 border-b-[3px] border-b-transparent"></div>
                    </div> 
                    <span className="text-gray-200">Route Flow</span>
                </div>
                 <div className="flex items-center gap-2 mt-2 pt-2 border-t border-white/10">
                    <div className="w-2 h-2 rounded-full bg-indigo-400/50 blur-[2px]"></div> 
                    <span className="text-gray-200">Activity Heat</span>
                </div>
            </div>

            {/* Map Controls / Info Overlay */}
            {!activeDate && (
                 <div className="absolute bottom-4 right-4 bg-indigo-600/20 backdrop-blur-sm border border-indigo-500/30 px-3 py-1 rounded-full text-[10px] text-indigo-200 flex items-center gap-2">
                     <span className="animate-pulse w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                     Live Tactical View
                 </div>
            )}
        </div>
    );
};
