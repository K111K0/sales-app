
import React, { useEffect, useState } from 'react';
// TODO: Rebuild dashboard data functions
// import { fetchAdminCsvTable } from '../services/performanceDataService';
import { parseCustomDate } from '../utils/analyticsProcessor';

import { SalesTeamMetrics } from '../types';
import { Loader2, AlertTriangle, Phone, MapPin, DollarSign } from 'lucide-react';

interface DateRange {
  start: string;
  end: string;
}

interface PremiumSalesDashboardProps {
  dateRange?: DateRange;
}

interface FilteredTeamData {
  user: string;
  email: string;
  role: string;
  calls: { actual: number; target: number; percentage: number };
  visits: { actual: number; target: number; percentage: number };
  revenue: { actual: number; target: number; percentage: number };
  overallScore: number;
}

const StatBlock = ({ actual, target, prefix = '' }: any) => {
  const percentage = target > 0 ? Math.round((actual / target) * 100) : 0;
  const color = percentage >= 100 ? 'text-green-600' : percentage >= 80 ? 'text-blue-600' : 'text-orange-600';
  return (
    <div className="text-center">
      <p className={`text-sm font-bold ${color}`}>{actual}</p>
      <p className="text-xs text-gray-500">{percentage}%</p>
    </div>
  );
};

const PremiumSalesDashboard: React.FC<PremiumSalesDashboardProps> = ({ dateRange }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [members, setMembers] = useState<FilteredTeamData[]>([]);

  useEffect(() => {
    fetchTeamData();
  }, [dateRange]);

  const fetchTeamData = async () => {
    setLoading(false);
    // TODO: Rebuild entire component to use Supabase instead of Google Sheets CSV
    // This component previously relied on fetchAdminCsvTable to load:
    // - CRM (calls)
    // - Visits
    // - Orders
    // - Targets
    // All of this data should now come from Supabase tables
    setMembers([]);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <p className="text-gray-600 font-bold">جاري تحميل بيانات الفريق...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center">
        <AlertTriangle className="w-10 h-10 text-red-500 mb-4" />
        <p className="text-red-600 font-bold">{error}</p>
        <button onClick={fetchTeamData} className="mt-4 px-4 py-2 bg-primary text-strong rounded-lg hover:bg-blue-700">
            إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">لوحة الأداء المتقدمة - تحليل تفصيلي للفريق</h2>
        <span className="text-sm text-gray-500 bg-white px-3 py-1 rounded-full border shadow-sm">
           عدد الأعضاء: {members.length}
        </span>
      </div>

      <div className="space-y-4">
        {members.map((member) => {
          // Calculate daily targets based on 22 working days per month
          const dailyTargetVisits = Math.ceil(member.visits.target / 22);
          const dailyTargetCalls = Math.ceil(member.calls.target / 22);
          const dailyTargetRev = Math.ceil(member.revenue.target / 22);

          return (
            <div key={member.email} className="card-glass p-6 rounded-2xl border border-white/60 hover:shadow-lg transition-all flex flex-col xl:flex-row gap-6 items-start">
              {/* Profile Section */}
              <div className="flex items-center gap-4 min-w-50 w-full xl:w-auto xl:border-l xl:border-gray-100 xl:pl-6">
                <div className="w-14 h-14 rounded-full bg-linear-to-tr from-primary to-blue-600 shadow-md flex items-center justify-center text-strong font-bold text-xl">
                  {member.user.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{member.user}</h3>
                  <p className="text-xs text-gray-500">{member.role}</p>
                  <span className={`inline-block mt-1 px-2 py-1 rounded text-xs font-bold ${member.overallScore >= 80 ? 'bg-green-100 text-green-700' : member.overallScore >= 60 ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                    {member.overallScore}%
                  </span>
                </div>
              </div>

              {/* KPI Grid Section */}
              <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* Revenue */}
                <div className=" rounded-lg p-3 border border-gray-100">
                  <p className="text-xs font-bold text-green-600 mb-2 text-center border-b border-gray-100 pb-1">الإيرادات</p>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <DollarSign size={12} className="text-green-500" />
                      <StatBlock actual={member.revenue.actual} target={member.revenue.target} />
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full bg-green-500" style={{width: `${Math.min(member.revenue.percentage, 100)}%`}}></div>
                    </div>
                  </div>
                </div>

                {/* Visits */}
                <div className=" rounded-lg p-3 border border-gray-100">
                  <p className="text-xs font-bold text-blue-600 mb-2 text-center border-b border-gray-100 pb-1">الزيارات</p>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <MapPin size={12} className="text-blue-500" />
                      <StatBlock actual={member.visits.actual} target={member.visits.target} />
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full bg-blue-500" style={{width: `${Math.min(member.visits.percentage, 100)}%`}}></div>
                    </div>
                  </div>
                </div>

                {/* Calls */}
                <div className=" rounded-lg p-3 border border-gray-100">
                  <p className="text-xs font-bold text-purple-600 mb-2 text-center border-b border-gray-100 pb-1">المكالمات</p>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Phone size={12} className="text-purple-500" />
                      <StatBlock actual={member.calls.actual} target={member.calls.target} />
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full bg-purple-500" style={{width: `${Math.min(member.calls.percentage, 100)}%`}}></div>
                    </div>
                  </div>
                </div>

                {/* Overall Performance */}
                <div className=" rounded-lg p-3 border border-gray-100">
                  <p className="text-xs font-bold text-primary mb-2 text-center border-b border-gray-100 pb-1">الأداء العام</p>
                  <div className="space-y-2 text-center">
                    <div>
                      <p className="text-sm font-bold text-primary">{member.overallScore}%</p>
                      <p className="text-xs text-gray-500">النتيجة الكلية</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PremiumSalesDashboard;

