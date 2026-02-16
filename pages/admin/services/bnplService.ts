import { BNPLOrder, BNPLDocument, BNPLPayment } from '../types';
import { supabase } from '../../../lib/supabase';
import { parseDateValue, parseNumber } from './dataHelpers';
import type { PostgrestBuilder } from '@supabase/postgrest-js';

const normalize = (value: unknown) => String(value || '').trim().toLowerCase();

const ORDER_SELECT = `
  id,
  order_number,
  customer_id,
  customer_name,
  branch_id,
  sales_rep_id,
  sales_rep_name,
  total_amount,
  paid_amount,
  remaining_amount,
  status,
  risk_score,
  start_date,
  due_date,
  notes,
  created_at,
  updated_at
`;

const parseDateOrNow = (value: unknown) => parseDateValue(value) || new Date();

const mapOrderStatus = (status?: string): BNPLOrder['status'] => {
  const normalized = String(status || '').trim().toUpperCase();

  // CS-Cart single-letter status mapping
  if (normalized === 'C') return 'COMPLETED';
  if (normalized === 'P' || normalized === 'O') return 'ACTIVE';
  if (normalized === 'F' || normalized === 'I' || normalized === 'D' || normalized === 'Y') {
    return 'DEFAULTED';
  }

  if (normalized === 'COMPLETED' || normalized === 'FULFILLED' || normalized === 'DELIVERED' || normalized === 'CLOSED') {
    return 'COMPLETED';
  }
  if (normalized === 'DEFAULTED' || normalized === 'CANCELLED' || normalized === 'CANCELED') {
    return 'DEFAULTED';
  }
  if (normalized === 'PENDING_DOCS') return 'PENDING_DOCS';
  if (normalized === 'UNDER_REVIEW') return 'UNDER_REVIEW';
  return 'ACTIVE';
};

const mapOrders = (rows: any[]): BNPLOrder[] =>
  rows.map((order: any) => {
    const payments: BNPLPayment[] = (order?.bnpl_transactions || []).map((t: any) => {
      const rawStatus = String(t.status || '').toUpperCase();
      const status: BNPLPayment['status'] =
        rawStatus.includes('PAID') ? 'PAID' :
        rawStatus.includes('OVERDUE') ? 'OVERDUE' :
        rawStatus.includes('PARTIAL') ? 'PARTIAL' :
      'PENDING';

      return {
        id: t.id || `pay-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        amount: parseNumber(t.amount),
        date: parseDateOrNow(t.transaction_date),
        status,
        reference: t.reference_number || undefined,
        notes: t.notes || undefined
      };
    });

    const documents: BNPLDocument[] = (order?.bnpl_documents || []).map((d: any) => ({
      id: d.id,
      name: d.name,
      type: d.document_type,
      status: d.status,
      url: d.url || undefined,
      fileSize: d.file_size || undefined,
      pages: d.pages ?? undefined,
      required: Boolean(d.required),
      uploadDate: d.upload_date ? new Date(d.upload_date) : undefined,
      signedBy: d.signed_by || undefined,
      signedDate: d.signed_date ? new Date(d.signed_date) : undefined
    }));

    return {
      id: order.order_number || order.id,
      orderRecordId: order.id,
      orderNumber: order.order_number,
      customerId: order.customer_id,
      customerName: order.customer_name,
      totalAmount: parseNumber(order.total_amount),
      salesRep: order.sales_rep_name || 'N/A',
      status: mapOrderStatus(order.status),
      startDate: parseDateOrNow(order.start_date),
      dueDate: parseDateOrNow(order.due_date),
      documents,
      payments,
      notes: order.notes || undefined,
      riskScore: order.risk_score ?? undefined
    };
  });

const mapCsCartOrders = (orders: Array<Record<string, any>>): BNPLOrder[] =>
  orders.map((order) => ({
    id: order.order_id || order.id,
    orderRecordId: order.id,
    orderNumber: order.order_id,
    customerId: order.user_id || order.cs_cart_user_id,
    customerName:
      (order.firstname && order.lastname ? `${order.firstname} ${order.lastname}` : '') ||
      order.firstname ||
      order.lastname ||
      order.email ||
    'Unknown',
    totalAmount: parseNumber(order.total),
    salesRep: order.issuer_name || 'Unknown Rep',
    status: mapOrderStatus(order.status),
    startDate: parseDateOrNow(order.timestamp),
    dueDate: parseDateOrNow(order.timestamp),
    documents: [],
    payments: [],
    notes: order.status_name || undefined,
    riskScore: undefined
  }));

const fetchCsCartOrders = async (customerId?: string): Promise<BNPLOrder[]> => {
  // Keep cscart_orders as BNPL vault source until bnpl_orders is validated/populated.
  let query = supabase.from('bnpl_orders').select('*');

  if (customerId) {
    query = query.or('user_id.eq.' + customerId + ',cs_cart_user_id.eq.' + customerId);
  }

  const { data, error } = await query.order('timestamp', { ascending: false }).limit(500);

  if (error) {
    console.error('fetchCsCartOrders: error', error);
    return [];
  }

  const orders = data || [];
  if (orders.length === 0) {
    console.warn('fetchCsCartOrders: no orders found');
    return [];
  }

  return mapCsCartOrders(orders);
};


export async function fetchBNPLOrdersFromSupabase(): Promise<BNPLOrder[]> {
  try {
    const mapped = await fetchCsCartOrders();
    console.log('fetchBNPLOrdersFromSupabase: mapped ' + mapped.length + ' orders');
    return mapped;
  } catch (e) {
    console.error('fetchBNPLOrdersFromSupabase: exception', e);
    return [];
  }
}

// Legacy function name for backwards compatibility (deprecated)
export const fetchBNPLOrdersFromSheet = fetchBNPLOrdersFromSupabase;

export function getDocumentTypeLabel(type: string): string {
  const typeMap: { [key: string]: string } = {
    CONTRACT: 'العقد',
    PACKING_SLIP: 'وثيقة التسليم',
    INVOICE: 'الفاتورة',
    ID_COPY: 'صورة الهوية',
    PAYSLIP: 'كشف الراتب',
    CHECKS: 'الشيكات'
  };
  return typeMap[type] || type;
}

export function getDocumentStatusLabel(status: string): string {
  const statusMap: { [key: string]: string } = {
    SIGNED: 'موقع',
    PENDING: 'قيد الانتظار',
    VERIFIED: 'تم التحقق',
    MISSING: 'مفقود',
    REJECTED: 'مرفوض'
  };
  return statusMap[status] || status;
}

export function getDocumentStatusColor(status: string): string {
  const colorMap: { [key: string]: string } = {
    SIGNED: 'bg-green-100 text-green-800 border-green-300',
    VERIFIED: 'bg-blue-100 text-blue-800 border-blue-300',
    PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    MISSING: 'bg-red-100 text-red-800 border-red-300',
    REJECTED: 'bg-orange-100 text-orange-800 border-orange-300'
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
}

export function getPaymentStatusLabel(status: string): string {
  const statusMap: { [key: string]: string } = {
    PAID: 'مدفوع',
    PENDING: 'قيد الانتظار',
    OVERDUE: 'متأخر',
    PARTIAL: 'دفعة جزئية'
  };
  return statusMap[status] || status;
}

export function getPaymentStatusColor(status: string): string {
  const colorMap: { [key: string]: string } = {
    PAID: 'bg-green-100 text-green-800',
    PENDING: 'bg-yellow-100 text-yellow-800',
    OVERDUE: 'bg-red-100 text-red-800',
    PARTIAL: 'bg-orange-100 text-orange-800'
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
}

export function getOrderStatusLabel(status: string): string {
  const statusMap: { [key: string]: string } = {
    ACTIVE: 'نشط',
    COMPLETED: 'مكتمل',
    DEFAULTED: 'متخلف',
    PENDING_DOCS: 'في انتظار الوثائق',
    UNDER_REVIEW: 'تحت المراجعة'
  };
  return statusMap[status] || status;
}

export function getOrderStatusColor(status: string): string {
  const colorMap: { [key: string]: string } = {
    ACTIVE: 'bg-blue-100 text-blue-800',
    COMPLETED: 'bg-green-100 text-green-800',
    DEFAULTED: 'bg-red-100 text-red-800',
    PENDING_DOCS: 'bg-yellow-100 text-yellow-800',
    UNDER_REVIEW: 'bg-purple-100 text-purple-800'
  };
  return colorMap[status] || 'bg-gray-100 text-gray-800';
}

export async function fetchBNPLOrdersByCustomerId(customerId: string): Promise<BNPLOrder[]> {
  try {
    const { data, error } = await supabase
      .from('bnpl_orders')
      .select(`
        id,
        order_number,
        customer_id,
        customer_name,
        branch_id,
        sales_rep_id,
        sales_rep_name,
        total_amount,
        paid_amount,
        remaining_amount,
        status,
        risk_score,
        start_date,
        due_date,
        notes,
        created_at,
        updated_at
      `)
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    // Map raw data to BNPLOrder format (use order paid_amount/remaining_amount from DB)
    return (data || []).map((order: any) => ({
      id: order.order_number || order.id,
      orderRecordId: order.id,
      orderNumber: order.order_number,
      customerId: order.customer_id,
      customerName: order.customer_name,
      totalAmount: parseNumber(order.total_amount),
      paidAmount: parseNumber(order.paid_amount),
      remainingAmount: parseNumber(order.remaining_amount),
      salesRep: order.sales_rep_name || 'N/A',
      status: mapOrderStatus(order.status),
      startDate: parseDateOrNow(order.start_date),
      dueDate: parseDateOrNow(order.due_date),
      documents: [],
      payments: [],
      notes: order.notes || undefined,
      riskScore: order.risk_score ?? undefined
    }));
  } catch (error) {
    console.error('Error fetching BNPL orders for customer:', error);
    return [];
  }
}

export async function fetchBNPLDocumentsByCustomerId(customerId: string): Promise<BNPLDocument[]> {
  try {
    const { data, error } = await supabase
      .from('bnpl_documents')
      .select('id, name, document_type, status, url, file_size, pages, required, signed_by, signed_date, upload_date, created_at')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return (data || []).map((d: any) => ({
      id: d.id,
      name: d.name,
      type: d.document_type,
      status: d.status,
      url: d.url || undefined,
      fileSize: d.file_size || undefined,
      pages: d.pages ?? undefined,
      required: Boolean(d.required),
      uploadDate: d.upload_date ? new Date(d.upload_date) : undefined,
      signedBy: d.signed_by || undefined,
      signedDate: d.signed_date ? new Date(d.signed_date) : undefined
    }));
  } catch (error) {
    console.error('Error fetching BNPL documents for customer:', error);
    return [];
  }
}

export async function fetchBNPLTransactionsByCustomerId(customerId: string): Promise<BNPLPayment[]> {
  try {
    const { data, error } = await supabase
      .from('bnpl_transactions')
      .select('id, amount, reference_number, transaction_date, status, notes, created_at')
      .eq('customer_id', customerId)
      .order('transaction_date', { ascending: false });
    
    if (error) throw error;
    
    return (data || []).map((t: any) => {
      const rawStatus = String(t.status || '').trim().toUpperCase();
      const status: BNPLPayment['status'] =
        rawStatus.includes('PAID') ? 'PAID' :
        rawStatus.includes('OVERDUE') ? 'OVERDUE' :
        rawStatus.includes('PARTIAL') ? 'PARTIAL' :
      'PENDING';

      return {
        id: t.id,
        amount: parseNumber(t.amount),
        date: parseDateOrNow(t.transaction_date),
        status,
        reference: t.reference_number || undefined,
        notes: t.notes || undefined
      };
    });
  } catch (error) {
    console.error('Error fetching BNPL transactions for customer:', error);
    return [];
  }
}

// ----- CUSTOMERS -----

export async function fetchBNPLCustomers() {
  const { data, error } = await supabase
    .from('bnpl_customers')
    .select('id, name, phone, email, sales_rep_id, sales_rep_name, credit_limit, current_balance, total_debt, total_credit, risk_score, status, next_payment_due, notes, created_at, updated_at')
    .eq('status', 'ACTIVE')
    .order('updated_at', { ascending: false });
  
  if (error) throw error;
  return data || [];
}

export async function fetchCustomerById(customerId: string) {
  const { data, error } = await supabase
    .from('bnpl_customers')
    .select('id, name, phone, email, sales_rep_id, sales_rep_name, credit_limit, current_balance, total_debt, total_credit, risk_score, status, next_payment_due, notes, created_at, updated_at')
    .eq('id', customerId)
    .single();
  
  if (error) throw error;
  return data;
}

export async function createBNPLCustomer(customer: {
  name: string;
  phone?: string;
  email?: string;
  sales_rep_id?: string;
  sales_rep_name?: string;
  credit_limit?: number;
  next_payment_due?: string;
  notes?: string;
}) {
  const { data, error } = await supabase
    .from('bnpl_customers')
    .insert([{
      ...customer,
      credit_limit: customer.credit_limit || 25000,
      next_payment_due: customer.next_payment_due || 'من 15 الشهر'
    }])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateBNPLCustomer(
  customerId: string,
  updates: Partial<{
    name: string;
    phone: string;
    email: string;
    credit_limit: number;
    current_balance: number;
    total_debt: number;
    total_credit: number;
    risk_score: number;
    status: string;
    next_payment_due: string;
    notes: string;
  }>
) {
  const { data, error } = await supabase
    .from('bnpl_customers')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', customerId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ----- BRANCHES -----

export async function fetchBNPLBranches() {
  const { data, error } = await supabase
    .from('bnpl_branches')
    .select('id, name, description, location, manager_name, manager_phone, manager_email, is_active, created_at, updated_at')
    .eq('is_active', true)
    .order('name');
  
  if (error) throw error;
  return data || [];
}

export async function createBNPLBranch(branch: {
  name: string;
  description?: string;
  location?: string;
  manager_name?: string;
  manager_phone?: string;
  manager_email?: string;
}) {
  const { data, error } = await supabase
    .from('bnpl_branches')
    .insert([branch])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ----- ORDERS -----

export async function fetchSupabaseBNPLOrders(customerId?: string) {
  try {
    const mapped = await fetchCsCartOrders(customerId);
    console.log('fetchSupabaseBNPLOrders: mapped ' + mapped.length + ' orders');
    return mapped;
  } catch (e) {
    console.error('fetchSupabaseBNPLOrders: exception', e);
    return [];
  }
}

export async function createBNPLOrderInDB(order: {
  customer_id: string;
  customer_name: string;
  branch_id?: string;
  sales_rep_id?: string;
  sales_rep_name?: string;
  total_amount: number;
  start_date: string;
  due_date: string;
  notes?: string;
}) {
  const orderNumber = `BNPL-${Date.now()}`;
  
  const { data, error } = await supabase
    .from('bnpl_orders')
    .insert([{
      ...order,
      order_number: orderNumber,
      remaining_amount: order.total_amount
    }])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateBNPLOrderInDB(
  orderId: string,
  updates: Partial<{
    status: string;
    total_amount: number;
    paid_amount: number;
    remaining_amount: number;
    risk_score: number;
    notes: string;
  }>
) {
  const { data, error } = await supabase
    .from('bnpl_orders')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ----- TRANSACTIONS (Payments) -----

export async function fetchTransactionsByOrder(orderId: string) {
  const { data, error } = await supabase
    .from('bnpl_transactions')
    .select('id, order_id, customer_id, amount, reference_number, transaction_date, status, notes, created_by, created_by_name, created_at, updated_at')
    .eq('order_id', orderId)
    .order('transaction_date', { ascending: false });
  
  if (error) throw error;
  return data || [];
}

export async function fetchTransactionsByCustomer(customerId: string) {
  const { data, error } = await supabase
    .from('bnpl_transactions')
    .select('id, order_id, customer_id, amount, reference_number, transaction_date, status, notes, created_by, created_by_name, created_at, updated_at')
    .eq('customer_id', customerId)
    .order('transaction_date', { ascending: false });
  
  if (error) throw error;
  return data || [];
}

export async function addPaymentToDatabase(transaction: {
  order_id: string;
  customer_id: string;
  amount: number;
  transaction_date: string;
  reference_number?: string;
  status?: string;
  notes?: string;
  created_by_id?: string;
  created_by_name?: string;
}) {
  const transactionPayload = {
    order_id: transaction.order_id,
    customer_id: transaction.customer_id,
    amount: transaction.amount,
    transaction_date: transaction.transaction_date,
    reference_number: transaction.reference_number || null,
    status: transaction.status || 'PAID',
    notes: transaction.notes || null,
    created_by: transaction.created_by_id || null,
    created_by_name: transaction.created_by_name || null
  };

  const { data, error } = await supabase
    .from('bnpl_transactions')
    .insert([transactionPayload])
    .select()
    .single();
  
  if (error) throw error;
  
  // Update order paid amount
  const orderData = await supabase
    .from('bnpl_orders')
    .select('paid_amount, total_amount')
    .eq('id', transaction.order_id)
    .single();

  if (orderData.data) {
    const currentPaidAmount = Number(orderData.data.paid_amount || 0);
    const totalAmount = Number(orderData.data.total_amount || 0);
    const newPaidAmount = currentPaidAmount + transaction.amount;
    const remaining = totalAmount - newPaidAmount;
    
    await supabase
      .from('bnpl_orders')
      .update({
        paid_amount: newPaidAmount,
        remaining_amount: remaining,
        updated_at: new Date().toISOString()
      })
      .eq('id', transaction.order_id);
  }

  // Update customer balance
  const customerData = await supabase
    .from('bnpl_customers')
    .select('total_credit, current_balance')
    .eq('id', transaction.customer_id)
    .single();

  if (customerData.data) {
    const totalCredit = Number(customerData.data.total_credit || 0);
    const currentBalance = Number(customerData.data.current_balance || 0);
    const newCredit = totalCredit + transaction.amount;
    const newBalance = newCredit - currentBalance;
    
    await supabase
      .from('bnpl_customers')
      .update({
        total_credit: newCredit,
        current_balance: newBalance,
        updated_at: new Date().toISOString()
      })
      .eq('id', transaction.customer_id);
  }

  return data;
}

// ----- DOCUMENTS -----

export async function fetchDocumentsByOrder(orderId: string) {
  const { data, error } = await supabase
    .from('bnpl_documents')
    .select('id, order_id, customer_id, document_type, name, status, url, file_size, pages, required, signed_by, signed_date, upload_date, created_at, updated_at')
    .eq('order_id', orderId)
    .order('upload_date', { ascending: false });
  
  if (error) throw error;
  return data || [];
}

export async function fetchDocumentsByCustomer(customerId: string) {
  const { data, error } = await supabase
    .from('bnpl_documents')
    .select('id, order_id, customer_id, document_type, name, status, url, file_size, pages, required, signed_by, signed_date, upload_date, created_at, updated_at')
    .eq('customer_id', customerId)
    .order('upload_date', { ascending: false });
  
  if (error) throw error;
  return data || [];
}

export async function uploadDocument(document: {
  order_id: string;
  customer_id: string;
  document_type: 'CONTRACT' | 'PACKING_SLIP' | 'INVOICE' | 'ID_COPY' | 'CHECKS';
  name: string;
  url?: string;
  file_size?: string;
  pages?: number;
  required?: boolean;
  signed_by?: string;
  signed_date?: string;
}) {
  const { data, error } = await supabase
    .from('bnpl_documents')
    .insert([document])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateDocumentStatus(
  documentId: string,
  updates: Partial<{
    status: 'SIGNED' | 'PENDING' | 'VERIFIED' | 'MISSING' | 'REJECTED';
    signed_by: string;
    signed_date: string;
  }>
) {
  const { data, error } = await supabase
    .from('bnpl_documents')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', documentId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ----- CUSTOMER ACTIONS -----

export async function fetchCustomerActions(customerId: string) {
  const { data, error } = await supabase
    .from('bnpl_customer_actions')
    .select('id, customer_id, action_type, description, due_date, completed_date, status, assigned_to, assigned_to_name, created_by, created_by_name, created_at, updated_at')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data || [];
}

export async function createCustomerAction(action: {
  customer_id: string;
  action_type: string;
  description?: string;
  due_date?: string;
  assigned_to_id?: string;
  assigned_to_name?: string;
  created_by_id?: string;
  created_by_name?: string;
}) {
  const actionPayload = {
    customer_id: action.customer_id,
    action_type: action.action_type,
    description: action.description || null,
    due_date: action.due_date || null,
    assigned_to: action.assigned_to_id || null,
    assigned_to_name: action.assigned_to_name || null,
    created_by: action.created_by_id || null,
    created_by_name: action.created_by_name || null
  };

  const { data, error } = await supabase
    .from('bnpl_customer_actions')
    .insert([actionPayload])
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateCustomerAction(
  actionId: string,
  updates: Partial<{
    status: string;
    completed_date: string;
    description: string;
  }>
) {
  const { data, error } = await supabase
    .from('bnpl_customer_actions')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', actionId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// ----- SYSTEM EVENTS (Logging) -----

export async function logSystemEventInDB(event: {
  action: string;
  module?: string;
  severity?: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
  user_id?: string;
  user_name?: string;
  details?: string;
  customer_id?: string;
  order_id?: string;
  metadata?: any;
}) {
  const { data, error } = await supabase
    .from('bnpl_system_events')
    .insert([{
      ...event,
      severity: event.severity || 'INFO'
    }])
    .select()
    .single();
  
  if (error) {
    console.error('Error logging system event:', error);
  }
  
  return data;
}

// ----- HELPER: Get Full Customer Profile -----

export async function getFullCustomerProfile(customerId: string) {
  try {
    const customer = await fetchCustomerById(customerId);
    const orders = await fetchSupabaseBNPLOrders(customerId);
    const transactions = await fetchTransactionsByCustomer(customerId);
    const documents = await fetchDocumentsByCustomer(customerId);
    const actions = await fetchCustomerActions(customerId);
    
    return {
      customer,
      orders,
      transactions,
      documents,
      actions
    };
  } catch (error) {
    console.error('Error fetching customer profile:', error);
    throw error;
  }
}
