import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SectionId } from '../types';
import { MOCK_POLICIES } from '../constants';
import { supabase } from '../../../lib/supabase';
import PerformanceAnalytics from './PerformanceAnalytics';
import OrderFulfillmentOverview from './OrderFulfillmentOverview';
import NewKpiSchemeDashboard from './NewKpiSchemeDashboard';
import SalesTeamPerformance from './SalesTeamPerformance';
import PnblVault from './BNPLVault';
import ActivityLogsModal from './ActivityLogsModal';
import DashboardChat from './DashboardChat';
import QuotationGenerator from './QuotationGenerator';
import OrdersTable from './OrdersTable';
import CustomerAssignments from './CustomerAssignments';
import TargetsManager from './TargetsManager';
import UsersActivityMonitor from './UsersActivityMonitor';
import RolesPermissionsManager from './RolesPermissionsManager';
import ControlCenter from './ControlCenter';
import crmLogo from '../assets/crm.png';
import nazeelLogo from '../assets/nazeel-logo.svg';
import nazeelMarketplaceLogo from '../assets/nazeel.png';
import innocallsLogo from '../assets/innocalls.png';
import csCartLogo from '../assets/cs-cart.png';
import Intro from './Intro';
// TODO: Rebuild with fresh data service methods
// import { fetchAdminCsvTable } from '../services/performanceDataService';
// import { buildNormalizationLookups, normalizeActivities } from '../services/dataNormalizationService';
// import { buildActivitiesFromCSV, parseDate } from '../services/dashboardDataService';
import { fetchAllActivities, subscribeToActivities } from '../services/activityService';
import { PaginatedActivityList } from './PaginatedActivityList';
import { useChat } from '../context/ChatContext';
import { 
  Users, FileText, Settings, ArrowRight, TrendingUp, Activity, 
  Sparkles, ShieldCheck, Target, Eye, 
  Briefcase, Building, FileBadge, BookOpen,
  PieChart, Loader2
} from 'lucide-react';


interface SectionRendererProps {
  sectionId: SectionId;
}

const QuickLinkCard = ({ title, icon: Icon, iconProps, link, gradient }: any) => (
  <a href={link} className="card-glass p-6 rounded-xl group cursor-pointer relative overflow-hidden h-full flex flex-col justify-between hover:shadow-hover transition-shadow duration-300">
    <div className={`absolute top-0 right-0 w-24 h-24 bg-linear-to-br ${gradient} opacity-10 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-125`} />
    
    <div>
        <div className={`w-14 h-14 rounded-lg bg-linear-to-br ${gradient} flex items-center justify-center text-strong mb-6 shadow-default group-hover:scale-110 transition-transform duration-300`}>
        <Icon {...iconProps} size={26} />
        </div>
        <h3 className=" text-lg text-strong mb-2 leading-tight group-hover: transition-colors">{title}</h3>
    </div>
    
    <div className="flex items-center text-xs font-bold text-strong group-hover: transition-colors mt-4">
      <span>فتح النظام</span>
      <ArrowRight size={14} className="mr-1 rtl:rotate-180 transform group-hover:-translate-x-1 transition-transform" />
    </div>
  </a>
);

const StatCard = ({ title, value, icon: Icon, colorClass, trend, isLoading }: any) => (
  <div className="card-glass p-6 rounded-lg flex items-center gap-6 relative overflow-hidden group shadow-default">
    <div className={`absolute right-0 top-0 w-1 h-full ${colorClass}`} />
    <div className={`p-4 ${colorClass} rounded-lg text-strong group-hover:scale-110 transition-transform duration-300`}>
      {isLoading ? <Loader2 className="animate-spin" size={28} /> : <Icon size={28} />}
    </div>
    <div>
      <p className="text-sm font-medium text-strong mb-1">{title}</p>
      <p className="text-2xl font-extrabold text-strong">{isLoading ? '...' : value}</p>
      {trend && !isLoading && <p className="text-xs font-bold mt-2 text-green-600 flex items-center gap-1"><TrendingUp size={10} /> {trend}</p>}
    </div>
  </div>
);

const ImageAsIcon = ({ src, alt, size = 26, className }: { src: string, alt: string, size?: number, className?: string }) => (
  <img src={src} alt={alt} className={className} style={className ? undefined : { width: size, height: size }} />
);

interface DashboardOrder {
  statusCode: string;
  total: number;
  email: string;
  issuer: string;
  timestamp: Date;
}

interface DashboardMetricsData {
  totalSales: number;
  activeCustomers: number;
  pendingOrders: number;
  growthRate: number;
  chartData: Array<{ name: string; revenue: number }>;
}

interface DashboardSnapshot {
  metrics: DashboardMetricsData;
  recentUpdates: any[];
  allActivities: any[];
  fetchedAt: number;
}

const DASHBOARD_CACHE_MS = 2 * 60 * 1000;
let dashboardSnapshotCache: DashboardSnapshot | null = null;
let dashboardSnapshotPromise: Promise<DashboardSnapshot> | null = null;
let normalizationLookupsPromise: Promise<any> | null = null;

const getStatusCode = (statusValue: string): string => {
  if (!statusValue) return 'O';

  const raw = statusValue.trim();
  if (raw.length === 1) {
    return raw.toUpperCase();
  }

  const normalized = raw.toLowerCase();
  if (normalized.includes('complete') || normalized.includes('deliver')) return 'C';
  if (normalized.includes('paid') || normalized.includes('process')) return 'P';
  if (normalized.includes('open') || normalized.includes('pending')) return 'O';

  return raw.charAt(0).toUpperCase();
};

const parseDashboardOrders = (ordersCsv: string): DashboardOrder[] => {
  // TODO: Migrate CSV parsing to Supabase queries
  // This function previously parsed Google Sheets CSV data
  // Should be replaced with direct Supabase query to orders table
  return [];
};

const buildDashboardMetrics = (orders: DashboardOrder[]): DashboardMetricsData => {
  const completedOrders = orders.filter((order) => ['C', 'P'].includes(order.statusCode));
  const totalSales = completedOrders.reduce((sum, order) => sum + order.total, 0);
  const activeCustomers = new Set(
    orders
      .map((order) => (order.email || order.issuer || '').toLowerCase().trim())
      .filter(Boolean)
  ).size;
  const pendingOrders = orders.filter((order) => order.statusCode === 'O').length;

  const monthlyRevenue: Record<string, number> = {};
  const sortedOrders = [...orders].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  sortedOrders.forEach((order) => {
    if (order.statusCode !== 'C') return;

    const monthKey = `${order.timestamp.getFullYear()}-${String(order.timestamp.getMonth() + 1).padStart(2, '0')}`;
    monthlyRevenue[monthKey] = (monthlyRevenue[monthKey] || 0) + order.total;
  });

  const sortedMonths = Object.keys(monthlyRevenue).sort();
  const chartData = sortedMonths.map((month) => {
    const [year, monthIndex] = month.split('-');
    const date = new Date(Number(year), Number(monthIndex) - 1);
    return {
      name: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      revenue: monthlyRevenue[month] || 0
    };
  });

  let growthSum = 0;
  let growthCount = 0;
  for (let i = 1; i < sortedMonths.length; i++) {
    const previous = monthlyRevenue[sortedMonths[i - 1]];
    const current = monthlyRevenue[sortedMonths[i]];
    if (previous > 0) {
      growthSum += (current - previous) / previous;
      growthCount++;
    }
  }

  return {
    totalSales,
    activeCustomers,
    pendingOrders,
    growthRate: growthCount > 0 ? (growthSum / growthCount) * 100 : 0,
    chartData
  };
};

const getNormalizationLookupsCached = async () => {
  // TODO: Replace with Supabase queries
  return {};
};

const fetchDashboardSnapshot = async (forceRefresh = false): Promise<DashboardSnapshot> => {
  if (!forceRefresh && dashboardSnapshotCache && Date.now() - dashboardSnapshotCache.fetchedAt < DASHBOARD_CACHE_MS) {
    return dashboardSnapshotCache;
  }

  if (dashboardSnapshotPromise) {
    return dashboardSnapshotPromise;
  }

  // Fetch real dashboard data: Orders from cscart_orders + Activities
  dashboardSnapshotPromise = (async () => {
    try {
      // 1. Fetch orders data (for metrics)
      const { data: csCartOrders, error: ordersError } = await supabase
        .from('cscart_orders')
        .select('order_id, user_id, status, total, timestamp')
        .limit(1000);

      if (ordersError) throw ordersError;

      // 2. Fetch activities (for recent updates)
      const activities = await fetchAllActivities();

      // ============ METRIC 1: Active Customers ============
      // Count unique user_id from cscart_orders
      const activeCustomersSet = new Set<string>();
      (csCartOrders || []).forEach((order: any) => {
        if (order.user_id) {
          activeCustomersSet.add(String(order.user_id));
        }
      });

      // ============ METRIC 2: Pending Orders ============
      // Count orders where status = 'O' and created from this year (2026) onwards
      const currentYear = new Date().getFullYear();
      const pendingOrders = (csCartOrders || []).filter((order: any) => {
        if (order.status !== 'O') return false;
        
        // Check if created from this year onwards
        if (order.timestamp) {
          const orderYear = new Date(order.timestamp).getFullYear();
          return orderYear >= currentYear;
        }
        return false;
      }).length;

      // ============ METRIC 3: Total Sales & Growth Rate ============
      // Only count completed orders: status in ('P', 'C')
      let totalSales = 0;
      const monthlyRevenue: Record<string, number> = {};

      (csCartOrders || []).forEach((order: any) => {
        // Only include completed orders for revenue
        const isCompleted = order.status === 'P' || order.status === 'C';
        if (isCompleted && order.total) {
          totalSales += Number(order.total) || 0;
        }
        
        // Track monthly revenue for growth calculation (only completed orders)
        if (isCompleted && order.timestamp) {
          const date = new Date(order.timestamp);
          const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          monthlyRevenue[monthKey] = (monthlyRevenue[monthKey] || 0) + (Number(order.total) || 0);
        }
      });

      // Calculate month-over-month growth rate
      const sortedMonths = Object.keys(monthlyRevenue).sort();
      let growthRate = 0;
      if (sortedMonths.length >= 2) {
        const previousMonth = monthlyRevenue[sortedMonths[sortedMonths.length - 2]];
        const currentMonth = monthlyRevenue[sortedMonths[sortedMonths.length - 1]];
        if (previousMonth > 0) {
          growthRate = ((currentMonth - previousMonth) / previousMonth) * 100;
        }
      }

      // Build chart data (last 12 months)
      const chartData = sortedMonths.slice(-12).map((month) => {
        const [year, monthIndex] = month.split('-');
        const date = new Date(Number(year), Number(monthIndex) - 1);
        return {
          name: date.toLocaleDateString('ar-SA', { month: 'short', year: '2-digit' }),
          revenue: monthlyRevenue[month] || 0
        };
      });

      // Get recent 20 activities for display
      const recentTwenty = activities.slice(0, 20);

      const snapshot: DashboardSnapshot = {
        metrics: {
          totalSales,
          activeCustomers: activeCustomersSet.size,
          pendingOrders,
          growthRate,
          chartData
        },
        recentUpdates: recentTwenty,
        allActivities: activities,
        fetchedAt: Date.now()
      };

      dashboardSnapshotCache = snapshot;
      console.log('✅ Dashboard metrics calculated:', {
        activeCustomers: activeCustomersSet.size,
        pendingOrders,
        totalSales,
        growthRate: growthRate.toFixed(1) + '%'
      });
      return snapshot;
    } catch (error) {
      console.error('Error fetching dashboard snapshot:', error);
      // Return cached data or empty snapshot on error
      const snapshot: DashboardSnapshot = {
        metrics: dashboardSnapshotCache?.metrics || {
          totalSales: 0,
          activeCustomers: 0,
          pendingOrders: 0,
          growthRate: 0,
          chartData: []
        },
        recentUpdates: dashboardSnapshotCache?.recentUpdates || [],
        allActivities: dashboardSnapshotCache?.allActivities || [],
        fetchedAt: Date.now()
      };
      return snapshot;
    }
  })();

  try {
    return await dashboardSnapshotPromise;
  } finally {
    dashboardSnapshotPromise = null;
  }
};

const SectionRenderer: React.FC<SectionRendererProps> = ({ sectionId }) => {
  const { setIsDashboardView } = useChat();
  const [dashboardMetrics, setDashboardMetrics] = useState<DashboardMetricsData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [recentUpdates, setRecentUpdates] = useState<any[]>([]);
  const [allActivities, setAllActivities] = useState<any[]>([]);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [lastFetchTime, setLastFetchTime] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isRefreshingRef = useRef(false);

  // Set dashboard view flag when on dashboard
  useEffect(() => {
    setIsDashboardView(sectionId === SectionId.DASHBOARD);
  }, [sectionId, setIsDashboardView]);

  const applyDashboardSnapshot = useCallback((snapshot: DashboardSnapshot) => {
    setDashboardMetrics(snapshot.metrics);
    setRecentUpdates(snapshot.recentUpdates);
    setAllActivities(snapshot.allActivities);
    setLastFetchTime(snapshot.fetchedAt);
  }, []);

  useEffect(() => {
    if (sectionId !== SectionId.DASHBOARD) return;

    let cancelled = false;
    setDashboardLoading(true);

    // Fetch dashboard snapshot immediately
    fetchDashboardSnapshot(false)
      .then((snapshot) => {
        if (!cancelled) {
          applyDashboardSnapshot(snapshot);
          // Also subscribe to real-time updates for activities
          const unsubscribe = subscribeToActivities((updatedActivities) => {
            if (!cancelled) {
              setAllActivities(updatedActivities);
              setRecentUpdates(updatedActivities.slice(0, 20));
            }
          });
          return () => {
            if (unsubscribe) unsubscribe();
          };
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error('Dashboard data error:', error);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setDashboardLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sectionId, applyDashboardSnapshot]);

  const handleRefresh = useCallback(async () => {
    if (sectionId !== SectionId.DASHBOARD || isRefreshingRef.current) return;

    isRefreshingRef.current = true;
    setIsRefreshing(true);
    setDashboardLoading(true);

    try {
      const snapshot = await fetchDashboardSnapshot(true);
      applyDashboardSnapshot(snapshot);
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      isRefreshingRef.current = false;
      setIsRefreshing(false);
      setDashboardLoading(false);
    }
  }, [sectionId, applyDashboardSnapshot]);

  useEffect(() => {
    if (sectionId !== SectionId.DASHBOARD) return;

    const refreshInterval = setInterval(() => {
      void handleRefresh();
    }, 30 * 60 * 1000);

    return () => {
      clearInterval(refreshInterval);
    };
  }, [sectionId, handleRefresh]);

  useEffect(() => {
    if (!showActivityModal || sectionId !== SectionId.DASHBOARD || allActivities.length === 0) return;

    const isNormalized = allActivities.some((activity) => activity.userDisplayName || activity.customerData);
    if (isNormalized) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          // TODO: Implement activity normalization with Supabase data
          // normalizeActivities is no longer available as it was tied to Google Sheets
          if (cancelled) return;
          // Skip normalization for now - rely on Supabase data structure
        } catch (error) {
          if (import.meta.env.DEV) {
            console.warn('[DASHBOARD] Full activity normalization failed', error);
          }
        }
      })();
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [showActivityModal, sectionId, allActivities]);

  // Open activity modal (activities already fetched on dashboard load)
  const handleActivityModalOpen = useCallback(() => {
    setShowActivityModal(true);
  }, []);

  const handleActivityRefresh = useCallback(async () => {
    try {
      const activities = await fetchAllActivities();
      setAllActivities(activities);
    } catch (error) {
      console.error('Error refreshing activities:', error);
    }
  }, []);

  const getLastUpdateTime = (): string => {
    if (!lastFetchTime) return 'Never';
    
    const now = Date.now();
    const diffMs = now - lastFetchTime;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const date = new Date(lastFetchTime);
    return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const renderContent = () => {
    switch (sectionId) {
      case SectionId.DASHBOARD:
        return (
          <div className="space-y-8 animate-fadeIn pb-12 font-cairo">
            {/* KPI Grid (Real Data) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  title="إجمالي المبيعات" 
                  value={dashboardMetrics ? `${dashboardMetrics.totalSales.toLocaleString()} ر.س` : '...'} 
                  icon={Activity} 
                  colorClass="bg-blue-500" 
                  isLoading={dashboardLoading}
                />
                <StatCard 
                  title="العملاء النشطين" 
                  value={dashboardMetrics ? dashboardMetrics.activeCustomers : '...'} 
                  icon={Users} 
                  colorClass="bg-green-500" 
                  isLoading={dashboardLoading}
                />
                <StatCard 
                  title="طلبات قيد التنفيذ" 
                  value={dashboardMetrics ? dashboardMetrics.pendingOrders : '...'} 
                  icon={FileText} 
                  colorClass="bg-purple-500" 
                  isLoading={dashboardLoading}
                />
                <StatCard 
                  title="معدل النمو" 
                  value={dashboardMetrics ? `${dashboardMetrics.growthRate.toFixed(1)}%` : '...'} 
                  icon={TrendingUp} 
                  colorClass="bg-orange-500" 
                  trend={dashboardMetrics && dashboardMetrics.growthRate > 0 ? "ارتفاع" : "انخفاض"}
                  isLoading={dashboardLoading}
                />
            </div>

            {/* Quick Links */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
              {[
                {
                  name: 'CRM',
                  url: 'https://sales.horizonsventure.com/#/login',
                  description: 'لوحة تحكم المبيعات والإدارة العلاقات مع العملاء',
                  iconSrc: crmLogo,
                                    iconAlt: 'Sales Dashboard Logo',
                  className: 'w-[120px] h-[60px] object-contain filter contrast-50'
                },
                {
                  name: 'Nazeel',
                  url: 'https://dhyafatech-uat.nazeel.net/',
                  description: 'نظام إدارة الفنادق والشقق الفندقية',
                  iconSrc: nazeelLogo,
                  iconAlt: 'Nazeel Logo',
                  className: 'w-[120px] h-[60px] object-contain filter contrast-150'
                },
                {
                  name: 'Marketplace',
                  url: 'https://marketplace.dhyafatech.com/index.php',
                  description: 'السوق الرقمي للمنتجات والخدمات',
                  iconSrc: nazeelMarketplaceLogo,
                  iconAlt: 'Marketplace Logo',
                  className: 'w-[120px] h-[60px] object-contain filter contrast-150'
                },
                {
                  name: 'Innocalls',
                  url: 'https://platform.innocalls.com/',
                  description: 'منصة الاتصالات والتراسل',
                  iconSrc: innocallsLogo,
                  iconAlt: 'Innocalls Logo',
                  className: 'w-[120px] h-[60px] object-contain filter contrast-150'
                },
                {
                  name: 'CS-Cart',
                  url: 'https://dhyafatech-uat.nazeel.net/admin.php',
                  description: 'نظام إدارة التجارة الإلكترونية',
                  iconSrc: csCartLogo,
                  iconAlt: 'CS-Cart Logo',
                  className: 'w-[120px] h-[60px] object-contain filter contrast-150 scale-125'
                }
              ].map((app) => (
                <div
                  key={app.name}
                  onClick={() => window.open(app.url)}
                  className="cursor-pointer block hover:scale-105 transition-transform duration-300"
                  title={app.description}
                  role="button"
                  tabIndex={0}
                >
                  <QuickLinkCard 
                    title={app.name}
                    icon={ImageAsIcon} 
                    iconProps={{ 
                      src: app.iconSrc,
                      alt: app.iconAlt,
                      className: app.className
                    }} 
                    gradient="from-gray-600 to-gray-800" 
                  />
                </div>
              ))}
            </div> 

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 auto-rows-max lg:auto-rows-[500px]">
              {/* AI Chat - Replacing the Sales Chart */}
              <div className="lg:col-span-2 h-125">
                <DashboardChat />
              </div>
              
              <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col shadow-deep border border-white/30">
                {/* Header Section */}
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/20">
                  <div>
                    <h3 className="font-extrabold text-lg  flex items-center gap-2">
                      <div className="w-1 h-6 bg-primary rounded-full" />
                      آخر التفاعلات
                    </h3>
                    <p className="text-xs  mt-2">آخر تحديث: <span className="font-semibold ">{getLastUpdateTime()}</span></p>
                  </div>
                  <button
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    className={`px-3 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${
                      isRefreshing
                        ? 'bg-glass  cursor-not-allowed'
                        : 'bg-linear-to-r from-primary to-secondary text-strong hover:shadow-lg hover:scale-105 active:scale-95'
                    }`}
                    title={isRefreshing ? 'جاري التحديث...' : 'تحديث'}
                  >
                    <svg
                      className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    {isRefreshing ? 'تحديث...' : 'تحديث'}
                  </button>
                </div>

                {/* Updates List - Paginated for Performance */}
                <div className="flex-1 overflow-hidden flex flex-col">
                  <PaginatedActivityList 
                    activities={recentUpdates} 
                    isLoading={dashboardLoading}
                    itemsPerPage={10}
                  />
                </div>

                {/* View All Button */}
                <button 
                  onClick={handleActivityModalOpen}
                  className="bg-glass text-glass-muted border border-white/30  px-4 py-2 rounded-lg mt-6 self-center hover:bg-white/40 hover:text-strong transition-colors font-semibold">
                    عرض كل التحديثات
                </button>
              </div>
            </div>
          </div>
        );
        
      case SectionId.PERFORMANCE:
        return <PerformanceAnalytics />;

      case SectionId.ORDER_FULFILLMENT:
        return <OrderFulfillmentOverview />;

      case SectionId.NEW_KPI_SCHEME:
        return <NewKpiSchemeDashboard />;
        
      case SectionId.BNPL_VAULT:
        return <PnblVault />;

      case SectionId.ORDERS_TABLE:
        return <OrdersTable />;

      case SectionId.CONTROL_CENTER:
        return <ControlCenter />;

      case SectionId.CUSTOMER_ASSIGNMENTS:
        return <CustomerAssignments />;

      case SectionId.TARGETS:
        return <TargetsManager />;

      case SectionId.USERS_ACTIVITY:
        return <UsersActivityMonitor />;

      case SectionId.ROLES_PERMISSIONS:
        return <RolesPermissionsManager />;

      case SectionId.PRODUCTSCATALOG:
        const ProductCatalog = React.lazy(() => import('././ProductsCatalog'));
        return (
          <React.Suspense fallback={
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin " size={32} />
            </div>
          }>
            <ProductCatalog />
          </React.Suspense>
        );
      case SectionId.ABOUT:
        return (
           <div className="space-y-12 animate-fadeIn max-w-6xl mx-auto pb-12">
              <div className="text-center py-8">
                 <div className="w-24 h-24 bg-linear-to-br from-primary to-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-deep hover:shadow-hover transition-all duration-500">
                    <Briefcase size={48} className="text-strong" />
                 </div>
                 <h2 className="text-5xl font-extrabold  mb-6">عن ضيافتك</h2>
                 <p className="text-2xl  max-w-3xl mx-auto leading-relaxed font-light">
                   شريكك الاستراتيجي في قطاع الضيافة، نجمع بين الخبرة التقنية والفهم العميق لاحتياجات السوق لتقديم حلول متكاملة.
                 </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="glass-panel p-10 rounded-2xl flex flex-col items-center text-center hover:bg-white/40 transition-colors shadow-default">
                    <div className="mb-6 p-5 bg-purple-50 rounded-lg text-purple-600 shadow-soft">
                       <Target size={40} />
                    </div>
                    <h3 className="text-3xl font-bold  mb-4">رؤيتنا</h3>
                    <p className=" leading-relaxed text-lg">
                      أن نكون المنصة الأولى والمفضلة في الشرق الأوسط التي تمكن قطاع الضيافة من التحول الرقمي والنمو المستدام من خلال حلول مبتكرة وشاملة.
                    </p>
                 </div>

                 <div className="glass-panel p-10 rounded-2xl flex flex-col items-center text-center hover:bg-white/40 transition-colors shadow-default">
                    <div className="mb-6 p-5 bg-blue-50 rounded-lg text-blue-600 shadow-soft">
                       <Eye size={40} />
                    </div>
                    <h3 className="text-3xl font-bold  mb-4">رسالتنا</h3>
                    <p className=" leading-relaxed text-lg">
                      تسهيل عمليات إدارة الأعمال الفندقية وتوفير جميع الاحتياجات التقنية والتشغيلية في مكان واحد، لتمكين شركائنا من التركيز على راحة ضيوفهم.
                    </p>
                 </div>
              </div>

              <div className="glass-panel p-12 rounded-2xl shadow-deep">
                 <h3 className="text-3xl font-bold  mb-12 text-center">قيمنا الجوهرية</h3>
                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-12 text-center">
                    <div className="group">
                       <div className="w-20 h-20 bg-green-50 rounded-xl flex items-center justify-center mx-auto mb-6 text-green-600 group-hover:scale-110 transition-transform duration-300 shadow-soft">
                          <ShieldCheck size={36} />
                       </div>
                       <h4 className="font-bold text-xl mb-3 ">الموثوقية</h4>
                       <p className=" leading-relaxed">نلتزم بأعلى معايير الجودة والشفافية في كل ما نقدمه لشركائنا.</p>
                    </div>
                    <div className="group">
                       <div className="w-20 h-20 bg-orange-50 rounded-xl flex items-center justify-center mx-auto mb-6 text-orange-600 group-hover:scale-110 transition-transform duration-300 shadow-soft">
                          <Sparkles size={36} />
                       </div>
                       <h4 className="font-bold text-xl mb-3 ">الابتكار</h4>
                       <p className=" leading-relaxed">نسعى دائماً لتطوير حلولنا لمواكبة تطلعات المستقبل المتغيرة.</p>
                    </div>
                    <div className="group">
                       <div className="w-20 h-20 bg-blue-50 rounded-xl flex items-center justify-center mx-auto mb-6 text-blue-600 group-hover:scale-110 transition-transform duration-300 shadow-soft">
                          <Users size={36} />
                       </div>
                       <h4 className="font-bold text-xl mb-3 ">الشراكة</h4>
                       <p className=" leading-relaxed">نجاح عملائنا هو مقياس نجاحنا الحقيقي، ننمو معاً.</p>
                    </div>
                 </div>
              </div>
           </div>
        );


      case SectionId.SALES_TEAM:
        return <SalesTeamPerformance />;

      case SectionId.POLICIES:
        return (
          <div className="animate-fadeIn space-y-8 pb-12">
            <div className="flex items-center gap-4 mb-8 px-4">
               <div className="w-14 h-14 bg-linear-to-br from-primary to-blue-600 rounded-lg flex items-center justify-center text-strong shadow-default">
                  <ShieldCheck size={32} />
               </div>
               <div>
                  <h2 className="text-3xl font-extrabold ">السياسات والإجراءات</h2>
                  <p className="">اللوائح المنظمة للعمل</p>
               </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-4">
              {MOCK_POLICIES.map(policy => (
                <div key={policy.id} className="card-glass p-8 rounded-lg border-l-0 border-r-4 border-r-primary hover:bg-white/70 transition-all cursor-pointer group shadow-soft hover:shadow-hover transform hover:-translate-y-1 duration-300">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-4">
                       <div className="p-3 bg-primary/10 rounded-lg  group-hover:bg-primary group-hover:text-strong transition-colors duration-300">
                          {policy.category === 'compliance' ? <FileBadge size={24} /> : 
                           policy.category === 'hr' ? <Users size={24} /> : <Building size={24} />}
                       </div>
                       <h3 className="font-bold text-xl  group-hover:text-strong transition-colors">{policy.title}</h3>
                    </div>
                    <span className="text-[10px] bg-glass px-3 py-1.5 rounded-full  border border-primary/30 uppercase tracking-widest font-bold">{policy.category}</span>
                  </div>
                  <p className=" text-base leading-loose pl-4 border-l-2 border-primary/30 group-hover:border-primary transition-colors">{policy.summary}</p>
                  
                  <div className="mt-6 flex justify-end">
                     <button className="text-sm font-bold  flex items-center gap-2 hover:gap-3 transition-all bg-primary/5 px-4 py-2 rounded-lg hover:bg-primary hover:text-strong duration-300">
                        عرض التفاصيل <ArrowRight size={14} className="rtl:rotate-180" />
                     </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case SectionId.INTRO:
              return (
              <div className="animate-fadeIn pb-12">
              <Intro />
            </div>
        );

      case SectionId.QUOTATION_GENERATOR:
        return (
          <div className="animate-fadeIn pb-12">
            <QuotationGenerator />
          </div>
        );

      default:
        return (
          <div className="flex items-center justify-center h-[60vh] animate-fadeIn">
            <div className="text-center  glass-panel p-16 rounded-2xl shadow-deep">
              <Settings size={64} className="mx-auto mb-6 opacity-50 animate-spin-slow" />
              <h3 className="text-2xl font-bold  mb-2">قيد التطوير</h3>
              <p className="text-lg  opacity-70">نعمل حالياً على بناء هذه الميزة.</p>
            </div>
          </div>
        );
    }
  };

  return (
    <>
      <div className="container mx-auto px-4">
        {renderContent()}
      </div>
      
      {/* Activity Logs Modal */}
      <ActivityLogsModal
        isOpen={showActivityModal}
        onClose={() => setShowActivityModal(false)}
        activities={allActivities}
        isLoading={dashboardLoading}
        onRefresh={handleActivityRefresh}
      />
    </>
  );
};

export default SectionRenderer;
