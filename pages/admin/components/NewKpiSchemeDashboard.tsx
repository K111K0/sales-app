import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Target,
  TrendingUp,
  X
} from 'lucide-react';
import { normalizeIdentity } from '../services/dataHelpers';
import { processData } from '../utils/analyticsProcessor';


type GovernanceBucket = 'green' | 'yellow' | 'red';

interface AgentKpiRow {
  key: string;
  displayName: string;
  revenue: number;
  revenueTarget: number;
  liquidityRate: number;
  newAccounts: number;
  effectiveVisits: number;
  calls: number;
  quotations: number;
  expectedVisits: number;
  expectedCalls: number;
  expectedQuotations: number;
  activityCommitmentMet: boolean;
  oneGoalMet: boolean;
  stalePipelineCount: number;
  weeklyPipelineUpdated: boolean;
  governance: GovernanceBucket;
}

interface QuotationRow {
  actor: string;
  timestamp: Date;
  customerKey: string;
}

interface TargetDistributionRow {
  unit: string;
  visitsTarget: number;
  visitsAnalysis: string;
  callsTarget: number;
  callsAnalysis: string;
  roleLabel: string;
}

const ONE_GOAL_TARGET = 100000;
const LIQUIDITY_TARGET = 40;
const NEW_ACCOUNTS_TARGET = 5;
const DAILY_VISITS_TARGET = 12;
const DAILY_CALLS_TARGET = 40;
const DAILY_QUOTATIONS_TARGET = 5;
const STANDARD_WORKING_DAYS = 22;
const STANDARD_MONTHLY_VISITS = DAILY_VISITS_TARGET * STANDARD_WORKING_DAYS;
const STANDARD_MONTHLY_CALLS = DAILY_CALLS_TARGET * STANDARD_WORKING_DAYS;

const THURSDAY_INDEX = 4;

const getLastThursdayRange = (now = new Date()) => {
  const cursor = new Date(now);
  while (cursor.getDay() !== THURSDAY_INDEX) {
    cursor.setDate(cursor.getDate() - 1);
  }
  const start = new Date(cursor);
  start.setHours(0, 0, 0, 0);
  const end = new Date(cursor);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

const inRange = (value: Date | null, start: Date, end: Date) => {
  if (!value) return false;
  return value >= start && value <= end;
};

const isProposalOrNegotiation = (value: unknown) => {
  const text = normalizeIdentity(value);
  if (!text) return false;
  return (
    text.includes('proposal') ||
    text.includes('quotation') ||
    text.includes('negotiat') ||
    text.includes('send_quotation') ||
    text.includes('follow_up')
  );
};

const isGenericVisit = (nextAction: unknown, notes: unknown) => {
  const text = `${normalizeIdentity(nextAction)} ${normalizeIdentity(notes)}`;
  if (!text.trim()) return true;

  const blockedPatterns = ['مرور', 'غير موجود', 'متابعة عامة', 'general follow', 'pass by', 'not available'];
  return blockedPatterns.some((pattern) => text.includes(pattern));
};

const governanceBadgeClasses: Record<GovernanceBucket, string> = {
  green: 'bg-green-100 text-green-700 border-green-300',
  yellow: 'bg-amber-100 text-amber-700 border-amber-300',
  red: 'bg-red-100 text-red-700 border-red-300'
};

const governanceLabel: Record<GovernanceBucket, string> = {
  green: 'المربع الأخضر',
  yellow: 'المربع الأصفر',
  red: 'المربع الأحمر'
};

const governanceAction: Record<GovernanceBucket, string> = {
  green: 'إيقاف احتساب تارجت الزيارات والمكالمات، ومرونة كاملة في إدارة الوقت والأسلوب.',
  yellow: 'تدريب وتوجيه ميداني إلزامي، مع فترة تصحيح لمدة شهرين.',
  red: 'تفعيل خطة تحسين أداء لمدة أسبوعين (PIP)، ثم إنهاء الخدمة عند عدم التحسن.'
};

const DateRangePicker: React.FC<{
  startDate: string;
  endDate: string;
  onChange: (start: string, end: string) => void;
}> = ({ startDate, endDate, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectingStart, setSelectingStart] = useState(true);
  const [tempStart, setTempStart] = useState(startDate);
  const [tempEnd, setTempEnd] = useState(endDate);
  const pickerRef = useRef<HTMLDivElement>(null);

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
        setTimeout(() => setIsOpen(false), 200);
        setSelectingStart(true);
      }
    }
  };

  const isDateInRange = (day: number): boolean => {
    if (!tempStart || !tempEnd) return false;
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    const start = parseDate(tempStart);
    const end = parseDate(tempEnd);
    return Boolean(start && end && date >= start && date <= end);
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
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="aspect-square" />);
    }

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
            ${isSelected ? 'bg-blue-100 shadow-lg scale-105' : ''}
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
        className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-lg border border-gray-200 hover:border-blue-300 transition-all shadow-sm hover:shadow"
      >
        <Calendar size={18} className="text-gray-700" />
        <span className="text-sm text-gray-700 min-w-48 text-left">
          {startDate && endDate ? `${startDate} إلى ${endDate}` : 'اختر نطاق التاريخ'}
        </span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setIsOpen(false)}
        />
      )}

      {isOpen && (
        <div className="absolute top-full mt-2 right-0 bg-white rounded-xl shadow-2xl border border-gray-100 p-4 z-50 animate-fadeIn w-80">
          <button
            onClick={() => setIsOpen(false)}
            className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 shadow-lg transition-all z-10"
          >
            <X size={14} />
          </button>
          <div className="flex items-center justify-between mb-4 z-50">
            <button
              onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight size={18} />
            </button>

            <h3 className="font-bold text-gray-800">
              {monthNames[month]} {year}
            </h3>

            <button
              onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
          </div>

          <div className="mb-3">
            <div className="grid grid-cols-7 gap-2 mb-2">
              {dayNames.map((day) => (
                <div key={day} className="text-center text-xs font-bold text-gray-700">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2 direction-ltr">
              {renderCalendar()}
            </div>
          </div>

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

const describeTargetVsStandard = (value: number, standard: number, highLabel: string, lowLabel: string) => {
  if (value >= standard * 1.1) return `⬆️ ${highLabel}`;
  if (value >= standard * 0.9) return '✅ مطابق للمعيار القياسي';
  return `⬇️ ${lowLabel}`;
};

const classifyRoleLabel = (visitsTarget: number, callsTarget: number) => {
  const heavyVisits = visitsTarget >= STANDARD_MONTHLY_VISITS * 1.1;
  const lightVisits = visitsTarget <= STANDARD_MONTHLY_VISITS * 0.8;
  const heavyCalls = callsTarget >= STANDARD_MONTHLY_CALLS * 0.9;
  const lightCalls = callsTarget <= STANDARD_MONTHLY_CALLS * 0.6;

  if (heavyCalls && lightVisits) return 'Inside Sales / Prospecting';
  if (heavyVisits && lightCalls) return 'Hunter (ميداني بحت)';
  return 'Hybrid (مختلط)';
};

const NewKpiSchemeDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<AgentKpiRow[]>([]);
  const [distributionRows, setDistributionRows] = useState<TargetDistributionRow[]>([]);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [showInfo, setShowInfo] = useState(false);

  const load = async () => {
    setLoading(false);
    // TODO: Rebuild entire component to use Supabase data sources.
    // Metrics should be computed directly from the Supabase tables.
    setRows([]);
    setDistributionRows([]);
  };

  useEffect(() => {
    void load();
  }, [dateRange.start, dateRange.end]);

  const handleDateRangeChange = (start: string, end: string) => {
    setDateRange({ start, end });
  };

  const summary = useMemo(() => {
    const green = rows.filter((row) => row.governance === 'green').length;
    const yellow = rows.filter((row) => row.governance === 'yellow').length;
    const red = rows.filter((row) => row.governance === 'red').length;
    const stale = rows.reduce((sum, row) => sum + row.stalePipelineCount, 0);

    return { green, yellow, red, stale };
  }, [rows]);

  // TODO: Implement date range logic with Supabase
  // const { monthToDate } = getPeriodRanges();
  const monthToDate = {
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    end: new Date()
  };
  const uiRangeStart = dateRange.start ? new Date(dateRange.start) : monthToDate.start;
  const uiRangeEnd = dateRange.end ? new Date(dateRange.end) : monthToDate.end;
  uiRangeEnd.setHours(23, 59, 59, 999);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[45vh]">
        <div className="flex items-center gap-3 text-gray-700">
          <Loader2 className="animate-spin" size={22} />
          <span>جاري تحميل لوحة KPI...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card-glass p-6 rounded-2xl border border-red-200 bg-red-50/60 text-red-700">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle size={18} />
          {error}
        </div>
        <button
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
        >
          <RefreshCw size={14} />
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12" dir="rtl">
      <div className="card-glass p-5 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-800">
        <p className="font-semibold">Under migration</p>
        <p className="text-sm mt-1">
          This KPI module is not connected to trusted Supabase contracts yet. Values here should not be treated as production metrics.
        </p>
      </div>

      {showInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowInfo(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] overflow-auto bg-white rounded-2xl border border-gray-200 shadow-xl p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">شرح نظام KPI الجديد</h3>
              <button
                onClick={() => setShowInfo(false)}
                className="p-1.5 rounded-md text-gray-500 hover:bg-gray-100"
                aria-label="إغلاق"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 text-sm text-gray-700 leading-7">
              <p>
                <span className="font-bold">الهدف الأوحد:</span> تحقيق <span className="font-bold">100,000</span> شهريًا مع شرطين إلزاميين:
                سيولة التحصيل <span className="font-bold">40%</span> فأكثر، واستقطاب <span className="font-bold">5 عملاء جدد</span> على الأقل.
              </p>
              <p>
                <span className="font-bold">الالتزام القياسي اليومي:</span> 12 زيارة فعالة + 40 مكالمة تنقيب + 5 عروض أسعار.
                وفي حال عدم تحقيق الرقم المالي، يتم تقييم الالتزام بهذا الكتالوج.
              </p>
              <p>
                <span className="font-bold">الجودة:</span> الزيارة الفعالة يجب أن تنتهي بإجراء واضح ومسجل بالنظام.
                الزيارات العامة مثل "مرور" أو "غير موجود" لا تُحتسب.
              </p>
              <p>
                <span className="font-bold">نزاهة البيانات:</span> لا يُسمح ببقاء فرص Negotiation/Proposal أكثر من 10 أيام دون تحديث،
                مع تحديث أسبوعي إلزامي للـ Pipeline يوم الخميس.
              </p>
              <div className="pt-2 border-t border-gray-100">
                <p className="font-bold text-gray-900 mb-1">مصفوفة المحاسبة</p>
                <p>المربع الأخضر: حقق الهدف بالشروط، تتوقف أهداف النشاط اليومية.</p>
                <p>المربع الأصفر: لم يحقق الهدف لكن ملتزم بالنشاط، تدريب إلزامي لمدة شهرين.</p>
                <p>المربع الأحمر: لم يحقق الهدف وغير ملتزم بالنشاط، PIP لمدة أسبوعين ثم إنهاء الخدمة إذا لم يتحسن.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card-glass p-5 rounded-xl border border-white/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">لوحة نظام KPI الجديد</h2>
            <p className="text-sm text-gray-500">
              نموذج: الهدف الأوحد + الالتزام + نزاهة البيانات (من بداية الشهر وحتى الآن).
            </p>
            <p className="text-xs text-gray-500 mt-1">
              السيولة محسوبة من نسبة المدفوع إلى الإيراد المحقق، والعملاء الجدد من أول طلب لكل عميل خلال الشهر.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <DateRangePicker
              startDate={dateRange.start}
              endDate={dateRange.end}
              onChange={handleDateRangeChange}
            />
            <button
              onClick={() => setShowInfo(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700"
            >
              <Info size={14} />
              شرح KPI
            </button>
            <button
              onClick={() => void load()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
            >
              <RefreshCw size={14} />
              تحديث
            </button>
          </div>
        </div>
      </div>

      <div className="card-glass p-4 rounded-xl border border-gray-200 bg-gray-50/60 text-sm text-gray-600 inline-flex items-center gap-2">
        <Calendar size={14} />
        النطاق: {uiRangeStart.toLocaleDateString()} | {uiRangeEnd.toLocaleDateString()}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card-glass p-4 rounded-xl border border-green-200 bg-green-50/70">
          <p className="text-xs text-green-700">المربع الأخضر</p>
          <p className="text-2xl font-bold text-green-700">{summary.green}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-amber-200 bg-amber-50/70">
          <p className="text-xs text-amber-700">المربع الأصفر</p>
          <p className="text-2xl font-bold text-amber-700">{summary.yellow}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-red-200 bg-red-50/70">
          <p className="text-xs text-red-700">المربع الأحمر</p>
          <p className="text-2xl font-bold text-red-700">{summary.red}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-gray-200 bg-gray-50/70">
          <p className="text-xs text-gray-600">فرص متوقفة أكثر من 10 أيام</p>
          <p className="text-2xl font-bold text-gray-800">{summary.stale}</p>
        </div>
      </div>

      <div className="card-glass p-6 rounded-2xl border border-white/60 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900">ميثاق العمل الموحد للفريق</h3>
          <p className="text-sm text-gray-600 mt-2">
            الخطة مبنية على دمج توزيع التارجت الرقمي مع السياسة المالية والإدارية الصارمة لضمان تغطية التكلفة وتحقيق الربحية.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-gray-200 border border-gray-100 rounded-xl p-4">
            <h4 className="font-semibold text-gray-800 mb-2">الهدف المالي المقدس</h4>
            <p className="text-sm text-gray-700">
              الهدف الإجمالي للفريق 500,000، والهدف الشهري لكل موظف 100,000.
            </p>
            <p className="text-sm text-gray-700 mt-2">شروط الاحتساب: سيولة 40,000 (40%) + 5 حسابات جديدة.</p>
            <p className="text-xs text-gray-600 mt-2">القاعدة الذهبية: حقق 100k بالشروط وستُعفى من تتبع المكالمات والزيارات.</p>
          </div>
          <div className="bg-gray-200 border border-gray-100 rounded-xl p-4">
            <h4 className="font-semibold text-gray-800 mb-2">كتالوج الأنشطة القياسي</h4>
            <p className="text-sm text-gray-700">
              المعيار الشهري: 12 زيارة يومياً (264 شهرياً) و40 مكالمة يومياً (880 شهرياً).
            </p>
            <p className="text-sm text-gray-700 mt-2">عروض الأسعار: 5 عروض يومياً كحد أدنى.</p>
            <p className="text-xs text-gray-600 mt-2">يُطبّق الكتالوج عند عدم تحقيق الهدف المالي.</p>
          </div>
          <div className="bg-gray-200 border border-gray-100 rounded-xl p-4">
            <h4 className="font-semibold text-gray-800 mb-2">مصفوفة الحوكمة</h4>
            <p className="text-sm text-gray-700">المربع الأخضر: حقق الهدف بالشروط، حرية كاملة.</p>
            <p className="text-sm text-gray-700 mt-1">المربع الأصفر: لم يحقق الهدف لكنه ملتزم بالنشاط.</p>
            <p className="text-sm text-gray-700 mt-1">المربع الأحمر: لم يحقق الهدف ولا يلتزم بالنشاط.</p>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-semibold text-gray-800">تحليل توزيع التارجت مقابل المعيار القياسي</h4>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm text-gray-700">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 border-b">
                  <th className="p-3 text-right">الموظف</th>
                  <th className="p-3 text-right">الزيارات المطلوبة</th>
                  <th className="p-3 text-right">تحليل الزيارات</th>
                  <th className="p-3 text-right">المكالمات المطلوبة</th>
                  <th className="p-3 text-right">تحليل المكالمات</th>
                  <th className="p-3 text-right">التصنيف المتوقع للدور</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {distributionRows.length === 0 && (
                  <tr>
                    <td className="p-4 text-center text-gray-500" colSpan={6}>
                      لا توجد بيانات كافية لتوليد تحليل التارجت.
                    </td>
                  </tr>
                )}
                {distributionRows.map((row) => (
                  <tr key={row.unit} className="hover:bg-blue-50/40 transition-colors">
                    <td className="p-3 font-semibold text-gray-900">{row.unit}</td>
                    <td className="p-3">{row.visitsTarget}</td>
                    <td className="p-3">{row.visitsAnalysis}</td>
                    <td className="p-3">{row.callsTarget}</td>
                    <td className="p-3">{row.callsAnalysis}</td>
                    <td className="p-3 font-semibold">{row.roleLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-600">
            المعيار القياسي محسوب على أساس 22 يوم عمل شهرياً. يتم تصنيف الدور تلقائياً حسب توزيع الزيارات والمكالمات.
          </p>
        </div>

        <div className="space-y-2">
          <h4 className="font-semibold text-gray-800">معايير الجودة</h4>
          <p className="text-sm text-gray-700">1. الزيارة الفعالة يجب أن تنتهي ببيانات صانع قرار أو موعد عرض سعر أو أمر شراء.</p>
          <p className="text-sm text-gray-700">2. يجب تقديم 5 عروض أسعار يومياً لضمان معدل التحويل المستهدف.</p>
          <p className="text-sm text-gray-700">3. أي عميل في مرحلة التفاوض لأكثر من 10 أيام دون تحديث يُعتبر بيانات ميتة.</p>
        </div>

        <div className="text-sm text-gray-700">
          الهدف هو 100 ألف ريال. النشاط اليومي هو طوق النجاة عند تأخر النتائج المالية. اختر مربعك بعناية.
        </div>
      </div>

      <div className="space-y-4">
        {rows.length === 0 && (
          <div className="card-glass p-8 rounded-xl border border-white/60 text-center text-gray-500">
            هذا القسم قيد الترحيل حاليا. سيتم تفعيل مؤشرات KPI بعد اكتمال تكامل Supabase.
          </div>
        )}

        {rows.map((row) => (
          <div key={row.key} className="card-glass p-5 rounded-xl border border-white/60" dir="rtl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <p className="font-bold text-gray-900">{row.displayName}</p>
                <p className="text-xs text-gray-500">الهدف المالي القياسي: {ONE_GOAL_TARGET.toLocaleString()} شهريًا</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${governanceBadgeClasses[row.governance]}`}>
                {governanceLabel[row.governance]}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-gray-200 border border-gray-100 rounded-xl p-4">
                <h4 className="font-semibold text-gray-800 mb-3 inline-flex items-center gap-2">
                  <Target size={14} className="text-blue-600" />
                  الهدف الأوحد
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">الإيراد</span>
                    <span className="font-semibold text-gray-800">
                      {Math.round(row.revenue).toLocaleString()} / {row.revenueTarget.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">السيولة</span>
                    <span className={`font-semibold ${row.liquidityRate >= LIQUIDITY_TARGET ? 'text-green-600' : 'text-red-600'}`}>
                      {row.liquidityRate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">عملاء جدد</span>
                    <span className={`font-semibold ${row.newAccounts >= NEW_ACCOUNTS_TARGET ? 'text-green-600' : 'text-red-600'}`}>
                      {row.newAccounts} / {NEW_ACCOUNTS_TARGET}
                    </span>
                  </div>
                  <div className="pt-2 text-xs">
                    {row.oneGoalMet ? (
                      <span className="inline-flex items-center gap-1 text-green-700 font-semibold">
                        <CheckCircle2 size={12} />
                        تم تحقيق الهدف الأوحد
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <ShieldAlert size={12} />
                        لم يتحقق الهدف الأوحد
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-gray-200 border border-gray-100 rounded-xl p-4">
                <h4 className="font-semibold text-gray-800 mb-3 inline-flex items-center gap-2">
                  <TrendingUp size={14} className="text-purple-600" />
                  الالتزام بالنشاط (من بداية الشهر)
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">زيارات فعالة</span>
                    <span className={`font-semibold ${row.effectiveVisits >= row.expectedVisits ? 'text-green-600' : 'text-red-600'}`}>
                      {row.effectiveVisits} / {row.expectedVisits}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">مكالمات تنقيب</span>
                    <span className={`font-semibold ${row.calls >= row.expectedCalls ? 'text-green-600' : 'text-red-600'}`}>
                      {row.calls} / {row.expectedCalls}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">عروض أسعار</span>
                    <span className={`font-semibold ${row.quotations >= row.expectedQuotations ? 'text-green-600' : 'text-red-600'}`}>
                      {row.quotations} / {row.expectedQuotations}
                    </span>
                  </div>
                  <div className="pt-2 text-xs">
                    {row.activityCommitmentMet ? (
                      <span className="inline-flex items-center gap-1 text-green-700 font-semibold">
                        <CheckCircle2 size={12} />
                        الالتزام محقق
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <ShieldAlert size={12} />
                        يوجد فجوة في الالتزام
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-gray-200 border border-gray-100 rounded-xl p-4">
                <h4 className="font-semibold text-gray-800 mb-3 inline-flex items-center gap-2">
                  <ShieldAlert size={14} className="text-red-600" />
                  نزاهة البيانات
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">فرص Negotiation/Proposal المتوقفة</span>
                    <span className={`font-semibold ${row.stalePipelineCount === 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {row.stalePipelineCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">تحديث Pipeline يوم الخميس</span>
                    <span className={`font-semibold ${row.weeklyPipelineUpdated ? 'text-green-600' : 'text-red-600'}`}>
                      {row.weeklyPipelineUpdated ? 'مكتمل' : 'غير مكتمل'}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-500 mb-1">إجراء المحاسبة</p>
                    <p className="text-xs font-semibold text-gray-800">{governanceAction[row.governance]}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NewKpiSchemeDashboard;
