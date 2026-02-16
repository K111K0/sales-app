import React, { useState, useMemo, useEffect } from 'react';
import { X, Search, Filter, Phone, MapPin, FileText, ShoppingCart, RefreshCw } from 'lucide-react';

interface ActivityLog {
  type: 'order' | 'visit' | 'call' | 'quotation';
  user: string;
  userId?: string;
  customer: string;
  customerId?: string;
  timestamp: Date;
  displayTime: string;
  amount?: number;
  rawData?: Record<string, any>;
  userDisplayName?: string;  // Normalized agent name
  userData?: Record<string, any>;  // Full agent data
  customerData?: Record<string, any>;  // Full customer data
}

interface ActivityLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activities: ActivityLog[];
  isLoading?: boolean;
  onRefresh?: () => Promise<void>;
}

const ActivityLogsModal: React.FC<ActivityLogsModalProps> = ({
  isOpen,
  onClose,
  activities,
  isLoading = false,
  onRefresh
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'order' | 'visit' | 'call' | 'quotation'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const itemsPerPage = 25;

  // Reset modal state on open to avoid stale filters from previous sessions.
  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setSelectedFilter('all');
    setCurrentPage(1);
  }, [isOpen]);

  // Handle refresh
  const handleRefresh = async () => {
    if (!onRefresh || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Filter and search activities
  const filteredActivities = useMemo(() => {
    let filtered = [...activities];

    // Filter by type
    if (selectedFilter !== 'all') {
      filtered = filtered.filter(a => a.type === selectedFilter);
    }

    // Search across all fields
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(a => {
        const searchableText = `
          ${a.user}
          ${a.userDisplayName || ''}
          ${a.customer}
          ${a.type}
          ${a.displayTime}
          ${a.amount || ''}
          ${JSON.stringify(a.rawData || {})}
        `.toLowerCase();
        return searchableText.includes(query);
      });
    }

    // Sort by timestamp (newest first)
    return filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }, [activities, searchQuery, selectedFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredActivities.length / itemsPerPage);
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginatedActivities = filteredActivities.slice(startIdx, startIdx + itemsPerPage);

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'call':
        return <Phone size={18} className="text-blue-500" />;
      case 'visit':
        return <MapPin size={18} className="text-green-500" />;
      case 'quotation':
        return <FileText size={18} className="text-purple-500" />;
      case 'order':
        return <ShoppingCart size={18} className="text-orange-500" />;
      default:
        return null;
    }
  };

  const getActivityLabel = (type: string) => {
    switch (type) {
      case 'call':
        return 'Call';
      case 'visit':
        return 'Visit';
      case 'quotation':
        return 'Quotation';
      case 'order':
        return 'Order';
      default:
        return type;
    }
  };

  const getActivityDescription = (activity: ActivityLog) => {
    switch (activity.type) {
      case 'call':
        return `Made Call to ${activity.customer}`;
      case 'visit':
        return `Visited ${activity.customer}`;
      case 'quotation':
        return `Created quotation for ${activity.customer}`;
      case 'order':
        return `Created Order for ${activity.customer}${activity.amount ? ` with ${activity.amount.toLocaleString()} ر.س` : ''}`;
      default:
        return '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 animate-fadeIn"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="absolute inset-4 md:inset-8 lg:inset-12 flex flex-col rounded-2xl shadow-2xl overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-white">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">سجل النشاط</h2>
            <p className="text-sm text-gray-600 mt-1">
              {filteredActivities.length} نشاط
              {searchQuery && ` - نتائج البحث عن "${searchQuery}"`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onRefresh && (
              <button
                onClick={handleRefresh}
                disabled={isRefreshing || isLoading}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                title="Refresh activities"
              >
                <RefreshCw size={20} className={`text-gray-600 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Close"
            >
              <X size={24} className="text-gray-600" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-gray-300 focus-within:border-primary focus-within:shadow-md transition-all">
            <Search size={20} className="text-gray-400" />
            <input
              type="text"
              placeholder="ابحث عن اسم المستخدم، العميل، نوع النشاط، أو أي بيانات أخرى..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1); // Reset to first page on search
              }}
              className="flex-1 outline-none text-gray-900 placeholder-gray-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={18} className="text-gray-600" />
            {(['all', 'order', 'visit', 'call', 'quotation'] as const).map(type => {
              const counts = {
                all: activities.length,
                order: activities.filter(a => a.type === 'order').length,
                visit: activities.filter(a => a.type === 'visit').length,
                call: activities.filter(a => a.type === 'call').length,
                quotation: activities.filter(a => a.type === 'quotation').length,
              };

              return (
                <button
                  key={type}
                  onClick={() => {
                    setSelectedFilter(type);
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-2 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${
                    selectedFilter === type
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {type === 'all' && <span>الكل</span>}
                  {type === 'order' && <><ShoppingCart size={14} /> طلبات</>}
                  {type === 'visit' && <><MapPin size={14} /> زيارات</>}
                  {type === 'call' && <><Phone size={14} /> اتصالات</>}
                  {type === 'quotation' && <><FileText size={14} /> عروض</>}
                  <span className="bg-white text-gray-800 text-xs px-2 py-0.5 rounded-full font-bold">
                    {counts[type]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Activities List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50" style={{ minHeight: '300px' }}>
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3" />
                <p className="text-gray-600">جاري التحميل...</p>
              </div>
            </div>
          ) : paginatedActivities.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FileText size={48} className="text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">لا توجد أنشطة مطابقة</p>
              </div>
            </div>
          ) : (
            paginatedActivities.map((activity, idx) => (
              <div
                key={`${activity.type}-${activity.user}-${activity.timestamp.getTime()}-${idx}`}
                className="p-4 bg-white border border-gray-200 rounded-lg hover:shadow-md hover:border-primary/30 transition-all"
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className="mt-1 p-2 bg-gray-100 rounded-lg shrink-0">
                    {getActivityIcon(activity.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-3 mb-2">
                      <span className="text-xs font-bold px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                        {getActivityLabel(activity.type)}
                      </span>
                      <span className="text-xs text-gray-500">{activity.displayTime}</span>
                    </div>

                    <p className="font-semibold text-gray-900 text-sm mb-1">
                      {getActivityDescription(activity)}
                    </p>

                    <div className="flex items-center gap-4 text-xs text-gray-600 mb-2">
                      <span>👤 {activity.userDisplayName || activity.user}</span>
                      <span>🏢 {activity.customer}</span>
                      {activity.amount && <span>💰 {activity.amount.toLocaleString()} ر.س</span>}
                    </div>

                    {/* Raw Data Details */}
                    {activity.rawData && Object.keys(activity.rawData).length > 0 && (
                      <details className="mt-2 cursor-pointer">
                        <summary className="text-xs text-primary font-semibold hover:underline">
                          📋 عرض جميع البيانات
                        </summary>
                        <div className="mt-2  p-3 rounded text-xs overflow-auto max-h-50 border border-gray-200">
                          <table className="w-full text-left">
                            <tbody>
                              {Object.entries(activity.rawData).map(([key, value]) => (
                                <tr key={key} className="border-b border-gray-200 hover:bg-gray-100">
                                  <td className="font-semibold text-gray-700 py-1 px-2 w-1/3">{key}:</td>
                                  <td className="text-gray-600 py-1 px-2 break-word">
                                    {typeof value === 'string' ? value : JSON.stringify(value)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-gray-200 bg-white flex items-center justify-between">
            <div className="text-sm text-gray-600">
              عرض {startIdx + 1} إلى {Math.min(startIdx + itemsPerPage, filteredActivities.length)} من {filteredActivities.length}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                السابق
              </button>
              <div className="flex items-center gap-2">
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityLogsModal;

