import React, { useState, useEffect } from 'react';
import { BNPLOrder, BNPLDocument, BNPLPayment } from '../types';
import { 
  Wallet, TrendingDown, AlertTriangle, Check, Search, RefreshCw, ChevronRight,
  Zap, Shield, BarChart3, Clock, DollarSign, Users, Phone, Mail, Calendar
} from 'lucide-react';
import { useToast } from '../../../utils/useToast'
import { 
  fetchBNPLCustomers,
  fetchBNPLOrdersByCustomerId,
  fetchBNPLTransactionsByCustomerId,
  logSystemEventInDB
} from '../services/bnplService';

interface CustomerData {
  id: string;
  name: string;
  salesRep: string;
  creditLimit: number;
  phone?: string;
  email?: string;
  currentBalance?: number;
  totalDebt?: number;
  totalCredit?: number;
  nextPaymentDue?: string;
  orders: BNPLOrder[];
  payments: BNPLPayment[];
}

interface DetailedCustomer extends CustomerData {
  usedAmount: number;
  totalPaid: number;
  availableCredit: number;
  isOverlimit: boolean;
  usagePercent: number;
}

const BNPLVault: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<DetailedCustomer | null>(null);
  const toast = useToast();

  const loadData = async () => {
    setIsLoading(true);
    try {
      const dbCustomers = await fetchBNPLCustomers();
      
      const customersList: CustomerData[] = await Promise.all(
        dbCustomers.map(async (dbCustomer: any) => {
          const orders = await fetchBNPLOrdersByCustomerId(dbCustomer.id);
          const payments = await fetchBNPLTransactionsByCustomerId(dbCustomer.id);
          
          return {
            id: dbCustomer.id,
            name: dbCustomer.name,
            salesRep: dbCustomer.sales_rep_name || 'Unknown',
            creditLimit: Number(dbCustomer.credit_limit) || 25_000,
            phone: dbCustomer.phone,
            email: dbCustomer.email,
            currentBalance: Number(dbCustomer.current_balance) || 0,
            totalDebt: Number(dbCustomer.total_debt) || 0,
            totalCredit: Number(dbCustomer.total_credit) || 0,
            nextPaymentDue: dbCustomer.next_payment_due,
            orders,
            payments
          };
        })
      );
      
      setCustomers(customersList);
    } catch (error) {
      console.error('❌ Error loading BNPL data:', error);
      toast.error('خطأ في تحميل البيانات');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const enrichCustomer = (customer: CustomerData): DetailedCustomer => {
    const usedAmount = customer.orders.reduce((sum, order) => sum + order.totalAmount, 0);
    // Total paid = sum of transaction amounts for PAID transactions only (by amount, not by order status)
    const totalPaid = customer.payments
      .filter((p) => p.status === 'PAID')
      .reduce((sum, payment) => sum + payment.amount, 0);
    const availableCredit = customer.creditLimit - usedAmount;
    const isOverlimit = usedAmount > customer.creditLimit;
    const usagePercent = (usedAmount / customer.creditLimit) * 100;

    return {
      ...customer,
      usedAmount,
      totalPaid,
      availableCredit,
      isOverlimit,
      usagePercent
    };
  };

  const getStatusStyle = (customer: DetailedCustomer) => {
    if (customer.isOverlimit) {
      return { 
        label: 'متجاوز الحد', 
        icon: AlertTriangle
      };
    }
    if (customer.usagePercent > 80) {
      return { 
        label: 'قريب من الحد', 
        icon: Zap
      };
    }
    return { 
      label: 'بحالة جيدة', 
      icon: Check
    };
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.salesRep.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (selectedCustomer) {
    const enriched = enrichCustomer(selectedCustomer);
    const status = getStatusStyle(enriched);
    const StatusIcon = status.icon;

    return (
      <div className="pb-12 animate-fadeIn">
        {/* Back Button */}
        <button
          onClick={() => setSelectedCustomer(null)}
          className="mb-6 flex items-center gap-2 text-primary hover:text-primary-dark font-semibold transition-colors"
        >
          <ChevronRight className="rotate-180" size={20} />
          عودة
        </button>

        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl p-8 mb-8 glass-panel border border-white/60">
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">{enriched.name}</h2>
                <p className="text-gray-600 dark:text-gray-300 flex items-center gap-2 mb-1">
                  <Users size={16} />
                  {enriched.salesRep}
                </p>
                {(enriched.phone || enriched.email) && (
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-600 dark:text-gray-400">
                    {enriched.phone && (
                      <span className="flex items-center gap-1.5">
                        <Phone size={14} />
                        <a href={`tel:${enriched.phone}`} className="hover:text-primary">{enriched.phone}</a>
                      </span>
                    )}
                    {enriched.email && (
                      <span className="flex items-center gap-1.5">
                        <Mail size={14} />
                        <a href={`mailto:${enriched.email}`} className="hover:text-primary truncate max-w-[200px]">{enriched.email}</a>
                      </span>
                    )}
                  </div>
                )}
                {enriched.nextPaymentDue && (
                  <p className="flex items-center gap-1.5 mt-2 text-sm text-gray-600 dark:text-gray-400">
                    <Calendar size={14} />
                    استحقاق الدفع: {enriched.nextPaymentDue}
                  </p>
                )}
              </div>
              <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl p-4 border border-gray-200 dark:border-gray-600">
                <StatusIcon size={32} className="text-gray-700 dark:text-gray-300" />
              </div>
            </div>

            <div className="inline-block bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-full border border-gray-200 dark:border-gray-600">
              <span className="text-gray-700 dark:text-gray-300 font-semibold text-sm">{status.label}</span>
            </div>
          </div>
        </div>

        {/* Account summary — Debit / Credit (مدين / دائن) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="glass-panel rounded-2xl p-5 border border-white/60">
            <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-3">ملخص الحساب</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">الحد الائتماني المسموح به</span>
                <span className="font-bold text-gray-900 dark:text-white">{enriched.creditLimit.toLocaleString()} ر.س</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">الحد الائتماني المستخدم</span>
                <span
                  className={
                    `font-bold ${enriched.isOverlimit 
                      ? 'text-red-700 dark:text-red-400' 
                      : 'text-gray-900 dark:text-white'
                    }`
                  }
                >
                  {enriched.usedAmount.toLocaleString()} ر.س
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">تم تحصيل</span>
                <span className="font-bold text-green-700 dark:text-green-400">{enriched.totalPaid.toLocaleString()} ر.س</span>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-700 pt-2 flex justify-between">
                <span className="text-gray-700 dark:text-gray-300 font-semibold">الرصيد المتبقي</span>
                <span className="font-bold text-gray-900 dark:text-white">{(enriched.usedAmount - enriched.totalPaid).toLocaleString()} ر.س</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">الحد الائتماني المتاح</span>
                <span className={`font-bold ${
                  enriched.isOverlimit
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-gray-900 dark:text-white'
                }`}>
                  {enriched.isOverlimit
                    ? `-${Math.abs(enriched.availableCredit).toLocaleString()} ر.س`
                    : `${enriched.availableCredit.toLocaleString()} ر.س`
                  }
                </span>
              </div>
            </div>
          </div>
          {(enriched.currentBalance != null && enriched.currentBalance !== 0) || (enriched.totalDebt != null && enriched.totalDebt !== 0) ? (
            <div className="glass-panel rounded-2xl p-5 border border-white/60">
              <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-3">بيانات الحساب (من السجل)</h4>
              <div className="space-y-2 text-sm">
                {enriched.currentBalance != null && enriched.currentBalance !== 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">الرصيد الحالي</span>
                    <span className="font-bold text-gray-900 dark:text-white">{Number(enriched.currentBalance).toLocaleString()} ر.س</span>
                  </div>
                )}
                {enriched.totalDebt != null && enriched.totalDebt !== 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">إجمالي الدين</span>
                    <span className="font-bold text-gray-900 dark:text-white">{Number(enriched.totalDebt).toLocaleString()} ر.س</span>
                  </div>
                )}
                {enriched.totalCredit != null && enriched.totalCredit !== 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">إجمالي الدائن</span>
                    <span className="font-bold text-green-700 dark:text-green-400">{Number(enriched.totalCredit).toLocaleString()} ر.س</span>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Credit Limit */}
          <div className="glass-panel rounded-2xl p-6 border border-white/60">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-gray-500 dark:text-gray-400 text-sm font-semibold mb-1">الحد الائتماني</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{enriched.creditLimit.toLocaleString()}</p>
              </div>
              <Wallet className="text-primary" size={24} />
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden" dir="ltr">
              <div
                className={`h-full rounded-full min-w-0 max-w-full overflow-hidden ${enriched.isOverlimit ? 'bg-red-500' : 'bg-primary'}`}
                style={{ width: `${Math.min(100, enriched.usagePercent)}%` }}
              />
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-3">
              {enriched.isOverlimit ? (
                <>متجاوز بـ: <span className="font-bold">{Math.abs(enriched.availableCredit).toLocaleString()} ر.س</span></>
              ) : (
                <>متاح: <span className="font-bold">{enriched.availableCredit.toLocaleString()} ر.س</span></>
              )}
            </p>
          </div>

          {/* Used Amount */}
          <div className="glass-panel rounded-2xl p-6 border border-white/60">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-gray-500 dark:text-gray-400 text-sm font-semibold mb-1">المبلغ المستخدم</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{enriched.usedAmount.toLocaleString()}</p>
              </div>
              <TrendingDown className="text-primary" size={24} />
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">{enriched.orders.length} طلبات نشطة</p>
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 dark:text-gray-400">نسبة الاستخدام</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{enriched.usagePercent.toFixed(0)}%</p>
            </div>
          </div>

          {/* Total Paid — sum of PAID transaction amounts only (by amount, not order status) */}
          <div className="glass-panel rounded-2xl p-6 border border-white/60">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-gray-500 dark:text-gray-400 text-sm font-semibold mb-1">إجمالي المدفوع</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{enriched.totalPaid.toLocaleString()}</p>
              </div>
              <DollarSign className="text-primary" size={24} />
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">{enriched.payments.filter((p) => p.status === 'PAID').length} دفعات</p>
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 dark:text-gray-400">الرصيد المتبقي</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{(enriched.usedAmount - enriched.totalPaid).toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Orders Section */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 size={24} className="text-primary" />
            الطلبات ({enriched.orders.length})
          </h3>
          
          {enriched.orders.length === 0 ? (
            <div className="glass-panel rounded-2xl p-12 text-center border border-white/60">
              <Shield className="w-12 h-12 text-primary/20 mx-auto mb-3" />
              <p className="text-gray-600 dark:text-gray-400">لا توجد طلبات</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {enriched.orders.map((order) => {
                const paidFromPayments = order.payments.filter(p => p.status === 'PAID').reduce((s, p) => s + p.amount, 0);
                const paid = typeof order.paidAmount === 'number' && !Number.isNaN(order.paidAmount) ? order.paidAmount : paidFromPayments;
                const remaining = typeof order.remainingAmount === 'number' && !Number.isNaN(order.remainingAmount) ? order.remainingAmount : (order.totalAmount - paid);
                const total = order.totalAmount;
                const formatAmount = (n: number) => (Number.isNaN(n) || n == null ? '—' : `${Number(n).toLocaleString()} ر.س`);
                const orderStatusLabel = order.status === 'COMPLETED' ? 'مكتمل' : order.status === 'ACTIVE' ? 'نشط' : order.status === 'DEFAULTED' ? 'متأخر' : order.status;
                return (
                  <div key={order.id} className="group glass-panel rounded-xl p-4 border border-white/60 hover:border-white/80 transition-all hover:shadow-lg">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-bold text-gray-900 dark:text-white">#{order.orderNumber || order.id}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{order.startDate.toLocaleDateString()}</p>
                        {order.dueDate && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">استحقاق: {order.dueDate.toLocaleDateString()}</p>
                        )}
                      </div>
                      <span className="text-xs px-2 py-1 rounded-full font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                        {orderStatusLabel}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">المبلغ</span>
                        <span className="font-bold text-gray-900 dark:text-white">{formatAmount(total)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">مدفوع</span>
                        <span className="font-bold text-gray-900 dark:text-white">{formatAmount(paid)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">متبقي</span>
                        <span className="font-bold text-gray-900 dark:text-white">{formatAmount(remaining)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payments Section */}
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Clock size={24} className="text-primary" />
            السجل المالي ({enriched.payments.length})
          </h3>
          
          {enriched.payments.length === 0 ? (
            <div className="glass-panel rounded-2xl p-12 text-center border border-white/60">
              <Shield className="w-12 h-12 text-primary/20 mx-auto mb-3" />
              <p className="text-gray-600 dark:text-gray-400">لا توجد دفعات</p>
            </div>
          ) : (
            <div className="space-y-3">
              {enriched.payments.map((payment, idx) => {
                const statusLabel = payment.status === 'PAID' ? 'مدفوع' : payment.status === 'OVERDUE' ? 'متأخر' : payment.status === 'PARTIAL' ? 'جزئي' : 'معلق';
                const isOverdue = payment.status === 'OVERDUE';
                const isPaid = payment.status === 'PAID';
                return (
                  <div key={payment.id} className="glass-panel rounded-xl p-4 border border-white/60 hover:border-white/80 transition-all flex justify-between items-center group hover:shadow-lg">
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${isOverdue ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' : isPaid ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-primary/10 text-primary'}`}>
                        {idx + 1}
                      </div>
                      <div>
                        {payment.reference && (
                          <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-0.5">{payment.reference}</p>
                        )}
                        <p className="font-semibold text-gray-900 dark:text-white">{payment.amount.toLocaleString()} ر.س</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{payment.date.toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs px-3 py-1 rounded-full font-bold ${isOverdue ? 'bg-amber-200 text-amber-900 dark:bg-amber-800 dark:text-amber-100' : isPaid ? 'bg-green-200 text-green-900 dark:bg-green-800 dark:text-green-100' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>
                        {statusLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-12 animate-fadeIn">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl mb-8 bg-gradient-to-br from-gray-100 via-primary/20 to-gray-300 border border-white/10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
        
        <div className="relative z-10 p-8 md:p-12">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-4  rounded-2xl shadow-xl">
              <Wallet size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">الآجـل</h1>
              <p className="text-white/70 text-lg">نظام إدارة التمويل الآجل والائتمان</p>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-gray-100 backdrop-blur-xl rounded-xl p-4 border border-white/20">
              <p className="text-white text-xs font-bold mb-2">العملاء النشطين</p>
              <p className="text-3xl font-bold text-white">{customers.length}</p>
            </div>
            <div className="bg-gray-100 backdrop-blur-xl rounded-xl p-4 border border-white/20">
              <p className="text-white text-xs font-bold mb-2">إجمالي الطلبات</p>
              <p className="text-3xl font-bold text-white">{customers.reduce((s, c) => s + c.orders.length, 0)}</p>
            </div>
            <div className="bg-gray-100 backdrop-blur-xl rounded-xl p-4 border border-white/20">
              <p className="text-white text-xs font-bold mb-2">الدفعات المسجلة</p>
              <p className="text-3xl font-bold text-white">{customers.reduce((s, c) => s + c.payments.length, 0)}</p>
            </div>
            <div className="bg-gray-100 backdrop-blur-xl rounded-xl p-4 border border-white/20">
              <p className="text-white text-xs font-bold mb-2">الحد الائتماني الكلي</p>
              <p className="text-3xl font-bold text-white">{customers.reduce((s, c) => s + c.creditLimit, 0).toLocaleString()}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/20 backdrop-blur-xl rounded-xl p-4 border border-white/30">
              <p className="text-white text-xs font-bold mb-2">إجمالي المستخدم</p>
              <p className="text-2xl font-bold text-white">{customers.reduce((s, c) => s + enrichCustomer(c).usedAmount, 0).toLocaleString()} ر.س</p>
            </div>
            <div className="bg-white/20 backdrop-blur-xl rounded-xl p-4 border border-white/30">
              <p className="text-white text-xs font-bold mb-2">إجمالي المدفوع</p>
              <p className="text-2xl font-bold text-white">{customers.reduce((s, c) => s + enrichCustomer(c).totalPaid, 0).toLocaleString()} ر.س</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-8 relative">
        <Search className="absolute right-4 top-3.5 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="ابحث عن عميل أو مندوب..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-4 pr-12 py-4 rounded-xl bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all shadow-sm text-right"
        />
      </div>

      {/* Customers Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
            <p className="text-gray-500 font-semibold">جاري تحميل البيانات...</p>
          </div>
        </div>
      ) : customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-96">
          <Wallet className="w-16 h-16 text-primary/20 mb-4" />
          <p className="text-gray-700 font-semibold">لا توجد عملاء</p>
          <p className="text-gray-500 text-sm mt-1">جدول bnpl_customers فارغ</p>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="flex justify-center py-20">
          <p className="text-gray-500">لا توجد نتائج مطابقة</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((customer) => {
            const enriched = enrichCustomer(customer);
            const status = getStatusStyle(enriched);
            const StatusIcon = status.icon;

            return (
              <button
                key={enriched.id}
                onClick={() => setSelectedCustomer(enriched)}
                className="text-left group"
              >
                <div className="relative overflow-hidden rounded-2xl h-full transition-all duration-300 hover:scale-105 hover:shadow-lg glass-panel border border-white/60 hover:border-white/80">
                  <div className="p-6 h-full flex flex-col">
                    {/* Header */}
                    <div className="mb-4">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-primary transition-colors">{enriched.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{enriched.salesRep}</p>
                    </div>

                    {/* Credit Bar — LTR so bar never overflows in RTL; cap at 100% */}
                    <div className="mb-4" dir="ltr">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-gray-700 dark:text-gray-300">الحد الائتماني</span>
                        <span className="text-lg font-bold text-gray-900 dark:text-white">{enriched.creditLimit.toLocaleString()} / {enriched.usedAmount.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden border border-gray-300 dark:border-gray-600">
                        <div
                          className={`h-full rounded-full transition-all overflow-hidden min-w-0 max-w-full ${enriched.isOverlimit ? 'bg-red-500' : 'bg-primary'}`}
                          style={{ width: `${Math.min(100, enriched.usagePercent)}%` }}
                        />
                      </div>
                    </div>

                    {/* Quick Stats — order matches Arabic: استخدام, دفعات, طلبات (RTL) */}
                    <div className="grid grid-cols-3 gap-3 mb-3 flex-grow">
                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-center border border-gray-200 dark:border-gray-600">
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{enriched.usagePercent.toFixed(0)}%</p>
                        <p className="text-[10px] text-gray-600 dark:text-gray-400 mt-1">استخدام</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-center border border-gray-200 dark:border-gray-600">
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{enriched.payments.filter((p) => p.status === 'PAID').length}</p>
                        <p className="text-[10px] text-gray-600 dark:text-gray-400 mt-1">دفعات</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-center border border-gray-200 dark:border-gray-600">
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{enriched.orders.length}</p>
                        <p className="text-[10px] text-gray-600 dark:text-gray-400 mt-1">طلبات</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                      إجمالي المدفوع: <span className="font-bold text-gray-900 dark:text-white">{enriched.totalPaid.toLocaleString()} ر.س</span>
                    </p>

                    {/* Status Badge */}
                    <div className="inline-flex items-center gap-2 bg-gray-300 dark:bg-gray-700 rounded-full px-4 py-2 text-gray-700 dark:text-gray-300 font-semibold text-sm w-full justify-center group-hover:shadow-lg transition-all">
                      <StatusIcon size={16} />
                      {status.label}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Refresh Button */}
      {!isLoading && customers.length > 0 && (
        <div className="flex justify-center mt-12">
          <button
            onClick={() => void loadData()}
            className="px-6 py-3 rounded-xl bg-primary/10 text-primary font-semibold hover:bg-primary/20 transition-all flex items-center gap-2 hover:shadow-lg"
          >
            <RefreshCw size={18} />
            إعادة تحميل
          </button>
        </div>
      )}
    </div>
  );
};

export default BNPLVault;
