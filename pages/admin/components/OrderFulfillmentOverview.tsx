import React, { useMemo, useState, useEffect } from 'react';
import { AlertTriangle, Clock3, Loader2, PackageCheck, Percent, RefreshCw, Wallet, XCircle, MessageSquare, Send, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { normalizeIdentity, parseDateValue, parseNumber } from '../services/dataHelpers';
import { fetchOrderFulfillmentDataForRange } from '../services/orderFulfillmentService';
import { supabase } from '../../../lib/supabase';
import CommentModal from './CommentModal';
interface NormalizedOrderRow {
  key: string;
  displayName: string;
  timestamp: Date;
  statusCode: string;
  statusName: string;
  total: number;
  orderId?: string | number;
}

interface VendorFulfillment {
  key: string;
  displayName: string;
  totalOrders: number;
  deliveredOrders: number;
  pendingOrders: number;
  idleOrders: number;
  issuesOrders: number;
  fulfillmentRate: number;
  deliveredRevenue: number;
  paidRevenue: number;
  averageOrderValue: number;
  lastOrderDate: Date | null;
}

interface IdleOrder extends NormalizedOrderRow {
  hoursIdle: number;
  comments: { user: string; text: string; timestamp: Date }[];
}

const RANGE_DAYS = 60;
const IDLE_HOURS_THRESHOLD = 72;

const parseOrderTimestamp = (value: unknown): Date | null => {
  if (value == null) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'number') {
    const asMillis = value > 1e12 ? value : value * 1000;
    const date = new Date(asMillis);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const raw = String(value).trim();
  if (!raw) return null;

  if (/^\d+$/.test(raw)) {
    const n = Number(raw);
    if (Number.isFinite(n)) {
      const asMillis = n > 1e12 ? n : n * 1000;
      const date = new Date(asMillis);
      if (!Number.isNaN(date.getTime())) return date;
    }
  }

  return parseDateValue(raw);
};

const normalizeOrder = (order: any, vendorNames: Map<string, string>): NormalizedOrderRow | null => {
  const timestamp = parseOrderTimestamp(order.timestamp || order.created_at);
  if (!timestamp) return null;

  const companyId = String(order.company_id || '').trim();
  const keySource = companyId || order.company || 'unassigned-vendor';
  const key = normalizeIdentity(keySource);
  if (!key) return null;

  // Lookup vendor name from map by company_id, fallback to order.company
  const displayName =
    (companyId && vendorNames.get(companyId)) ||
    (order.company || '').trim() ||
  'Unassigned Vendor';

  return {
    key,
    displayName,
    timestamp,
    statusCode: (order.status || '').toUpperCase().trim(),
    statusName: (order.status_name || '').trim(),
    total: parseNumber(order.total ?? order.total_amount ?? order.amount),
    orderId: order.id || order.order_id || Math.random()
  };
};

const OrderFulfillmentOverview: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vendors, setVendors] = useState<VendorFulfillment[]>([]);
  const [loadAllMode, setLoadAllMode] = useState(false);
  const [idleOrders, setIdleOrders] = useState<IdleOrder[]>([]);
  const [expandedIdleOrder, setExpandedIdleOrder] = useState<string | number | null>(null);
  const [expandedVendor, setExpandedVendor] = useState<string | null>(null);
  const [vendorOrders, setVendorOrders] = useState<Record<string, NormalizedOrderRow[]>>({});
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
  const [selectedIdleOrderId, setSelectedIdleOrderId] = useState<string | number | null>(null);

  const rangeStart = useMemo(() => {
    const now = new Date();
    const past = new Date(now);
    past.setDate(now.getDate() - RANGE_DAYS);
    return past;
  }, []);

  useEffect(() => {
    void load();
  }, []);

  const load = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchOrderFulfillmentDataForRange(rangeStart, new Date(), loadAllMode ? 10000 : 200);
      if (!data || !data.ordersData) {
        setError('Failed to fetch order fulfillment data.');
        setVendors([]);
        setIdleOrders([]);
        setLoading(false);
        return;
      }

      if (data.ordersData.length === 0) {
        setError('No order fulfillment data found for the selected range.');
        setVendors([]);
        setIdleOrders([]);
        setLoading(false);
        return;
      }

      // Build vendor name map from vendorsData
      const vendorNamesMap = new Map<string, string>();
      data.vendorsData.forEach((vendor: any) => {
        const companyId = String(vendor.company_id || '').trim();
        const companyName = String(vendor.company_name || '').trim();
        if (companyId && companyName) {
          vendorNamesMap.set(companyId, companyName);
        }
      });

      // Normalize orders
      const normalizedOrders: NormalizedOrderRow[] = [];
      data.ordersData.forEach((order: any) => {
        const normalized = normalizeOrder(order, vendorNamesMap);
        if (normalized && normalized.timestamp >= rangeStart) {
          normalizedOrders.push(normalized);
        }
      });
      
      if (normalizedOrders.length === 0) {
        setError('No valid orders found in the selected date range.');
        setVendors([]);
        setIdleOrders([]);
        setLoading(false);
        return;
      }

      // Group orders by vendor and calculate idle orders
      const vendorMap = new Map<string, VendorFulfillment>();
      const vendorOrdersMap: Record<string, NormalizedOrderRow[]> = {};
      const now = new Date();
      const idle: IdleOrder[] = [];

      normalizedOrders.forEach((order) => {
        // Group by vendor
        let vendor = vendorMap.get(order.key);
        if (!vendor) {
          vendor = {
            key: order.key,
            displayName: order.displayName,
            totalOrders: 0,
            deliveredOrders: 0,
            pendingOrders: 0, 
            idleOrders: 0,
            issuesOrders: 0,
            fulfillmentRate: 0,
            deliveredRevenue: 0,
            paidRevenue: 0,
            averageOrderValue: 0,
            lastOrderDate: null
          };
          vendorMap.set(order.key, vendor);
          vendorOrdersMap[order.key] = [];
        }

        // Store order for each vendor
        vendorOrdersMap[order.key].push(order);

        vendor.totalOrders += 1;
        if (order.statusCode === 'C' || order.statusCode === 'P') {
          vendor.deliveredOrders += 1;
          vendor.deliveredRevenue += order.total;
        }
        if (order.statusCode === 'O') {
          vendor.pendingOrders += 1;
        }
        const hoursSinceOrder = (now.getTime() - order.timestamp.getTime()) / (1000 * 60 * 60);
        if (order.statusCode === 'O' && hoursSinceOrder >= IDLE_HOURS_THRESHOLD) {
          vendor.idleOrders += 1;
          // Add to idle orders list (comments will be fetched from database)
          idle.push({
            ...order,
            hoursIdle: Math.round(hoursSinceOrder),
            comments: []
          });
        }
        if (['Y', 'I', 'F'].includes(order.statusCode)) {
          vendor.issuesOrders += 1;
        }
        // Update last order date
        if (!vendor.lastOrderDate || order.timestamp > vendor.lastOrderDate) {
          vendor.lastOrderDate = order.timestamp;
        }
      });

      // Finalize calculations
      const finalizedVendors: VendorFulfillment[] = [];
      vendorMap.forEach((vendor) => {
        vendor.fulfillmentRate = vendor.totalOrders > 0
          ? Math.round((vendor.deliveredOrders / vendor.totalOrders) * 100)
          : 0;
        vendor.averageOrderValue =  vendor.deliveredOrders > 0
          ? vendor.deliveredRevenue / vendor.deliveredOrders
          : 0;
        finalizedVendors.push(vendor);
      });

      // Sort by total orders desc
      finalizedVendors.sort((a, b) => b.totalOrders - a.totalOrders);
      
      // Sort idle orders by hours idle (highest first)
      idle.sort((a, b) => b.hoursIdle - a.hoursIdle);

      // Fetch comments from database for idle orders
      if (idle.length > 0) {
        try {
          const orderIds = idle.map(order => String(order.orderId));
          const { data: dbComments, error: fetchError } = await supabase
            .from('idle_order_comments')
            .select('*')
            .in('order_id', orderIds)
            .order('created_at', { ascending: true });

          if (!fetchError && dbComments) {
            // Group comments by order_id
            const commentsByOrderId: Record<string, Array<{ user: string; text: string; timestamp: Date }>> = {};
            dbComments.forEach((comment: any) => {
              if (!commentsByOrderId[comment.order_id]) {
                commentsByOrderId[comment.order_id] = [];
              }
              commentsByOrderId[comment.order_id].push({
                user: comment.user_name || 'Unknown',
                text: comment.comment_text,
                timestamp: new Date(comment.created_at)
              });
            });

            // Update idle orders with database comments
            idle.forEach((order) => {
              order.comments = commentsByOrderId[String(order.orderId)] || [];
            });
          }
        } catch (err) {
          console.warn('Failed to fetch comments from database:', err);
          // Fallback to empty comments if fetch fails
          idle.forEach(order => {
            order.comments = [];
          });
        }
      }

      setVendors(finalizedVendors);
      setIdleOrders(idle);
      setVendorOrders(vendorOrdersMap);
      setLoading(false);
    } catch (err) {
      console.error('Error loading order fulfillment data:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred while loading data.');
      setVendors([]);
      setIdleOrders([]);
      setLoading(false);
    }
  };

  const summary = useMemo(() => {
    const totalOrders = vendors.reduce((sum, vendor) => sum + vendor.totalOrders, 0);
    const totalDelivered = vendors.reduce((sum, vendor) => sum + vendor.deliveredOrders, 0);
    const totalPending = vendors.reduce((sum, vendor) => sum + vendor.pendingOrders, 0);
    const totalIdle = vendors.reduce((sum, vendor) => sum + vendor.idleOrders, 0);
    const totalIssues = vendors.reduce((sum, vendor) => sum + vendor.issuesOrders, 0);
    const totalRevenue = vendors.reduce((sum, vendor) => sum + vendor.deliveredRevenue, 0);
    const paidRevenue = vendors.reduce((sum, vendor) => sum + vendor.paidRevenue, 0);
    const fulfillmentRate = totalOrders > 0 ? Math.round((totalDelivered / totalOrders) * 100) : 0;

    return {
      totalOrders,
      totalDelivered,
      totalPending,
      totalIdle,
      totalIssues,
      totalRevenue,
      paidRevenue,
      fulfillmentRate
    };
  }, [vendors]);

  if (error) {
    const isEmptyData = error.includes('empty') || error.includes('no orders');
    return (
      <div className="card-glass p-6 rounded-2xl border border-red-200 bg-red-50/60">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="text-red-700 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-red-900 mb-2">Unable to Load Order Data</h3>
            <p className="text-red-700 text-sm mb-3">{error}</p>
            {isEmptyData && (
              <div className="bg-red-100/50 rounded p-3 mb-3 text-sm text-red-800 space-y-1">
                <p className="font-medium">Next Steps:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Check that CS-Cart API sync is running</li>
                  <li>Verify data exists in CS-Cart</li>
                  <li>Check Supabase console for the <code className="bg-red-200 px-1 rounded">cscart_orders</code> table</li>
                </ul>
              </div>
            )}
            <div className="flex gap-2">
              {!loadAllMode && error?.includes('total orders exist') && (
                <button
                  onClick={() => {
                    setLoadAllMode(true);
                    void load();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors text-sm font-medium"
                >
                  Load All Data
                </button>
              )}
              <button
                onClick={() => void load()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <div className="card-glass p-5 rounded-xl border border-white/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Order Fulfillment by Vendor</h2>
            <p className="text-sm text-gray-500">
              Grouped by vendor with delivered, pending, idle, and issues buckets for the last {RANGE_DAYS} days.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Source: `ordersService.ts` (Supabase-backed).
            </p>
          </div>
          <button
            onClick={() => void load()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-8 gap-4">
        <div className="card-glass p-4 rounded-xl border border-white/60">
          <p className="text-xs text-gray-500 uppercase">Orders</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{summary.totalOrders}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-green-200 bg-green-50/40">
          <p className="text-xs text-gray-500 uppercase">Delivered</p>
          <p className="text-2xl font-bold text-green-700 mt-1">{summary.totalDelivered}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-amber-200 bg-amber-50/40">
          <p className="text-xs text-gray-500 uppercase">Pending</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{summary.totalPending}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-orange-200 bg-orange-50/40">
          <p className="text-xs text-gray-500 uppercase">Idle</p>
          <p className="text-2xl font-bold text-orange-700 mt-1">{summary.totalIdle}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-red-200 bg-red-50/40">
          <p className="text-xs text-gray-500 uppercase">Issues</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{summary.totalIssues}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-blue-200 bg-blue-50/40">
          <p className="text-xs text-gray-500 uppercase">Fulfillment</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">{summary.fulfillmentRate}%</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-emerald-200 bg-emerald-50/40">
          <p className="text-xs text-gray-500 uppercase">Revenue</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{Math.round(summary.totalRevenue).toLocaleString()}</p>
        </div>
        <div className="card-glass p-4 rounded-xl border border-teal-200 bg-teal-50/40">
          <p className="text-xs text-gray-500 uppercase">Paid Revenue</p>
          <p className="text-2xl font-bold text-teal-700 mt-1">{Math.round(summary.paidRevenue).toLocaleString()}</p>
        </div>
      </div>

      <div className="space-y-4">
        {vendors.length === 0 && (
          <div className="card-glass p-8 rounded-xl border border-white/60 text-center text-gray-500">
            No order fulfillment records found in the selected range.
          </div>
        )}

        {/* Idle Orders Section */}
        {idleOrders.length > 0 && (
          <div className="card-glass p-6 rounded-xl border border-orange-200 bg-orange-50/40">
            <div className="flex items-center gap-3 mb-4">
              <Clock3 size={24} className="text-orange-600" />
              <h3 className="text-xl font-bold text-orange-900">⚠️ Idle Orders ({idleOrders.length})</h3>
            </div>

            <div className="space-y-4">
              {idleOrders.map((order) => (
                <div key={`${order.orderId}-idle`} className="bg-gray-200 rounded-lg  p-4">
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Order ID</p>
                      <p className="font-semibold text-gray-900">{order.orderId}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Vendor</p>
                      <p className="font-semibold text-gray-900">{order.displayName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Created</p>
                      <p className="font-semibold text-gray-900">{order.timestamp.toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Hours Idle</p>
                      <p className="font-semibold text-orange-700">{order.hoursIdle}h</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Amount</p>
                      <p className="font-semibold text-emerald-700">{Math.round(order.total).toLocaleString()} ر.س</p>
                    </div>
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-xs text-gray-500 uppercase">Status</p>
                        <p className="font-semibold text-amber-700">{order.statusCode}</p>
                      </div>
                      <button
                        onClick={() => setExpandedIdleOrder(expandedIdleOrder === order.orderId ? null : order.orderId)}
                        className="flex items-center gap-1 px-2 py-1 text-sm rounded bg-orange-100 text-orange-700 hover:bg-orange-200 transition-colors"
                      >
                        <MessageSquare size={14} />
                        {order.comments.length}
                        {expandedIdleOrder === order.orderId ? (
                          <ChevronUp size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Comments Section */}
                  {expandedIdleOrder === order.orderId && (
                    <div className="border-t border-orange-100 pt-4 mt-4">
                      {order.comments.length > 0 ? (
                        <div className="space-y-2 mb-4 max-h-40 overflow-y-auto bg-gray-50 rounded p-3 border border-gray-200">
                          {order.comments.map((comment, idx) => (
                            <div key={idx} className="text-sm border-b border-gray-200 pb-2 last:border-b-0">
                              <p className="font-medium text-gray-900">{comment.user}</p>
                              <p className="text-gray-600">{comment.text}</p>
                              <p className="text-xs text-gray-400">{comment.timestamp.toLocaleString('en-US')}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="mb-4 p-3 bg-gray-50 rounded text-sm text-gray-500 italic">
                          No comments yet. Click "Add Comment" to start.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {vendors.map((vendor) => (
          <div key={vendor.key} className="card-glass p-5 rounded-xl border border-white/60">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3 flex-1">
                <button
                  onClick={() => setExpandedVendor(expandedVendor === vendor.key ? null : vendor.key)}
                  className="flex-shrink-0 p-1 hover:bg-gray-200 rounded transition-colors"
                >
                  {expandedVendor === vendor.key ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold">
                  {(vendor.displayName.trim().charAt(0) || '?').toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-gray-900">{vendor.displayName}</p>
                  <p className="text-xs text-gray-500">
                    Last order: {vendor.lastOrderDate ? vendor.lastOrderDate.toLocaleDateString() : '-'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
                  <PackageCheck size={12} />
                  {vendor.deliveredOrders}/{vendor.totalOrders} Delivered
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">
                  Pending {vendor.pendingOrders}
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold">
                  <Clock3 size={12} />
                  Idle {vendor.idleOrders}
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
                  <XCircle size={12} />
                  Issues {vendor.issuesOrders}
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">
                  <Wallet size={12} />
                  Revenue {Math.round(vendor.deliveredRevenue).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-4">
              <div className="bg-gray-200 border border-gray-100 rounded-xl p-3">
                <p className="text-xs text-gray-500 uppercase">Orders</p>
                <p className="text-lg font-bold text-gray-900 mt-1">{vendor.totalOrders}</p>
              </div>
              <div className="bg-gray-200 border border-gray-100 rounded-xl p-3">
                <p className="text-xs text-gray-500 uppercase">Fulfillment</p>
                <p className="text-lg font-bold text-blue-700 mt-1 inline-flex items-center gap-1">
                  <Percent size={14} />
                  {vendor.fulfillmentRate}%
                </p>
              </div>
              <div className="bg-gray-200 border border-gray-100 rounded-xl p-3">
                <p className="text-xs text-gray-500 uppercase">Idle</p>
                <p className="text-lg font-bold text-orange-700 mt-1">{vendor.idleOrders}</p>
              </div>
              <div className="bg-gray-200 border border-gray-100 rounded-xl p-3">
                <p className="text-xs text-gray-500 uppercase">Revenue</p>
                <p className="text-lg font-bold text-emerald-700 mt-1">{Math.round(vendor.deliveredRevenue).toLocaleString()}</p>
              </div>
              <div className="bg-gray-200 border border-gray-100 rounded-xl p-3">
                <p className="text-xs text-gray-500 uppercase">Avg Order Value</p>
                <p className="text-lg font-bold text-indigo-700 mt-1">{Math.round(vendor.averageOrderValue).toLocaleString()}</p>
              </div>
            </div>

            {/* Expanded Orders List */}
            {expandedVendor === vendor.key && (vendorOrders[vendor.key] || []).length > 0 && (
              <div className="border-t border-gray-200 pt-4 mt-4">
                <h4 className="font-semibold text-gray-800 mb-3">Orders from {vendor.displayName} ({(vendorOrders[vendor.key] || []).length})</h4>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {(vendorOrders[vendor.key] || []).map((order) => (
                    <div key={`${order.orderId}-vendor`} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-gray-900">ID: {order.orderId}</p>
                          <p className="text-xs text-gray-600">Created: {order.timestamp.toLocaleString('en-US')}</p>
                          <p className="text-xs text-gray-600">Status: {order.statusCode}</p>
                        </div>
                        <p className="text-sm font-semibold text-emerald-700">{Math.round(order.total).toLocaleString()} ر.س</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Comment Modal */}
        <CommentModal
          isOpen={isCommentModalOpen}
          orderId={selectedIdleOrderId}
          onClose={() => {
            setIsCommentModalOpen(false);
            setSelectedIdleOrderId(null);
          }}
        />
      </div>
    </div>
  );
}

export default OrderFulfillmentOverview;

