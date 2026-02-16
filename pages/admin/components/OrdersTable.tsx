import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { ChevronDown, ChevronUp, Filter, RefreshCw, MessageSquare, Send } from 'lucide-react';
import { useTranslation } from '../../../i18n/useTranslation';
import { useStore } from '../../../store';

interface Order {
  order_id: string;
  user_id: string;
  status: string;
  total: number;
  timestamp: string;
  customer_name?: string;
  firstname?: string;
  lastname?: string;
  [key: string]: any;
}

// Helper function to merge firstname and lastname
const transformOrderData = (data: any[]): Order[] => {
  return (data || []).map(item => ({
    ...item,
    customer_name: `${item.firstname || ''} ${item.lastname || ''}`.trim() || item.customer_name || 'Unknown'
  }));
};
const is_idle_order = (order: Order): boolean => {
  //idle orders definition: orders that are in 'O' status for more than 6 hours, orders that are in 'P' status for more than 24 hours, or orders that are in 'E' status for more than 48 hours
  const orderTime = new Date(order.timestamp).getTime();
  const now = Date.now();
  const hoursIdle = (now - orderTime) / (1000 * 60 * 60);

  return ((order.status === 'O' && hoursIdle > 6) ||
          (order.status === 'P' && hoursIdle > 24) ||
          (order.status === 'E' && hoursIdle > 48));
} 



const OrdersTable: React.FC = () => {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortField, setSortField] = useState<keyof Order>('timestamp');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [pageSize, setPageSize] = useState(50);
  const [lastSync, setLastSync] = useState<string>('');
  const [expandedCommentOrderId, setExpandedCommentOrderId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [submittingCommentOrderId, setSubmittingCommentOrderId] = useState<string | null>(null);
  const { user } = useStore();

  useEffect(() => {
    fetchOrders();

    // Subscribe to realtime changes
    const subscription = supabase
      .channel('cscart_orders')
      .on(
      'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cscart_orders',
        },
        (payload) => {
          console.log('📡 Realtime update received:', payload.eventType);
          // Refresh orders when changes occur
          fetchOrders(true);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchOrders = async (forceRefresh = false) => {
    try {
      if (!forceRefresh) {
        setLoading(true);
      }
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('cscart_orders')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(pageSize);

      if (fetchError) {
        throw fetchError;
      }

      setOrders(transformOrderData(data));
      if (forceRefresh) {
        setLastSync(new Date().toLocaleTimeString('ar-SA'));
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
    'P': 'bg-green-100 text-green-800 border border-green-300',
    'C': 'bg-green-500 text-green-800 border border-green-300',
    'O': 'bg-orange-100 text-orange-800 border border-orange-300',
    'E': 'bg-purple-100 text-purple-800 border border-purple-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border border-gray-300';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {

      'P': 'تم الدفع',
      'C': 'مكتمل',
      'O': 'قيد الانتظار',
      'E': 'جاري شحنه',
      'D': 'تم الإلغاء'
    };
    return labels[status] || status;
  };

  const filteredOrders = orders.filter(order => 
    !filterStatus || order.status === filterStatus
  );

  const handleSort = (field: keyof Order) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleSubmitComment = async (orderId: string) => {
    if (!commentInput.trim() || !user?.id) return;

    try {
      setSubmittingCommentOrderId(orderId);
      
      const { error } = await supabase.from('idle_order_comments').insert([
        {
          order_id: orderId,
          user_id: user.id,
          user_name: user.name || user.email || 'Unknown',
          comment_text: commentInput.trim(),
          created_at: new Date().toISOString(),
        },
      ]);

      if (error) throw error;

      setCommentInput('');
      setExpandedCommentOrderId(null);
      
      console.log('✅ Comment added successfully');
    } catch (err) {
      console.error('❌ Error adding comment:', err);
    } finally {
      setSubmittingCommentOrderId(null);
    }
  };

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];

    if (aVal == null || bVal == null) return 0;

    const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortDirection === 'asc' ? comparison : -comparison;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
      </div>
    );
  }

return (
    <div className="bg-glass-100 border border-border-glass rounded-2xl backdrop-blur-xl p-6">
    <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-gray-800">جدول الطلبات</h2>
            {lastSync && (
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                آخر تحديث: {lastSync}
              </span>
            )}
        </div>
        <div className="flex items-center gap-2">
            <button
                onClick={() => fetchOrders(true)}
                className="flex items-center gap-2 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
                title="تحديث البيانات من CS-Cart"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              تحديث
            </button>
        </div>
    </div>

    {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-300 rounded-lg text-red-800">
            {error}
        </div>
    )}

    <div className="flex gap-4 mb-6 items-center">
        <div className="flex items-center gap-2">
            <Filter size={20} className="text-gray-600" />
            <select
            value={filterStatus}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
            <option value="">جميع الحالات</option>
            <option value="P">تم الدفع</option>
            <option value="C">مكتمل</option>
            <option value="O">قيد الانتظار</option>
            <option value="E">جاري شحنه</option>
            <option value="D">تم الإلغاء</option>
            </select>
        </div>
        <div className="text-xs text-gray-900 bg-gray-100 px-3 py-1.5 rounded-full">
            إجمالي الطلبات: <span className="font-bold text-gray-800">{sortedOrders.length}</span>
        </div>
    </div>

    <div className="overflow-x-auto">
        <table className="w-full text-center border-collapse">
            <thead>
            <tr className="bg-linear-to-l from-gray-50 to-gray-100 border-b-2 border-gray-300">
                <th className="p-3 text-gray-800 font-bold cursor-pointer hover:bg-gray-200" onClick={() => handleSort('order_id')}>
                    <div className="flex items-center justify-center gap-2">
                    رقم الطلب
                    {sortField === 'order_id' && (
                        sortDirection === 'asc' ? <ChevronUp size={18} /> : <ChevronDown size={18} />
                    )}
                    </div>
                </th>
                <th className="p-3 text-gray-800 font-bold cursor-pointer hover:bg-gray-200" onClick={() => handleSort('timestamp')}>
                    <div className="flex items-center justify-center gap-2">
                    التاريخ
                    {sortField === 'timestamp' && (
                        sortDirection === 'asc' ? <ChevronUp size={18} /> : <ChevronDown size={18} />
                    )}
                    </div>
                </th>
                <th className="p-3 text-gray-800 font-bold cursor-pointer hover:bg-gray-200" onClick={() => handleSort('user_id')}>
                    <div className="flex items-center justify-center gap-2">
                    العميل
                    {sortField === 'user_id' && (
                        sortDirection === 'asc' ? <ChevronUp size={18} /> : <ChevronDown size={18} />
                    )}
                    </div>
                </th>
                <th className="p-3 text-gray-800 font-bold cursor-pointer hover:bg-gray-200" onClick={() => handleSort('status')}>
                    <div className="flex items-center justify-center gap-2">
                    الحالة
                    {sortField === 'status' && (
                        sortDirection === 'asc' ? <ChevronUp size={18} /> : <ChevronDown size={18} />
                    )}
                    </div>
                </th>
                <th className="p-3 text-gray-800 font-bold cursor-pointer hover:bg-gray-200" onClick={() => handleSort('total')}>
                    <div className="flex items-center justify-center gap-2">
                    الإجمالي
                    {sortField === 'total' && (
                        sortDirection === 'asc' ? <ChevronUp size={18} /> : <ChevronDown size={18} />
                    )}
                    </div>
                </th>
                <th className="p-3 text-gray-800 font-bold text-center">الإجراءات</th>
            </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
            {sortedOrders.length === 0 ? (
                <tr>
                    <td colSpan={6} className="p-4 text-center text-gray-500">
                    لا توجد طلبات
                    </td>
                </tr>
            ) : (
                sortedOrders.flatMap((order) => [
                    <tr key={order.order_id} className="hover:bg-blue-50/30 transition-colors text-sm">
                    <td className="p-3 font-bold text-brand-500 text-center">{order.order_id}</td>
                    <td className="p-3 text-gray-900 text-xs text-center">
                        {new Date(order.timestamp).toLocaleDateString('ar-SA')}
                    </td>
                    <td className="p-3 text-gray-800 font-medium text-center">{order.customer_name}</td>
                    <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                            <span className={`inline-block w-2 h-2 rounded-full ${
                            order.status === 'C' ? 'bg-green-500' :
                            order.status === 'P' ? 'bg-blue-500' :
                            order.status === 'O' ? 'bg-amber-500' :
                          'bg-red-500'
                            }`} />
                            <span className="text-xs font-medium">{getStatusLabel(order.status)}</span>
                        </div>
                    </td>
                    <td className="p-3 font-bold text-green-600 text-center">
                        {Number(order.total).toLocaleString('ar-SA', { 
                            style: 'currency', 
                            currency: 'SAR',
                            minimumFractionDigits: 0
                        })}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => {
                          setExpandedCommentOrderId(
                            expandedCommentOrderId === order.order_id ? null : order.order_id
                          );
                          setCommentInput('');
                        }}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                          expandedCommentOrderId === order.order_id
                            ? 'bg-blue-500 text-white'
                            : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                        }`}
                        title="إضافة تعليق"
                      >
                        <MessageSquare size={14} />
                        تعليق
                      </button>
                    </td>
                    </tr>,
                    expandedCommentOrderId === order.order_id && is_idle_order(order) && (
                      <tr key={`comment-${order.order_id}`} className="bg-gradient-to-b from-blue-50 to-white border-b-2 border-blue-200">
                        <td colSpan={6} className="p-6">
                          <div className="space-y-3">
                            <label className="block text-sm font-semibold text-gray-700 text-right">
                              أضف تعليقك على الطلب رقم {order.order_id}
                            </label>
                            <div className="flex gap-2 items-end">
                              <textarea
                                value={commentInput}
                                onChange={(e) => setCommentInput(e.target.value)}
                                placeholder="اكتب تعليقك هنا..."
                                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                rows={3}
                              />
                              <button
                                onClick={() => handleSubmitComment(order.order_id)}
                                disabled={!commentInput.trim() || submittingCommentOrderId === order.order_id}
                                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed inline-flex items-center gap-2 font-medium transition-colors"
                              >
                                {submittingCommentOrderId === order.order_id ? (
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <Send size={16} />
                                )}
                                إرسال
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )
                ])
            )}
            </tbody>
        </table>
    </div>

    </div>
);
};

export default OrdersTable;

