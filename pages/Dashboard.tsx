import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { api } from '../services/api';
import { generateDailyBriefingAudio, getGeminiDisabledReason, isGeminiConfigured } from '../services/gemini';
import { base64ToUint8Array, decodeAudioData } from '../utils/audio';
import { DashboardStats, Customer, Coordinates, Route } from '../types';
import { generateOptimizedRoutes } from '../utils/location';
import { useTranslation } from '../i18n/useTranslation';
import RouteCard from '../components/RouteCard';
import { useToast } from '../utils/useToast';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

// --- Components ---

const StatCard = ({ title, value, icon, gradient, onClick, subtitle }: { title: string; value: string | number; icon: React.ReactNode; gradient: string, onClick?: () => void; subtitle?: string }) => (
  <div 
    onClick={onClick}
    className={`bg-glass-100 border border-border-glass hover:bg-glass-200 cursor-pointer p-5 rounded-2xl relative overflow-hidden group transition-all ${onClick ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1' : ''}`}
  >
    <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${gradient} opacity-10 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110`} />
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-lg text-strong">
        {icon}
      </div>
      <h4 className="text-glass-muted text-sm font-medium">{title}</h4>
    </div>
    <div className="text-3xl font-bold text-strong">{value}</div>
    {subtitle && (
      <div className="text-xs text-glass-muted mt-1">{subtitle}</div>
    )}
    {onClick && (
        <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <svg className="text-strong/50 w-5 h-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </div>
    )}
  </div>
);

const RouteMapModal = ({ isOpen, onClose, route, userLocation }: { isOpen: boolean; onClose: () => void; route: Customer[], userLocation: Coordinates }) => {
    if (!isOpen) return null;

    // Calculate map bounds for SVG normalization
    const allPoints = [userLocation, ...route.map(c => c.location)].filter(Boolean);
    
    // Default safe bounds
    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    
    allPoints.forEach(p => {
        if(p.lat < minLat) minLat = p.lat;
        if(p.lat > maxLat) maxLat = p.lat;
        if(p.lng < minLng) minLng = p.lng;
        if(p.lng > maxLng) maxLng = p.lng;
    });

    // Add padding (10%)
    const latDiff = maxLat - minLat || 0.01;
    const lngDiff = maxLng - minLng || 0.01;
    minLat -= latDiff * 0.1; maxLat += latDiff * 0.1;
    minLng -= lngDiff * 0.1; maxLng += lngDiff * 0.1;

    const width = 100;
    const height = 100;

    const getX = (lng: number) => ((lng - minLng) / (maxLng - minLng)) * width;
    const getY = (lat: number) => height - ((lat - minLat) / (maxLat - minLat)) * height; // Invert Y for SVG

    const points = [userLocation, ...route.map(c => c.location)].filter(Boolean).map(p => ({
        x: getX(p.lng),
        y: getY(p.lat)
    }));
    
    // Generate path string
    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-glass-100 w-full max-w-2xl rounded-3xl border border-border-glass shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-border-glass flex justify-between items-center bg-glass-100">
                    <div>
                        <h2 className="text-xl font-bold text-strong">Optimized Route</h2>
                        <p className="text-sm text-glass-muted">Efficient path for {route.length} targets</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-glass-200 rounded-full transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Schematic Map */}
                    <div className="aspect-video bg-glass-200 rounded-2xl border border-border-glass relative overflow-hidden p-8 shadow-inner">
                        <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.06)_1px,transparent_1px)] bg-[size:20px_20px]"></div>
                        
                        <div className="absolute top-4 left-4 z-10 backdrop-blur-md px-3 py-1 rounded-lg border border-border-glass text-xs text-strong flex items-center gap-2">
                            <span className="w-2 h-2 bg-brand-500 rounded-full"></span> Start
                            <span className="w-2 h-2 bg-white border border-slate-500 rounded-full ml-2"></span> Stops
                        </div>

                        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full drop-shadow-xl overflow-visible">
                            {/* Path Line */}
                            <path d={pathD} fill="none" stroke="url(#gradient-line)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="animate-[dash_2s_linear_forwards]" strokeDasharray="1000" strokeDashoffset="1000"/>
                             <defs>
                                <linearGradient id="gradient-line" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#6366f1" />
                                <stop offset="100%" stopColor="#ec4899" />
                                </linearGradient>
                            </defs>

                            {/* Points */}
                            {points.map((p, i) => (
                                <g key={i}>
                                    <circle cx={p.x} cy={p.y} r={i === 0 ? "3" : "2"} fill={i === 0 ? "#6366f1" : "white"} stroke="#0f172a" strokeWidth="0.5" />
                                    {i > 0 && (
                                        <text x={p.x} y={p.y - 4} fontSize="3" fill="#0f172a" textAnchor="middle" fontWeight="bold">
                                            {i}
                                        </text>
                                    )}
                                </g>
                            ))}
                        </svg>
                    </div>

                    {/* Step by Step List */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-4 p-3 bg-glass-100 rounded-xl border border-border-glass/50 opacity-70">
                             <div className="w-8 h-8 rounded-full bg-brand-600 text-on-accent font-bold flex items-center justify-center shrink-0">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                             </div>
                             <div className="flex-1">
                                <h4 className="font-bold text-strong text-sm">Start Location</h4>
                                <p className="text-xs text-glass-muted">Current Position</p>
                             </div>
                        </div>
                        {route.map((customer, idx) => (
                            <div key={customer.id} className="flex items-center gap-4 p-4 bg-glass-100 rounded-xl border border-border-glass hover:bg-glass-200 transition-colors group">
                                <div className="w-8 h-8 rounded-full bg-brand-500 text-on-accent font-bold flex items-center justify-center shrink-0 shadow-lg group-hover:scale-110 transition-transform">
                                    {idx + 1}
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-bold text-strong">{customer.name}</h4>
                                    <p className="text-xs text-glass-muted">{customer.district}, {customer.area}</p>
                                </div>
                                <a 
                                    href={`https://www.google.com/maps/dir/?api=1&destination=${customer.location.lat},${customer.location.lng}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-2 text-glass-muted hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}


const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, customers, calls, setFilter, fetchCustomers, fetchCalls } = useStore();
  const toast = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [dailyNumbers, setDailyNumbers] = useState({
    visitsToday: 0,
    callsToday: 0,
    quotationsToday: 0,
    targetVisits: 0,
    targetCalls: 0,
    targetQuotations: 0,
    visitsProgress: 0,
    callsProgress: 0,
    quotationsProgress: 0
  });
  
  // Route Optimization State
  const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
  const [optimizedRoutes, setOptimizedRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);

  // AI Feature State
  const [isPlayingBriefing, setIsPlayingBriefing] = useState(false);
  const aiReady = isGeminiConfigured();
  const aiDisabledReason = getGeminiDisabledReason();

  useEffect(() => {
    // Initial fetch to ensure we have data for stats
    if(customers.length === 0) fetchCustomers();
    fetchCalls();
    api.getDashboardStats().then(setStats);
    api.getDailyNumbers().then(setDailyNumbers);
  }, []);

  useEffect(() => {
    api.getDashboardStats().then(setStats);
    api.getDailyNumbers().then(setDailyNumbers);
  }, [calls.length]);

  const handleNearbyClick = () => {
      setFilter('nearby');
      navigate('/customers');
  };

  const handleGenerateRoutes = async () => {
    if (!user.location) {
      toast.error("Please enable location services to optimize your route.");
      return;
    }
    setIsOptimizing(true);

    try {
      if (customers.length === 0) {
        await fetchCustomers();
      }

      const latestCustomers = useStore.getState().customers;
      const targets = latestCustomers.filter(c => c.isTarget);
      const customersForOptimization = targets.length > 0 ? targets : latestCustomers;

      if (customersForOptimization.length === 0) {
        toast.info("No assigned customers found to optimize.");
        return;
      }

      const routes = generateOptimizedRoutes(user.location, customersForOptimization);
      if (!routes.length) {
        toast.error("Unable to generate route with current data.");
        return;
      }

      setOptimizedRoutes(routes);
      setSelectedRoute(routes[0]);
      setIsRouteModalOpen(true);
      toast.success(`Generated ${routes.length} optimized route${routes.length > 1 ? 's' : ''}.`);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleDailyBriefing = async () => {
    if (!aiReady) {
      toast.error("AI is unavailable", aiDisabledReason || 'Gemini is not configured.');
      return;
    }

    if (isPlayingBriefing) return;
    setIsPlayingBriefing(true);

    try {
        const completion = stats?.targetCompletion || 0;
        const visits = stats?.totalVisits || 0;
        const nearby = stats?.nearbyCount || 0;
        const hour = new Date().getHours();
        
        let message = "";

        // 1. لو لسه مابدأش (بدل ذكر الصفر)
        if (visits === 0) {
            if (hour < 12) {
                message = `صباح الخير يا ${user.name}. لسه مابَدَأناش زيارات النهاردة، و فِيه ${nearby} عميل في محيطك الحالي. بالتوفيق في بداية يُومَك.`;
            } else {
                message = `يا ${user.name}، الوقت بيعدي وإحنا لسه مابدأناش الزيارات المطلوبة. ياريت نبدأ نتحرك على العملاء القريبين عشان نلحق نحقق نتيجة كويسة النهاردة.`;
            }
        } 
        // 2. لو الإنجاز بسيط والوقت متأخر (نبرة تشجيع مهنية)
        else if (completion < 40 && hour >= 15) {
            message = `مجهود جيد يا ${user.name}، لكن محتاجين نكثف الزيارات في الوقت المتبقي لأن نسبة الإنجاز لسه بعيدة عن التارجت. بالتوفيق في اللي جاي.`;
        }
        // 3. لو قرب يخلص واليوم بينتهي (تقدير للمجهود)
        else if (completion >= 80 && hour >= 15) {
            message = `ممتاز يا ${user.name}. إنت قربت جداً تقفل تارجت اليوم. خطوة كمان بسيطة وتخلص المهام المطلوبة بالكامل. بالتوفيق.`;
        }
        // 4. حالة الإنجاز المستمر (نبرة متابعة عادية)
        else {
            message = `تحياتي يا ${user.name}. إنت حالياً حققت ${visits} زيارة. كمل على نفس المستوى، وعندك ${nearby} عملاء في منطقتك حالياً. يومك موفق.`;
        }

        const audioBase64 = await generateDailyBriefingAudio(message);
        
        if (audioBase64) {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const ctx = new AudioContextClass({ sampleRate: 24000 });
            const buffer = await decodeAudioData(base64ToUint8Array(audioBase64), ctx, 24000);
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            source.start();
            source.onended = () => setIsPlayingBriefing(false);
        } else {
            setIsPlayingBriefing(false);
        }
    } catch (e: unknown) {
        console.error(e);
        setIsPlayingBriefing(false);
        const message = e instanceof Error ? e.message : '';
        toast.error("عفواً، تعذر تجهيز الملخص الصوتي حالياً.", message || undefined);
    }
};

  return (
    <div className="space-y-6 animate-in fade-in duration-500 relative">
      <div className="flex items-end justify-between ">
        <div>
          <h1 className="text-2xl font-bold text-strong">
            {t('dashboard.welcome', 'Welcome')}, {user.name && user.name.trim() !== '' ? user.name : t('common.user', 'Sales Rep')} 👋
          </h1>
        </div>
        <LanguageSwitcher />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Double width for total completion */}
        <div style={{ gridColumn: 'span 2' }}>
          <StatCard
            title={t('dashboard.totalCompletion', 'Today\'s Progress')}
            value={(() => {
              const completion = Math.max(
                dailyNumbers.visitsProgress,
                Math.max(dailyNumbers.callsProgress, dailyNumbers.quotationsProgress)
              );
              return `${completion}%`;
            })()}
            gradient="from-emerald-500 to-teal-500"
            icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>}
            subtitle={`Visits: ${dailyNumbers.visitsToday}/${dailyNumbers.targetVisits} | Calls: ${dailyNumbers.callsToday}/${dailyNumbers.targetCalls} | Quotes: ${dailyNumbers.quotationsToday}/${dailyNumbers.targetQuotations}`}
          />
        </div>
        <StatCard 
          title={t('dashboard.visitsCompleted', 'Visits Today')} 
          value={dailyNumbers.visitsToday} 
          subtitle={`Target: ${dailyNumbers.targetVisits} (${dailyNumbers.visitsProgress}%)`}
          gradient="from-blue-500 to-cyan-500"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>}
        />
        <StatCard 
          title={t('dashboard.callsCompleted', 'Calls Today')} 
          value={dailyNumbers.callsToday} 
          subtitle={`Target: ${dailyNumbers.targetCalls} (${dailyNumbers.callsProgress}%)`}
          gradient="from-orange-500 to-red-500"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>}
        />
        <StatCard 
          title={t('dashboard.quotationsCompleted', 'Quotations Today')} 
          value={dailyNumbers.quotationsToday} 
          subtitle={`Target: ${dailyNumbers.targetQuotations} (${dailyNumbers.quotationsProgress}%)`}
          gradient="from-purple-500 to-fuchsia-500"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16v16H4z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h6"/></svg>}
        />
      </div>

      <div className="bg-glass-100 border border-border-glass rounded-2xl p-6">
        <h2 className="text-lg font-bold text-strong mb-4">{t('dashboard.quickActions', 'Quick Actions')}</h2>
        <div className="grid grid-cols-2 gap-3">
          <button 
            onClick={handleGenerateRoutes}
            disabled={isOptimizing}
            aria-label={t('dashboard.startRoute', 'Optimize Route')}
            data-tour="dashboard-route-optimize-button"
            className="p-4 rounded-xl hover:bg-glass-300 border border-border-glass transition-colors text-left group disabled:opacity-50"
          >
            <div className="bg-brand-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-3 group-hover:bg-brand-500 group-hover:text-on-accent transition-colors text-brand-400">
               {isOptimizing ? (
                   <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
               ) : (
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
               )}
            </div>
            <div className="font-semibold text-strong">{isOptimizing ? t('messages.processing', 'Calculating...') : t('dashboard.startRoute', 'Route Optimization')}</div>
            <div className="text-xs text-glass-muted mt-1">{t('dashboard.mapTargets', 'Map Targets')}</div>
          </button>
          
          <button 
            onClick={() => navigate('/visits')}
            aria-label={t('navigation.visits', 'View Visits')}
            className="p-4 rounded-xl  hover:bg-glass-300 border border-border-glass transition-colors text-left group"
          >
            <div className="bg-emerald-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-3 group-hover:bg-emerald-500 group-hover:text-on-accent transition-colors text-emerald-400">
               <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
            </div>
            <div className="font-semibold text-strong">{t('navigation.visits', 'Visits')}</div>
            <div className="text-xs text-glass-muted mt-1">{t('dashboard.viewScheduled', 'View scheduled visits')}</div>
          </button>

          {/* New AI Actions */}
          <button 
            onClick={handleDailyBriefing}
            disabled={!aiReady || isPlayingBriefing}
            aria-label={t('analytics.overview', 'Daily Briefing')}
            className="p-4 rounded-xl  hover:bg-glass-300 border border-border-glass transition-colors text-left group disabled:opacity-50"
            title={!aiReady ? aiDisabledReason || 'AI is unavailable' : undefined}
          >
            <div className="bg-purple-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-3 group-hover:bg-purple-500 group-hover:text-on-accent transition-colors text-purple-400">
               {isPlayingBriefing ? (
                   <div className="w-3 h-3 bg-current rounded-full animate-ping"></div>
               ) : (
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
               )}
            </div>
            <div className="font-semibold text-strong">
              {!aiReady
                ? t('analytics.overview', 'AI Unavailable')
                : isPlayingBriefing
                  ? t('messages.playing', 'Playing...')
                  : t('analytics.overview', 'Daily Briefing')}
            </div>
            <div className="text-xs text-glass-muted mt-1">
              {!aiReady
                ? t('analytics.overview', 'Set VITE_GEMINI_API_KEY')
                : t('analytics.overview', 'AI Audio Summary')}
            </div>
          </button>

          <button 
            onClick={() => navigate('/chat')}
            aria-label={t('navigation.chat', 'AI Assistant')}
            className="p-4 rounded-xl  hover:bg-glass-300 border border-border-glass transition-colors text-left group"
          >
            <div className="bg-orange-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-3 group-hover:bg-orange-500 group-hover:text-on-accent transition-colors text-orange-400">
               <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3h18v18H3z"/><path d="M3 9h18"/><path d="M9 3v18"/></svg>
            </div>
            <div className="font-semibold text-strong">{t('navigation.chat', 'AI Assistant')}</div>
            <div className="text-xs text-glass-muted mt-1">{t('dashboard.aiSupport', 'Ask for sales guidance')}</div>
          </button>
        </div>
      </div>

      {/* Show route cards if available */}
      {optimizedRoutes.length > 0 && (
        <div className="mt-8" data-tour="dashboard-routes-section">
          <h2 className="text-lg font-bold text-strong mb-4">{t('dashboard.optimizedRoutes', 'Optimized Routes')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {optimizedRoutes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                isSelected={selectedRoute?.id === route.id}
                onClick={(r) => {
                  setSelectedRoute(r);
                  setIsRouteModalOpen(true);
                }}
                onViewMap={(r) => {
                  setSelectedRoute(r);
                  setIsRouteModalOpen(true);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Show modal for selected route */}
      {selectedRoute && user.location && (
        <RouteMapModal
          isOpen={isRouteModalOpen}
          onClose={() => setIsRouteModalOpen(false)}
          route={selectedRoute.customers}
          userLocation={user.location}
        />
      )}
    </div>
  );
};

export default Dashboard;
