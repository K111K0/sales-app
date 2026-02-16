import React, { useState, useEffect } from 'react';
import { processData } from '../utils/analyticsProcessor';
import { fetchPerformanceAnalyticsData } from '../services/performanceAnalyticsService';
import { SalesTeamMetrics } from '../types';
import { Loader2, AlertTriangle, TrendingUp, Phone, MapPin, DollarSign, Award } from 'lucide-react';

const SalesTeamPerformance: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [members, setMembers] = useState<SalesTeamMetrics[]>([]);

  useEffect(() => {
    fetchTeamData();
  }, []);

  const fetchTeamData = async () => {
    setLoading(true);
    try {
      const rawData = await fetchPerformanceAnalyticsData();
      if (!rawData) {
        throw new Error('Failed to fetch analytics data');
      }

      // Process Supabase data to extract team metrics
      const processed = processData(
        rawData.callsData || [],
        rawData.visitsData || [],
        rawData.ordersData || [],
        [],
        rawData.targetsData || []
      );
      
      setMembers(processed.salesTeamPerformance);
    } catch (err) {
      console.error("Failed to fetch team data", err);
      setError("فشل في تحميل بيانات الفريق. تأكد من الاتصال.");
    } finally {
      setLoading(false);
    }
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return 'text-green-600 bg-green-50';
    if (score >= 70) return 'text-blue-600 bg-blue-50';
    if (score >= 50) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  };

  const getProgressBarColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-green-500';
    if (percentage >= 70) return 'bg-blue-500';
    if (percentage >= 40) return 'bg-amber-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh]">
        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
        <p className="text-gray-500">جاري تحميل أداء الفريق...</p>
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
        <h2 className="text-2xl font-bold text-gray-800">أداء فريق المبيعات</h2>
        <span className="text-sm text-gray-500 bg-white px-3 py-1 rounded-full border shadow-sm">
           عدد الأعضاء: {members.length}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {members.map((member) => (
          <div key={member.email} className="card-glass p-6 rounded-2xl border border-white/60 hover:shadow-lg transition-all group relative overflow-hidden">
            {/* Top Section: Avatar & Info */}
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-linear-to-tr from-blue-100 to-white border-2 border-white shadow-sm flex items-center justify-center text-xl font-bold text-primary">
                {member.user ? member.user.charAt(0).toUpperCase() : (member.email ? member.email.charAt(0).toUpperCase() : '?')}
              </div>
              <div>
                <h3 className="font-bold text-lg text-gray-900">{member.user || member.email}</h3>
              </div>
              <div className={`mr-auto px-3 py-1 rounded-full text-sm font-bold shadow-sm ${getPerformanceColor(member.overallScore)}`}>
                {member.overallScore}%
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="space-y-4">
              
              {/* Revenue Metric */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="flex items-center gap-1 text-gray-600">
                    <DollarSign size={12} /> الإيرادات
                  </span>
                  <span className="font-bold text-gray-800">
                    {member.revenue.actual.toLocaleString()} / {member.revenue.target.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${getProgressBarColor(member.revenue.percentage)}`} 
                    style={{ width: `${member.revenue.percentage}%` }}
                  ></div>
                </div>
              </div>

              {/* Visits Metric */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="flex items-center gap-1 text-gray-600">
                    <MapPin size={12} /> الزيارات
                  </span>
                  <span className="font-bold text-gray-800">
                    {member.visits.actual} / {member.visits.target}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${getProgressBarColor(member.visits.percentage)}`} 
                    style={{ width: `${member.visits.percentage}%` }}
                  ></div>
                </div>
              </div>

              {/* Calls Metric */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="flex items-center gap-1 text-gray-600">
                    <Phone size={12} /> المكالمات
                  </span>
                  <span className="font-bold text-gray-800">
                    {member.calls.actual} / {member.calls.target}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full ${getProgressBarColor(member.calls.percentage)}`} 
                    style={{ width: `${member.calls.percentage}%` }}
                  ></div>
                </div>
              </div>

            </div>
            
            {/* Decoration */}
            <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent via-primary to-transparent opacity-20"></div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SalesTeamPerformance;
