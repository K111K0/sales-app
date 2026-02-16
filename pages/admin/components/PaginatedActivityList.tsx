import React, { useMemo, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ShoppingCart, MapPin, Phone, FileText } from 'lucide-react';

interface Activity {
  type: 'order' | 'visit' | 'call' | 'quotation';
  user: string;
  customer: string;
  timestamp: Date | string;
  displayTime?: string;
  amount?: number;
  userDisplayName?: string;
  [key: string]: any;
}

interface PaginatedActivityListProps {
  activities: Activity[];
  isLoading?: boolean;
  itemsPerPage?: number;
}

const ITEMS_PER_PAGE = 50; // Show 50 at a time instead of all

// Helper to get fresh relative time
const getRelativeTime = (timestamp: Date | string): string => {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'الآن';
  if (diffMins < 60) return `منذ ${diffMins}د`;
  if (diffHours < 24) return `منذ ${diffHours}س`;
  if (diffDays < 7) return `منذ ${diffDays}أ`;
  return date.toLocaleDateString('ar-SA');
};

const typeConfig: Record<string, any> = {
  order: { icon: ShoppingCart, label: 'طلب', color: 'text-orange-600', bg: 'bg-orange-100' },
  visit: { icon: MapPin, label: 'زيارة', color: 'text-green-600', bg: 'bg-green-100' },
  call: { icon: Phone, label: 'اتصال', color: 'text-blue-600', bg: 'bg-blue-100' },
  quotation: { icon: FileText, label: 'عرض', color: 'text-purple-600', bg: 'bg-purple-100' }
};

export const PaginatedActivityList: React.FC<PaginatedActivityListProps> = ({ 
  activities, 
  isLoading = false,
  itemsPerPage = ITEMS_PER_PAGE 
}) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [updateTrigger, setUpdateTrigger] = useState(0); // Force re-render every minute

  // Update relative times every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setUpdateTrigger(prev => prev + 1);
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, []);

  // Filter and paginate activities
  const paginatedData = useMemo(() => {
    const filtered = activities.filter(a => a.user && a.user.trim());
    const sorted = [...filtered].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    
    const totalPages = Math.ceil(sorted.length / itemsPerPage);
    const start = currentPage * itemsPerPage;
    const end = start + itemsPerPage;
    
    return {
      items: sorted.slice(start, end),
      totalItems: sorted.length,
      totalPages,
      currentPage
    };
  }, [activities, currentPage, itemsPerPage, updateTrigger]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-gray-500 text-sm">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Activities List */}
      <div className="space-y-3">
        {paginatedData.items.length > 0 ? (
          paginatedData.items.map((activity, i) => {
            const config = typeConfig[activity.type] || typeConfig.order;
            const IconComponent = config.icon;

            return (
              <div 
                key={`${activity.user}-${activity.timestamp.getTime()}-${i}`}
                className="flex items-start gap-4 p-3 rounded-lg  hover:bg-gray-200 transition-colors border border-white/20 group"
              >
                <div className={`p-2 rounded-lg ${config.bg} shrink-0 group-hover:scale-110 transition-transform`}>
                  <IconComponent className={`w-5 h-5 ${config.color}`} />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-gray-900 truncate">
                      {activity.userDisplayName || activity.user}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full text-strong bg-opacity-80 ${config.bg.replace('bg-', 'bg-').replace('-100', '-500')}`}>
                      {config.label}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 truncate">
                    مع: <span className="font-medium">{activity.customer}</span>
                  </p>
                  {activity.amount && (
                    <p className="text-sm text-green-600 font-semibold">
                      {activity.amount.toLocaleString()} ر.س
                    </p>
                  )}
                </div>
                
                <div className="text-right shrink-0">
                  <p className="text-xs text-gray-500 font-medium">{getRelativeTime(activity.timestamp)}</p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">لا توجد تفاعلات حالياً</p>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {paginatedData.totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-white/20">
          <button
            onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
            disabled={currentPage === 0}
            className="p-2 rounded-lg bg-gray-100 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="text-sm text-gray-600">
            الصفحة <span className="font-bold">{paginatedData.currentPage + 1}</span> من <span className="font-bold">{paginatedData.totalPages}</span>
            {' '} ({paginatedData.totalItems} إجمالي)
          </span>

          <button
            onClick={() => setCurrentPage(p => Math.min(paginatedData.totalPages - 1, p + 1))}
            disabled={currentPage === paginatedData.totalPages - 1}
            className="p-2 rounded-lg bg-gray-100 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

