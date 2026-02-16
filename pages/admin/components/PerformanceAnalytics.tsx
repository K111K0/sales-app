import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '../../../lib/supabase';
import { processData } from '../utils/analyticsProcessor';
import { SummaryCardData, TrendData, WorkforceStats, Insight, OrderRecord, SalesTeamMetrics, AgentMultiPeriodProfile ,PeriodStats} from '../types';
import TrendChart from './charts/TrendChart';
import { 
  Loader2, Filter, Calendar, User, TrendingUp, AlertTriangle, 
  CheckCircle, Target, Briefcase, Activity, ShoppingCart, Users,
  Phone, MapPin, DollarSign, Award, Clock, X, ChevronLeft, ChevronRight
} from 'lucide-react';



const PerformanceAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [rawData, setRawData] = useState<any>(null); // Store raw parsed data for recalculation
  const [activeTab, setActiveTab] = useState<'overview' | 'team' | 'orders'>('overview');
  
  // Helper to get Month-To-Date range (default)
  const getMonthToDateRange = () => {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const formatDate = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    return {
      start: formatDate(start),
      end: formatDate(today)
    };
  };

  const [dateRange, setDateRange] = useState(getMonthToDateRange());
  const [selectedUser, setSelectedUser] = useState('All Users');
// Date Range Picker Component
const DateRangePicker: React.FC<{
  startDate: string;
  endDate: string;
  onChange: (start: string, end: string) => void;
}> = ({ startDate, endDate, onChange, selectedUser }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectingStart, setSelectingStart] = useState(true);
  const [tempStart, setTempStart] = useState(startDate);
  const [tempEnd, setTempEnd] = useState(endDate);
  const pickerRef = useRef<HTMLDivElement>(null);
  const today = new Date();

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek, year, month };
  };

  const formatDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const parseDate = (dateStr: string): Date | null => {
    if (!dateStr) return null;
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const handleDateClick = (day: number) => {
    const selectedDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    const dateStr = formatDate(selectedDate);

    if (selectingStart) {
      setTempStart(dateStr);
      setTempEnd('');
      setSelectingStart(false);
    } else {
      const startDateObj = parseDate(tempStart);
      if (startDateObj && selectedDate < startDateObj) {
        setTempStart(dateStr);
        setTempEnd('');
      } else {
        setTempEnd(dateStr);
        onChange(tempStart, dateStr);
        setTimeout(() => setIsOpen(false), 300);
        setSelectingStart(true);
      }
    }
  };

  const isDateInRange = (day: number): boolean => {
    if (!tempStart || !tempEnd) return false;
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    const start = parseDate(tempStart);
    const end = parseDate(tempEnd);
    return start && end && date >= start && date <= end;
  };

  const isDateSelected = (day: number): boolean => {
    const date = formatDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
    return date === tempStart || date === tempEnd;
  };

  const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth(currentMonth);
  const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const dayNames = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];

  const renderCalendar = () => {
    const days = [];
    
    // Empty cells before first day
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="aspect-square" />);
    }

    // Days of month
    for (let day = 1; day <= daysInMonth; day++) {
      const isInRange = isDateInRange(day);
      const isSelected = isDateSelected(day);
      const isToday = new Date().toDateString() === new Date(year, month, day).toDateString();

      days.push(
        <button
          key={day}
          onClick={() => handleDateClick(day)}
          className={`
            aspect-square rounded-lg text-sm font-medium transition-all
            ${isSelected ? 'bg-blue-100  shadow-lg scale-105' : ''}
            ${isInRange && !isSelected ? 'bg-blue-100 text-blue-900' : ''}
            ${!isSelected && !isInRange ? 'hover:bg-gray-100 text-gray-700' : ''}
            ${isToday && !isSelected ? 'ring-2 ring-green-200 ring-offset-2' : ''}
          `}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  return (
    <div className="relative" ref={pickerRef}>
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          setTempStart(startDate);
          setTempEnd(endDate);
          setSelectingStart(true);
        }}
        className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-lg border border-gray-200 hover:border-primary transition-all shadow-sm hover:shadow"
      >
        <Calendar size={18} className="text-gray-700" />
        <span className="text-sm text-gray-700 min-w-45 text-left">
          {startDate && endDate 
            ? `${startDate} إلى ${endDate}`
            : 'اختر نطاق التاريخ'}
        </span>
      </button>

      {/* Backdrop Overlay - قمنا بتعديله ليغلق القائمة عند النقر خارجها بشكل أفضل */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-50" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Calendar Popup */}
      {isOpen && (
        // التعديل هنا: استخدام absolute بدلاً من fixed، وإضافة right-0 للمحاذاة
        <div className="absolute top-full mt-2 right-0 bg-white rounded-xl shadow-2xl border border-gray-100 p-4 z-50 animate-fadeIn w-80">
          {/* Close Button */}
          <button
            onClick={() => setIsOpen(false)}
            className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-on-accent rounded-full p-1.5 shadow-lg transition-all z-10"
          >
            <X size={14} />
          </button>
          {/* Header */}
          <div className="flex items-center justify-between mb-4 z-50">
            <button
              onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))} // عكسنا الاتجاه للمنطق العربي
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight size={18} />
            </button>
            
            <h3 className="font-bold text-gray-800">
              {monthNames[month]} {year}
            </h3>

            <button
              onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))} // عكسنا الاتجاه للمنطق العربي
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
          </div>

          {/* ... باقي كود التقويم كما هو ... */}
          
          {/* Status */}
          <div className="mb-4 text-center">
            <p className="text-xs text-gray-900">
              {selectingStart ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                  اختر تاريخ البداية
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  اختر تاريخ النهاية
                </span>
              )}
            </p>
          </div>

          {/* Calendar Grid */}
          <div className="mb-3">
            <div className="grid grid-cols-7 gap-2 mb-2">
              {dayNames.map((day) => (
                <div key={day} className="text-center text-xs font-bold text-gray-700">
                  {day}
                </div>
              ))}
            </div>
            {/* تأكدنا من اتجاه النص لضمان ظهور الأيام بالترتيب الصحيح */}
            <div className="grid grid-cols-7 gap-2 direction-ltr"> 
              {renderCalendar()}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 pt-3 border-t border-gray-100">
            <button
              onClick={() => {
                const today = new Date();
                const lastWeek = new Date(today);
                lastWeek.setDate(today.getDate() - 7);
                const start = formatDate(lastWeek);
                const end = formatDate(today);
                setTempStart(start);
                setTempEnd(end);
                onChange(start, end);
                setIsOpen(false);
              }}
              className="flex-1 px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              آخر 7 أيام
            </button>
            <button
              onClick={() => {
                const today = new Date();
                const lastMonth = new Date(today);
                lastMonth.setDate(today.getDate() - 30);
                const start = formatDate(lastMonth);
                const end = formatDate(today);
                setTempStart(start);
                setTempEnd(end);
                onChange(start, end);
                setIsOpen(false);
              }}
              className="flex-1 px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              آخر 30 يوم
            </button>
            <button
              onClick={() => {
                setTempStart('');
                setTempEnd('');
                onChange('', '');
                setIsOpen(false);
              }}
              className="px-3 py-1.5 text-xs bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
            >
              مسح
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
  // OPTIMIZATION: Fetch raw data ONCE on mount using centralized service
  useEffect(() => {
    let cancelled = false;

    const initialFetch = async () => {
      setLoading(true);
      setError(null);
      try {
        // Import service dynamically to avoid circular dependencies
        const { fetchPerformanceAnalyticsData } = await import('../services/performanceAnalyticsService');
        const data = await fetchPerformanceAnalyticsData();
        
        if (!data) {
          throw new Error('Failed to fetch analytics data');
        }

        // Store raw Supabase data - this stays constant
        if (cancelled) return;
        setRawData({
          callsData: data.callsData,
          visitsData: data.visitsData,
          ordersData: data.ordersData,
          targetsData: data.targetsData,
          quotationsData: data.quotationsData
        });
      } catch (err) {
        if (cancelled) return;
        console.error('Error fetching analytics data:', err);
        setError('فشل في تحميل البيانات. يرجى التحقق من الاتصال.');
      } finally {
        if (cancelled) return;
        setLoading(false);
      }
    };

    initialFetch();
    return () => {
      cancelled = true;
    };
  }, []); // Empty dependency - only run once on mount

  // OPTIMIZATION: Reprocess data locally when filters change (no Supabase call)
  useEffect(() => {
    if (!rawData) return;
    
    const processed = processData(
      rawData.callsData || [], 
      rawData.visitsData || [], 
      rawData.ordersData || [], 
      [],
      rawData.targetsData || [],
      dateRange.start,
      dateRange.end,
      selectedUser
    );
    
    setData(processed);
  }, [rawData, dateRange.start, dateRange.end, selectedUser]); // Re-process when filters change

  const retryFetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const { fetchPerformanceAnalyticsData } = await import('../services/performanceAnalyticsService');
      const data = await fetchPerformanceAnalyticsData();
      
      if (!data) {
        throw new Error('Failed to fetch analytics data');
      }

      setRawData({
        callsData: data.callsData,
        visitsData: data.visitsData,
        ordersData: data.ordersData,
        targetsData: data.targetsData,
        quotationsData: data.quotationsData
      });
    } catch (err) {
      console.error('Error fetching analytics data:', err);
      setError('فشل في تحميل البيانات. يرجى التحقق من الاتصال.');
    } finally {
      setLoading(false);
    }
  };

  const handleDateRangeChange = (start: string, end: string) => {
    setDateRange({ start, end });
  };

  // OPTIMIZATION: Memoize the range stats calculation to avoid O(N*M) in render loop
  const rangeStatsCache = useMemo(() => {
    if (!rawData || !dateRange.start || !dateRange.end) {
      return {};
    }

    // Parse dates as UTC to match database timestamps
    const parseUtcDate = (dateStr: string): Date => {
      if (!dateStr) return new Date('2000-01-01T00:00:00.000Z');
      const [year, month, day] = dateStr.split('-').map(Number);
      // Create UTC date at midnight
      return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    };

    const startDate = parseUtcDate(dateRange.start);
    const endDate = parseUtcDate(dateRange.end);
    // Set end to end of day in UTC
    endDate.setUTCHours(23, 59, 59, 999);

    const cache: Record<string, { calls: number, visits: number, revenue: number }> = {};
    const normEmail = (email: string) => email.toLowerCase().trim();
    const isAgentMatch = (recordUser: string, targetFullEmail: string) => {
      const r = normEmail(recordUser || '');
      const t = normEmail(targetFullEmail || '');
      if (!r) return false;
      return r === t || r === t.split('@')[0];
    };

    // Pre-compute stats for ALL agents in one pass (match by full email or local part)
    const targetsList = (rawData.targetsData || [])
      .map((t: any) => ({ email: normEmail(t.email || '') }))
      .filter((t: { email: string }) => t.email);
    
    for (const { email } of targetsList) {
      const callsInRange = (rawData.callsData || []).filter((c: any) => {
        const cDate = c.timestamp instanceof Date ? c.timestamp : new Date(c.timestamp);
        const cDateUtc = new Date(Date.UTC(cDate.getUTCFullYear(), cDate.getUTCMonth(), cDate.getUTCDate(), 0, 0, 0, 0));
        const startDateUtc = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate(), 0, 0, 0, 0));
        const inRange = cDateUtc >= startDateUtc && cDate <= endDate;
        return inRange && isAgentMatch(c.adminUser, email);
      });

      const visitsInRange = (rawData.visitsData || []).filter((v: any) => {
        const vDate = v.timestamp instanceof Date ? v.timestamp : new Date(v.timestamp);
        const vDateUtc = new Date(Date.UTC(vDate.getUTCFullYear(), vDate.getUTCMonth(), vDate.getUTCDate(), 0, 0, 0, 0));
        const startDateUtc = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate(), 0, 0, 0, 0));
        const inRange = vDateUtc >= startDateUtc && vDate <= endDate;
        return inRange && isAgentMatch(v.assignee, email);
      });

      let revenue = 0;
      (rawData.ordersData || []).forEach((o: any) => {
        const oDate = o.timestamp instanceof Date ? o.timestamp : new Date(o.timestamp);
        const oEmail = normEmail(o.issuer_email || o.issuer || o.email || '');
        const isCompleted = o.statusCode === 'C' || o.status === 'Completed' || o.status === 'P' || o.status === 'Paid';
        
        // Compare UTC dates (ignoring time on start, including time on end)
        const oDateUtc = new Date(Date.UTC(oDate.getUTCFullYear(), oDate.getUTCMonth(), oDate.getUTCDate(), 0, 0, 0, 0));
        const startDateUtc = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate(), 0, 0, 0, 0));
        
        if (oDateUtc >= startDateUtc && oDate <= endDate && oEmail === email && isCompleted) {
          revenue += (o.total || 0);
        }
      });

      cache[email] = { calls: callsInRange.length, visits: visitsInRange.length, revenue };
    }

    return cache;
  }, [rawData, dateRange.start, dateRange.end]); // Only recompute when date range changes

  // Resolve range stats for an agent: agent.email may be full email or local part (from calculateMultiPeriodStats)
  const getRangeStatsForAgent = (agent: { email: string }) => {
    const key = agent.email.toLowerCase().trim();
    if (rangeStatsCache[key]) return rangeStatsCache[key];
    const match = Object.keys(rangeStatsCache).find(
      (k) => k === key || k.startsWith(key + '@') || k.split('@')[0] === key
    );
    return match ? rangeStatsCache[match] : { calls: 0, visits: 0, revenue: 0 };
  };

  const getIcon = (iconName: string) => {
    switch(iconName) {
      case 'Sun': return <Activity size={20} />;
      case 'Moon': return <Activity size={20} />;
      case 'Coffee': return <Briefcase size={20} />;
      case 'Map': return <TrendingUp size={20} />;
      case 'Clock': return <Activity size={20} />;
      case 'CheckSquare': return <CheckCircle size={20} />;
      case 'DollarSign': return <Target size={20} />;
      case 'AlertTriangle': return <AlertTriangle size={20} />;
      default: return <Activity size={20} />;
    }
  };
  
  const getWorkingDaysPassed = () => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    let count = 0;
    const cur = new Date(startOfMonth);
    
    while (cur <= today) {
        const day = cur.getDay();
        if (day !== 5 && day !== 6) {
             count++;
        }
        cur.setDate(cur.getDate() + 1);
    }
    return Math.max(count, 1);
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] animate-fadeIn">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <p className="text-gray-900 font-medium">جاري تحليل البيانات...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] animate-fadeIn">
        <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
        <p className="text-red-600 font-bold mb-2">{error}</p>
        <button 
          onClick={retryFetch} 
          className="px-6 py-2 bg-primary text-strong rounded-lg hover:bg-blue-700 transition-colors"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    
   <div className="space-y-6 animate-fadeIn pb-12">
    {/* Header & Controls */}
    {/* التعديل هنا: أضف relative و z-50 */}
    <div className="card-glass p-4 rounded-xl border border-white/60 shadow-sm relative z-50">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        {/* Date Range Picker Component */}
        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onChange={handleDateRangeChange}
          />

          {/* Tabs */}
          <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
            <button 
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded-md font-medium text-sm transition-all ${
                activeTab === 'overview' 
                  ? 'bg-white text-primary shadow-sm' 
                  : 'text-gray-800 hover:text-gray-800'
              }`}
            >
              نظرة عامة
            </button>
            <button 
              onClick={() => setActiveTab('team')}
              className={`px-4 py-2 rounded-md font-medium text-sm transition-all ${
                activeTab === 'team' 
                  ? 'bg-white text-primary shadow-sm' 
                  : 'text-gray-800 hover:text-gray-800'
              }`}
            >
              أداء الفريق
            </button>
            <button 
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2 rounded-md font-medium text-sm transition-all ${
                activeTab === 'orders' 
                  ? 'bg-white text-primary shadow-sm' 
                  : 'text-gray-800 hover:text-gray-800'
              }`}
            >
              لوحة الطلبات
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {data?.summaryCards.map((card: SummaryCardData, idx: number) => (
                <div key={idx} className="card-glass p-4 rounded-xl border border-white/60 hover:shadow-md transition-all group">
                    <div className="flex justify-between items-start mb-2">
                    <span className="text-gray-900 text-sm font-medium">{card.title}</span>
                    <div className={`p-2 rounded-lg bg-gray-50 ${card.color} group-hover:scale-110 transition-transform`}>
                        {getIcon(card.icon)}
                    </div>
                    </div>
                    <div className="flex flex-col">
                    <span className="text-2xl font-bold text-gray-900">{card.value}</span>
                    <span className={`text-xs ${card.color.replace('text-', 'text-opacity-80 text-')} mt-1`}>{card.subtitle}</span>
                    </div>
                </div>
                ))}
            </div>

            Charts Section
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Workforce Overview */}
                <div className="card-glass p-6 rounded-2xl">
                <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                  <Users size={20} className="text-blue-600" />
                  أداء الفريق
                </h3>
                <div className="space-y-4">
                    <div className="flex justify-between items-center p-3  rounded-lg hover:bg-white/70 transition-colors">
                    <span className="text-gray-800 flex items-center gap-2">
                      <Target size={16} className="text-primary" />
                      معدل التحويل (Conversion)
                    </span>
                    <span className="font-bold text-primary">{data?.workforce.conversionRate.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between items-center p-3  rounded-lg hover:bg-white/70 transition-colors">
                    <span className="text-gray-800 flex items-center gap-2">
                      <Phone size={16} className="text-blue-600" />
                      إمكانية الوصول (Reachability)
                    </span>
                    <span className="font-bold text-blue-600">{data?.workforce.reachability.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between items-center p-3  rounded-lg hover:bg-white/70 transition-colors">
                    <span className="text-gray-800 flex items-center gap-2">
                      <Users size={16} className="text-purple-600" />
                      عملاء فريدين
                    </span>
                    <span className="font-bold text-purple-600">{data?.workforce.uniqueCustomers}</span>
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-100">
                        <p className="text-sm font-semibold mb-3 text-gray-700">تحقيق المستهدفات</p>
                        <div className="space-y-3">
                            <div>
                                <div className="flex justify-between text-xs mb-1.5">
                                    <span className="text-gray-800">المبيعات</span>
                                    <span className="font-bold text-green-600">{data?.workforce.revenueAchievement.toFixed(1)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                    <div className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full transition-all duration-500" style={{ width: `${Math.min(data?.workforce.revenueAchievement || 0, 100)}%` }}></div>
                                </div>
                            </div>
                            <div>
                                <div className="flex justify-between text-xs mb-1.5">
                                    <span className="text-gray-800">الزيارات</span>
                                    <span className="font-bold text-blue-600">{data?.workforce.visitAchievement.toFixed(1)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                    <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-500" style={{ width: `${Math.min(data?.workforce.visitAchievement || 0, 100)}%` }}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                </div>
                {/* Insights Panel */}
                <div className="glass-panel p-6 rounded-2xl">
                <h3 className="font-bold text-lg text-gray-800 mb-6 flex items-center gap-2">
                    <Target size={20} className="text-purple-500" />
                    تحليلات
                </h3>
                <div className="space-y-4 max-h-100 overflow-y-auto pr-2 custom-scrollbar">
                    {data?.insights.length > 0 ? (
                    data.insights.map((insight: Insight, idx: number) => (
                        <div key={idx} className={`p-4 rounded-xl border-r-4 text-sm transition-all hover:shadow-md ${
                        insight.type === 'positive' ? ' bg-glass-100 border-green-500' :
                        insight.type === 'critical' ? ' bg-glass-100 border-red-500' :
                       ' bg-glass-100 border-gray-300'}`}>
                        <h4 className="font-bold text-gray-900 mb-1">{insight.title}</h4>
                        <p className="text-gray-800 mb-2 leading-relaxed">{insight.content}</p>
                        {insight.metric && (
                            <span className="inline-block px-2 py-1 bg-white/60 rounded text-xs font-bold shadow-sm">
                            {insight.metric}
                            </span>
                        )}
                        </div>
                    ))
                    ) : (
                    <div className="text-center text-gray-900 py-8">غير متاحة حالياً</div>
                    )}
                </div>
                </div>
              </div>
                <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
                {/* Behavioral Analysis */}
                <div className="card-glass p-6 rounded-2xl">
                    <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                      <Activity size={20} className="text-amber-600" />
                      التحليل السلوكي
                    </h3>
                    {data?.behavior ? (
                        <div className="space-y-4">
                            <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100 hover:shadow-md transition-all">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="font-bold text-gray-800">نمط الحركة</span>
                                    <span className="px-2 py-1 bg-white rounded text-xs font-bold text-blue-600 shadow-sm">{data.behavior.movementPattern}</span>
                                </div>
                                <p className="text-sm text-gray-800 leading-relaxed mb-3">
                                {data.behavior.narrative}
                                </p>
                                <div className="flex items-center gap-2 text-xs">
                                    <span className="text-gray-900">كفاءة المسار:</span>
                                    <span className={`font-bold ${data.behavior.efficiencyScore > 70 ? 'text-green-600' : 'text-amber-600'}`}>
                                        {data.behavior.efficiencyScore}/100
                                    </span>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3  rounded-lg text-center hover:bg-white/70 transition-colors">
                                    <Clock size={16} className="text-amber-500 mx-auto mb-1" />
                                    <p className="text-xs text-gray-900 mb-1">الزيارات المستعجلة</p>
                                    <p className="font-bold text-gray-800">{data.timeStats.rushedVisitsCount}</p>
                                </div>
                                <div className="p-3  rounded-lg text-center hover:bg-white/70 transition-colors">
                                    <Clock size={16} className="text-blue-500 mx-auto mb-1" />
                                    <p className="text-xs text-gray-900 mb-1">متوسط وقت الزيارة</p>
                                    <p className="font-bold text-gray-800">{data.timeStats.avgVisitDurationSuccess.toFixed(0)} دقيقة</p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-10 text-gray-700">لا توجد بيانات سلوكية كافية</div>
                    )}
                </div>

            </div>
        </>
      )}

      {activeTab === 'team' && (
        <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-center">
                <h3 className="font-bold text-xl text-gray-800 flex items-center gap-2">
                    <Users size={24} className="text-primary" />
                    كفاءة وأداء الفريق (مقارنة زمنية شاملة)
                </h3>
                <span className="text-sm text-gray-900 bg-white/60 px-4 py-2 rounded-full border border-gray-100">
                    عدد الأعضاء: <span className="font-bold text-primary">{data?.agentMultiPeriodStats?.length || 0}</span>
                </span>
            </div>

            <div className="space-y-4">
                    {data?.agentMultiPeriodStats?.map((agent: AgentMultiPeriodProfile) => {
                    // 1. Determine if we are looking at a custom range or default MTD
                    const isFiltered = dateRange.start !== '' && dateRange.end !== '';
                    
                    // 2. Calculate the number of days in the selected range for target scaling
                    const getDaysInRange = () => {
                        if (!isFiltered) return getWorkingDaysPassed(); // Default to MTD
                        const start = new Date(dateRange.start);
                        const end = new Date(dateRange.end);
                        const diffTime = Math.abs(end.getTime() - start.getTime());
                        return Math.max(Math.ceil(diffTime / (1000 * 60 * 60 * 24)), 1);
                    };

                    const activeDays = getDaysInRange();
                    
                    // 3. Scale the targets based on the number of days selected
                    const dailyTargetVisits = agent.monthlyTargets.visits / 22;
                    const scaledTargetVisits = Math.ceil(dailyTargetVisits * activeDays);
                    
                    const dailyTargetCalls = agent.monthlyTargets.calls / 22;
                    const scaledTargetCalls = Math.ceil(dailyTargetCalls * activeDays);
                    return (
                    <div key={agent.email} className="card-glass p-5 rounded-xl border border-white/60 hover:shadow-lg transition-all flex flex-col gap-4">
                        {/* Agent Header */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-on-accent font-bold">
                                    {agent.email.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <div className="font-bold text-gray-900 uppercase">{agent.email}</div>
                                    <div className="text-xs text-gray-900">مندوب مبيعات</div>
                                </div>
                            </div>
                            <div className="text-left">
                                <div className="text-2xl font-bold text-gray-900">{agent.monthToDate.revenue.toLocaleString()} <span className="text-sm text-gray-900">ريال</span></div>
                                <div className="text-xs text-gray-700">مبيعات الشهر الحالي</div>
                            </div>
                        </div>

                        {/* Performance Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* Calls Performance */}
                            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                                <div className="flex justify-between items-center mb-4">
                                    <div className="flex items-center gap-2">
                                        <Phone size={18} className="text-blue-600" />
                                        <span className="text-sm font-bold text-gray-700">المكالمات</span>
                                    </div>
                                    <span className="text-xs text-gray-900 bg-white px-2 py-1 rounded">أداء مقابل المستهدف</span>
                                </div>
                                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                                    {/* Today Calls */}
                                    {(() => {
                                        const actual = agent.today.calls;
                                        const target = dailyTargetCalls;
                                        // FIX: Prevent division by zero and NaN percentages
                                        const pct = target > 0 ? Math.round((actual / target) * 100) : (actual > 0 ? 100 : 0);
                                        const colorClass = pct >= 100 ? 'from-green-500 to-green-600' : pct >= 70 ? 'from-blue-500 to-blue-600' : pct >=40 ? 'from-amber-500 to-amber-600' : 'from-red-500 to-red-600';
                                        const textColor = pct >= 100 ? 'text-green-600' : pct >= 70 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
                                        return (
                                            <div className="p-3 bg-white rounded-lg shadow-sm hover:shadow transition-all">
                                                <div className="text-[10px] text-gray-700 mb-1">اليوم</div>
                                                <div className="text-xl font-bold text-gray-900">{actual}</div>
                                                <div className="text-[10px] text-gray-700 mb-2">من {target}</div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`bg-gradient-to-r ${colorClass} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                                                </div>
                                                <div className={`mt-1.5 text-xs font-bold ${textColor}`}>{pct}%</div>
                                            </div>
                                        )
                                    })()}

                                    {/* Yesterday Calls */}
                                    {(() => {
                                        const actual = agent.yesterday.calls;
                                        const target = dailyTargetCalls;
                                        // FIX: Prevent division by zero and NaN percentages
                                        const pct = target > 0 ? Math.round((actual / target) * 100) : (actual > 0 ? 100 : 0);
                                        const colorClass = pct >= 100 ? 'from-green-500 to-green-600' : pct >= 70 ? 'from-blue-500 to-blue-600' : pct >=40 ? 'from-amber-500 to-amber-600' : 'from-red-500 to-red-600';
                                        const textColor = pct >= 100 ? 'text-green-600' : pct >= 70 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
                                        return (
                                            <div className="p-3 bg-white rounded-lg shadow-sm hover:shadow transition-all">
                                                <div className="text-[10px] text-gray-700 mb-1">أمس</div>
                                                <div className="text-xl font-bold text-gray-900">{actual}</div>
                                                <div className="text-[10px] text-gray-700 mb-2">من {target}</div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`bg-gradient-to-r ${colorClass} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                                                </div>
                                                <div className={`mt-1.5 text-xs font-bold ${textColor}`}>{pct}%</div>
                                            </div>
                                        )
                                    })()}

                                    {/* Last 6 Days Calls */}
                                    {(() => {
                                        const actual = agent.last6WorkingDays.calls;
                                        const target = dailyTargetCalls * 6; // Assuming 6 working days in the last 6 days
                                        // FIX: Prevent division by zero and NaN percentages
                                        const pct = target > 0 ? Math.round((actual / target) * 100) : (actual > 0 ? 100 : 0);
                                        const colorClass = pct >= 100 ? 'from-green-500 to-green-600' : pct >= 70 ? 'from-blue-500 to-blue-600' : pct >=40 ? 'from-amber-500 to-amber-600' : 'from-red-500 to-red-600';
                                        const textColor = pct >= 100 ? 'text-green-600' : pct >= 70 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
                                        return (
                                            <div className="p-3 bg-white rounded-lg shadow-sm hover:shadow transition-all">
                                                <div className="text-[10px] text-gray-700 mb-1">آخر 6 أيام</div>
                                                <div className="text-xl font-bold text-gray-900">{actual}</div>
                                                <div className="text-[10px] text-gray-700 mb-2">من {target}</div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`bg-gradient-to-r ${colorClass} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                                                </div>
                                                <div className={`mt-1.5 text-xs font-bold ${textColor}`}>{pct}%</div>
                                            </div>
                                        )
                                    })()}

                                    {/* MTD/Range Calls */}
                                    {(() => {
                                        const isFiltered = dateRange.start !== '' && dateRange.end !== '';
                                        let actual = agent.monthToDate.calls;
                                        let target = agent.monthlyTargets.calls;

                                        if (isFiltered) {
                                          // OPTIMIZATION: Use cached range stats instead of filtering in render loop
                                          const rangeStats = getRangeStatsForAgent(agent);
                                          actual = rangeStats.calls;
                                          // Scale target based on date range
                                          const activeDays = getDaysInRange();
                                          target = Math.ceil((agent.monthlyTargets.calls / 22) * activeDays);
                                        }

                                        // FIX: Prevent division by zero and NaN percentages
                                        const pct = target > 0 ? Math.round((actual / target) * 100) : (actual > 0 ? 100 : 0);
                                        const colorClass = pct >= 100 ? 'from-green-500 to-green-600' : pct >= 70 ? 'from-blue-500 to-blue-600' : pct >=40 ? 'from-amber-500 to-amber-600' : 'from-red-500 to-red-600';
                                        const textColor = pct >= 100 ? 'text-green-600' : pct >= 70 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
                                        return (
                                            <div className="p-3 bg-white rounded-lg shadow-sm hover:shadow transition-all">
                                                <div className="text-[10px] text-gray-700 mb-1">{isFiltered ? 'الفترة المختارة' : 'الشهر (MTD)'}</div>
                                                <div className="text-xl font-bold text-gray-900">{actual}</div>
                                                <div className="text-[10px] text-gray-700 mb-2">من {target}</div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`bg-gradient-to-r ${colorClass} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                                                </div>
                                                <div className={`mt-1.5 text-xs font-bold ${textColor}`}>{pct}%</div>
                                            </div>
                                        )
                                    })()}
                                </div>
                            </div>

                            {/* Visits Performance */}
                            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-100">
                                <div className="flex justify-between items-center mb-4">
                                    <div className="flex items-center gap-2">
                                        <MapPin size={18} className="text-green-600" />
                                        <span className="text-sm font-bold text-gray-700">الزيارات</span>
                                    </div>
                                    <span className="text-xs text-gray-900 bg-white px-2 py-1 rounded">أداء مقابل المستهدف</span>
                                </div>
                                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                                    {/* Today Visits */}
                                    {(() => {
                                        const actual = agent.today.visits;
                                        const target = dailyTargetVisits;
                                        // FIX: Prevent division by zero and NaN percentages
                                        const pct = target > 0 ? Math.round((actual / target) * 100) : (actual > 0 ? 100 : 0);
                                        const colorClass = pct >= 100 ? 'from-green-500 to-green-600' : pct >= 70 ? 'from-blue-500 to-blue-600' : pct >=40 ? 'from-amber-500 to-amber-600' : 'from-red-500 to-red-600';
                                        const textColor = pct >= 100 ? 'text-green-600' : pct >= 70 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
                                        return (
                                            <div className="p-3 bg-white rounded-lg shadow-sm hover:shadow transition-all">
                                                <div className="text-[10px] text-gray-700 mb-1">اليوم</div>
                                                <div className="text-xl font-bold text-gray-900">{actual}</div>
                                                <div className="text-[10px] text-gray-700 mb-2">من {target}</div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`bg-gradient-to-r ${colorClass} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                                                </div>
                                                <div className={`mt-1.5 text-xs font-bold ${textColor}`}>{pct}%</div>
                                            </div>
                                        )
                                    })()}

                                    {/* Yesterday Visits */}
                                    {(() => {
                                        const actual = agent.yesterday.visits;
                                        const target = dailyTargetVisits;
                                        // FIX: Prevent division by zero and NaN percentages
                                        const pct = target > 0 ? Math.round((actual / target) * 100) : (actual > 0 ? 100 : 0);
                                        const colorClass = pct >= 100 ? 'from-green-500 to-green-600' : pct >= 70 ? 'from-blue-500 to-blue-600' : pct >=40 ? 'from-amber-500 to-amber-600' : 'from-red-500 to-red-600';
                                        const textColor = pct >= 100 ? 'text-green-600' : pct >= 70 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
                                        return (
                                            <div className="p-3 bg-white rounded-lg shadow-sm hover:shadow transition-all">
                                                <div className="text-[10px] text-gray-700 mb-1">أمس</div>
                                                <div className="text-xl font-bold text-gray-900">{actual}</div>
                                                <div className="text-[10px] text-gray-700 mb-2">من {target}</div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`bg-gradient-to-r ${colorClass} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                                                </div>
                                                <div className={`mt-1.5 text-xs font-bold ${textColor}`}>{pct}%</div>
                                            </div>
                                        )
                                    })()}

                                    {/* Last 6 Days Visits */}
                                    {(() => {
                                        const actual = agent.last6WorkingDays.visits;
                                        const target = dailyTargetVisits * 6; // Assuming 6 working days in the last 6 days
                                        // FIX: Prevent division by zero and NaN percentages
                                        const pct = target > 0 ? Math.round((actual / target) * 100) : (actual > 0 ? 100 : 0);
                                        const colorClass = pct >= 100 ? 'from-green-500 to-green-600' : pct >= 70 ? 'from-blue-500 to-blue-600' : pct >=40 ? 'from-amber-500 to-amber-600' : 'from-red-500 to-red-600';
                                        const textColor = pct >= 100 ? 'text-green-600' : pct >= 70 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
                                        return (
                                            <div className="p-3 bg-white rounded-lg shadow-sm hover:shadow transition-all">
                                                <div className="text-[10px] text-gray-700 mb-1">آخر 6 أيام</div>
                                                <div className="text-xl font-bold text-gray-900">{actual}</div>
                                                <div className="text-[10px] text-gray-700 mb-2">من {target}</div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`bg-gradient-to-r ${colorClass} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                                                </div>
                                                <div className={`mt-1.5 text-xs font-bold ${textColor}`}>{pct}%</div>
                                            </div>
                                        )
                                    })()}

                                    {/* MTD Visits */}
                                    {(() => {
                                        const isFiltered = dateRange.start !== '' && dateRange.end !== '';
                                        let actual = agent.monthToDate.visits;
                                        let target = agent.monthlyTargets.visits;

                                        if (isFiltered) {
                                          // OPTIMIZATION: Use cached range stats instead of filtering in render loop
                                          const rangeStats = getRangeStatsForAgent(agent);
                                          actual = rangeStats.visits;
                                          // Scale target based on date range
                                          const activeDays = getDaysInRange();
                                          target = Math.ceil((agent.monthlyTargets.visits / 22) * activeDays);
                                        }

                                        // FIX: Prevent division by zero and NaN percentages
                                        const pct = target > 0 ? Math.round((actual / target) * 100) : (actual > 0 ? 100 : 0);
                                        const colorClass = pct >= 100 ? 'from-green-500 to-green-600' : pct >= 70 ? 'from-blue-500 to-blue-600' : pct >=40 ? 'from-amber-500 to-amber-600' : 'from-red-500 to-red-600';
                                        const textColor = pct >= 100 ? 'text-green-600' : pct >= 70 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
                                        return (
                                            <div className="p-3 bg-white rounded-lg shadow-sm hover:shadow transition-all">
                                                <div className="text-[10px] text-gray-700 mb-1">{isFiltered ? 'الفترة المختارة' : 'الشهر (MTD)'}</div>
                                                <div className="text-xl font-bold text-gray-900">{actual}</div>
                                                <div className="text-[10px] text-gray-700 mb-2">من {target}</div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                                    <div className={`bg-gradient-to-r ${colorClass} h-1.5 rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} />
                                                </div>
                                                <div className={`mt-1.5 text-xs font-bold ${textColor}`}>{pct}%</div>
                                            </div>
                                        )
                                    })()}
                                </div>
                            </div>
                        </div>
                    </div>
                    );
                })}
            </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="glass-panel p-6 rounded-2xl">
           <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                    <ShoppingCart size={20} className="text-blue-600" />
                    جدول الطلبات
                </h3>
                <div className="text-xs text-gray-900 bg-gray-100 px-3 py-1.5 rounded-full">
                  إجمالي الطلبات: <span className="font-bold text-gray-800">{data?.orderStats.totalOrders}</span>
                </div>
           </div>
           
           <div className="overflow-x-auto">
             <table className="w-full min-w-max table-auto">
               <thead>
                 <tr className="bg-linear-to-l from-gray-50 to-gray-100 text-gray-800 text-xs uppercase tracking-wider border-b-2 border-gray-200">
                    <th className="p-3 font-semibold">رقم الطلب</th>
                    <th className="p-3 font-semibold">التاريخ</th>
                    <th className="p-3 font-semibold">العميل</th>
                    <th className="p-3 font-semibold">نوع العميل</th>
                    <th className="p-3 font-semibold">الإجمالي</th>
                    <th className="p-3 font-semibold">الحالة</th>
                    <th className="p-3 font-semibold">المصدر</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                  {data?.orders.map((order: OrderRecord, idx: number) => (
                    <tr key={idx} className="hover:bg-blue-50/30 transition-colors text-sm">
                        <td className="p-3 font-bold text-primary">{order.orderId}</td>
                        <td className="p-3 text-gray-900 text-xs">{order.timestamp.toLocaleDateString()}</td>
                        <td className="p-3 text-gray-800 font-medium">{order.customerName}</td>
                        <td className="p-3">
                            <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium ${order.customerType === 'Nazeel' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-800'}`}>
                                {order.customerType === 'Nazeel' ? 'Nazeel' : 'Non-Nazeel'}
                            </span>
                        </td>
                        <td className="p-3 font-bold text-green-600">{order.total.toLocaleString()} ر.س</td>
                        <td className="p-3">
                             <div className="flex items-center gap-2">
                                <span className={`inline-block w-2 h-2 rounded-full ${
                                    order.statusCode === 'C' ? 'bg-green-500' :
                                    order.statusCode === 'P' ? 'bg-blue-500' :
                                    order.statusCode === 'O' ? 'bg-amber-500' :
                                  'bg-red-500'
                                }`} />
                                <span className="text-xs font-medium">{order.status}</span>
                                {order.isIdle && (
                                    <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold animate-pulse">متأخر</span>
                                )}
                             </div>
                        </td>
                        <td className="p-3 text-gray-900 text-xs">
                          {order.issuer_name || order.issuer || order.issuer_email || '-'}
                        </td>
                    </tr>
                  ))}
               </tbody>
             </table>
           </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: var(--performance-light-bg);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: var(--performance-medium-bg);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: var(--performance-dark-bg);
        }
      `}</style>
    </div>
  );
};

export default PerformanceAnalytics;
