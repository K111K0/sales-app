import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { api } from '../services/api';
import { Visit, Call, OrderRecord, QuotationRecord } from '../types';
import { formatDistance } from '../utils/location';

type TabType = 'visits' | 'calls' | 'orders' | 'quotations';

const CustomerHistory: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { customers, visits } = useStore();
  
  const [activeTab, setActiveTab] = useState<TabType>('visits');
  const [customerVisits, setCustomerVisits] = useState<Visit[]>([]);
  const [customerCalls, setCustomerCalls] = useState<Call[]>([]);
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [customerQuotations, setCustomerQuotations] = useState<QuotationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Find the selected customer
  const customer = useMemo(() => {
    return customers.find(c => c.id === id);
  }, [customers, id]);

  // Fetch all customer data
  useEffect(() => {
    const fetchCustomerData = async () => {
      if (!customer) return;
      
      try {
        setIsLoading(true);
        
        // Filter visits from store
        const filtered = visits.filter(v => v.customerId === id);
        setCustomerVisits(filtered);
        
        // Fetch calls, orders, and quotations from API
        const [calls, orders, quotations] = await Promise.all([
          api.fetchCustomerCalls(id),
          api.fetchCustomerOrders(customer.name),
          api.fetchCustomerQuotations(customer.name)
        ]);
        
        setCustomerCalls(calls);
        setCustomerOrders(orders);
        setCustomerQuotations(quotations);
      } catch (error) {
        console.error('Failed to fetch customer data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchCustomerData();
  }, [customer, visits, id]);

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-glass-dark via-glass-darker to-black flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-strong mb-2">Customer Not Found</h2>
          <p className="text-glass-muted mb-6">The customer you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate('/customers')}
            className="px-6 py-2 bg-brand-600 hover:bg-brand-700 text-on-accent rounded-lg transition-colors"
          >
            Back to Customers
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-glass-dark via-glass-darker to-black">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-gradient-to-b from-glass-dark to-transparent backdrop-blur-xl border-b border-border-glass">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => navigate('/customers')}
            className="flex items-center gap-2 text-brand-300 hover:text-brand-200 transition-colors mb-4"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
            Back to Customers
          </button>
          
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-strong mb-2">{customer.name}</h1>
              <div className="flex flex-wrap gap-3 text-sm text-glass-muted">
                <div className="flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                  {customer.district}, {customer.area}
                </div>
                <div className="flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                  {customer.phone}
                </div>
                {customer.distance !== undefined && (
                  <div className="flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    {formatDistance(customer.distance)} away
                  </div>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="px-4 py-2 rounded-lg border bg-gradient-to-r from-brand-500/20 to-blue-500/20 border-brand-500/30 inline-block">
                <p className="text-xs text-glass-muted mb-1">Customer Class</p>
                <p className="text-xl font-bold text-brand-300">{customer.classType}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {[
            { id: 'visits' as TabType, label: 'Visits', count: customerVisits.length },
            { id: 'calls' as TabType, label: 'Calls', count: customerCalls.length },
            { id: 'orders' as TabType, label: 'Orders', count: customerOrders.length },
            { id: 'quotations' as TabType, label: 'Quotations', count: customerQuotations.length }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-brand-600 text-on-accent shadow-lg shadow-brand-500/30'
                  : 'bg-glass-100 text-glass-muted hover:bg-glass-200 border border-border-glass'
              }`}
            >
              {tab.label}
              <span className={`ml-2 px-2 py-0.5 rounded text-xs ${
                activeTab === tab.id ? 'bg-white/20' : 'bg-white/10'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-glass-muted">Loading data...</div>
          </div>
        ) : (
          <>
            {/* VISITS TAB */}
            {activeTab === 'visits' && (
              <div>
                {customerVisits.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-glass-200 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-glass-muted">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-strong mb-2">No Visits Yet</h3>
                    <p className="text-glass-muted mb-6">There are no recorded visits with this customer.</p>
                    <button
                      onClick={() => navigate(`/checkin/${customer?.id}`)}
                      className="px-6 py-2 bg-brand-600 hover:bg-brand-700 text-on-accent rounded-lg transition-colors inline-flex items-center gap-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 5v14M5 12h14"/>
                      </svg>
                      Record Visit
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-bold text-strong">
                        Visits
                        <span className="ml-2 px-3 py-1 bg-brand-500/20 text-brand-300 text-sm rounded-full border border-brand-500/30">
                          {customerVisits.length}
                        </span>
                      </h2>
                      <button
                        onClick={() => navigate(`/checkin/${customer?.id}`)}
                        className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-on-accent rounded-lg transition-colors text-sm inline-flex items-center gap-2"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 5v14M5 12h14"/>
                        </svg>
                        New Visit
                      </button>
                    </div>
                    {renderVisitsContent(customerVisits)}
                  </div>
                )}
              </div>
            )}

            {/* CALLS TAB */}
            {activeTab === 'calls' && (
              <div>
                {customerCalls.length === 0 ? (
                  <EmptyState
                    title="No Calls Yet"
                    description="There are no recorded calls with this customer."
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-bold text-strong">
                        Calls
                        <span className="ml-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 text-sm rounded-full border border-emerald-500/30">
                          {customerCalls.length}
                        </span>
                      </h2>
                    </div>
                    {renderCallsContent(customerCalls)}
                  </div>
                )}
              </div>
            )}

            {/* ORDERS TAB */}
            {activeTab === 'orders' && (
              <div>
                {customerOrders.length === 0 ? (
                  <EmptyState
                    title="No Orders Yet"
                    description="There are no recorded orders for this customer."
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-bold text-strong">
                        Orders
                        <span className="ml-2 px-3 py-1 bg-blue-500/20 text-blue-300 text-sm rounded-full border border-blue-500/30">
                          {customerOrders.length}
                        </span>
                      </h2>
                    </div>
                    {renderOrdersContent(customerOrders)}
                  </div>
                )}
              </div>
            )}

            {/* QUOTATIONS TAB */}
            {activeTab === 'quotations' && (
              <div>
                {customerQuotations.length === 0 ? (
                  <EmptyState
                    title="No Quotations Yet"
                    description="There are no recorded quotations for this customer."
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-bold text-strong">
                        Quotations
                        <span className="ml-2 px-3 py-1 bg-yellow-500/20 text-yellow-300 text-sm rounded-full border border-yellow-500/30">
                          {customerQuotations.length}
                        </span>
                      </h2>
                    </div>
                    {renderQuotationsContent(customerQuotations)}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// Helper component for empty states
const EmptyState: React.FC<{ title: string; description: string }> = ({ title, description }) => (
  <div className="text-center py-12">
    <div className="w-16 h-16 bg-glass-200 rounded-full flex items-center justify-center mx-auto mb-4">
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-glass-muted">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
      </svg>
    </div>
    <h3 className="text-lg font-semibold text-strong mb-2">{title}</h3>
    <p className="text-glass-muted">{description}</p>
  </div>
);

// Helper function to render visits content
const renderVisitsContent = (visits: Visit[]) => (
  <div className="relative">
    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-brand-500 to-transparent ml-6"></div>
    <div className="space-y-6">
      {visits.map((visit) => (
        <div key={visit.id} className="relative">
          <div className="absolute left-2 top-2 w-8 h-8 bg-glass-100 border-2 border-brand-500 rounded-full flex items-center justify-center z-10">
            <div className="w-3 h-3 bg-brand-500 rounded-full"></div>
          </div>
          <div className="ml-24 bg-glass-100 hover:bg-glass-200 border border-border-glass rounded-2xl p-5 transition-all duration-300">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-xs text-glass-muted">
                  {new Date(visit.timestamp).toLocaleDateString()} at {new Date(visit.timestamp).toLocaleTimeString()}
                </p>
                  {visit.performedBy && (
                    <p className="text-xs text-glass-muted mt-1">Performed by: <span className="text-strong font-semibold">{visit.performedBy}</span></p>
                  )}
                {visit.durationSeconds && (
                  <p className="text-xs text-brand-300 mt-1">
                    Duration: {Math.floor(visit.durationSeconds / 60)} min {visit.durationSeconds % 60} sec
                  </p>
                )}
              </div>
              {visit.requiresUrgentAction && (
                <div className="px-2.5 py-1 rounded-lg bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 10.26 24 12.52 18 18.77 19.54 27.97 12 23.77 4.46 27.97 6 18.77 0 12.52 8.91 10.26 12 2"/>
                  </svg>
                  URGENT
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-white/5 rounded-lg p-3">
                <p className="text-xs text-glass-muted mb-1">Decision Maker</p>
                <p className={`text-sm font-semibold ${getStatusColor(visit.decisionMakerStatus)}`}>
                  {visit.decisionMakerStatus || 'N/A'}
                </p>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <p className="text-xs text-glass-muted mb-1">Interest Level</p>
                <p className={`text-sm font-semibold ${getInterestColor(visit.interestLevel)}`}>
                  {visit.interestLevel || 'N/A'}
                </p>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <p className="text-xs text-glass-muted mb-1">Next Action</p>
                <p className="text-sm font-semibold text-strong">
                  {visit.nextAction || 'N/A'}
                </p>
              </div>
            </div>
            {visit.notes && (
              <div className="mt-4 pt-4 border-t border-border-glass">
                <p className="text-xs text-glass-muted mb-2">Notes</p>
                <p className="text-sm text-strong break-words">{visit.notes}</p>
              </div>
            )}
            {visit.photoUrl && (
              <div className="mt-4 pt-4 border-t border-border-glass">
                <p className="text-xs text-glass-muted mb-2">Photo</p>
                <div className="relative overflow-hidden rounded-lg bg-black max-h-40">
                  <img src={visit.photoUrl} alt="Visit" className="w-full h-full object-cover" />
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
);

// Helper function to render calls content
const renderCallsContent = (calls: Call[]) => (
  <div className="relative">
    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-500 to-transparent ml-6"></div>
    <div className="space-y-6">
      {calls.map((call) => (
        <div key={call.id} className="relative">
          <div className="absolute left-2 top-2 w-8 h-8 bg-glass-100 border-2 border-emerald-500 rounded-full flex items-center justify-center z-10">
            <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
          </div>
          <div className="ml-24 bg-glass-100 hover:bg-glass-200 border border-border-glass rounded-2xl p-5 transition-all duration-300">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-xs text-glass-muted">
                  {new Date(call.timestamp).toLocaleDateString()} at {new Date(call.timestamp).toLocaleTimeString()}
                </p>
                {call.performedBy && (
                  <p className="text-xs text-glass-muted mt-1">Performed by: <span className="text-strong font-semibold">{call.performedBy}</span></p>
                )}
                {call.callDurationSeconds && (
                  <p className="text-xs text-emerald-300 mt-1">
                    Duration: {Math.floor(call.callDurationSeconds / 60)} min {call.callDurationSeconds % 60} sec
                  </p>
                )}
              </div>
              <div className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold">
                {call.callStatus}
              </div>
            </div>
            {call.callNotes && (
              <div className="mt-4 pt-4 border-t border-border-glass">
                <p className="text-xs text-glass-muted mb-2">Notes</p>
                <p className="text-sm text-strong break-words">{call.callNotes}</p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  </div>
);

// Helper function to render orders content
const renderOrdersContent = (orders: OrderRecord[]) => (
  <div className="grid grid-cols-1 gap-4">
    {orders.map((order, idx) => (
      <div key={`${order.orderId}-${idx}`} className="bg-glass-100 hover:bg-glass-200 border border-border-glass rounded-2xl p-5 transition-all duration-300">
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-xs text-glass-muted">Order ID</p>
            <p className="text-lg font-bold text-strong">{order.orderId}</p>
          </div>
          <div className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
            order.status?.toLowerCase().includes('pending') 
              ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
              : order.status?.toLowerCase().includes('completed')
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              : 'bg-gray-500/20 text-gray-300 border-gray-500/30'
          }`}>
            {order.status}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-glass-muted mb-1">Date</p>
            <p className="text-sm text-strong">{order.timestamp.toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-xs text-glass-muted mb-1">Total</p>
            <p className="text-sm text-emerald-400 font-semibold">${order.total.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-glass-muted mb-1">Company</p>
            <p className="text-sm text-strong">{order.company || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-glass-muted mb-1">Issued By</p>
            <p className="text-sm text-strong">{order.issuer || 'N/A'}</p>
          </div>
        </div>
      </div>
    ))}
  </div>
);

// Helper function to render quotations content
const renderQuotationsContent = (quotations: QuotationRecord[]) => (
  <div className="grid grid-cols-1 gap-4">
    {quotations.map((quote, idx) => (
      <div key={`${quote.customer}-${idx}`} className="bg-glass-100 hover:bg-glass-200 border border-border-glass rounded-2xl p-5 transition-all duration-300">
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-xs text-glass-muted">Quotation</p>
            <p className="text-lg font-bold text-strong">${quote.amount.toFixed(2)}</p>
          </div>
          <div className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
            quote.status?.toLowerCase().includes('accepted')
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              : quote.status?.toLowerCase().includes('rejected')
              ? 'bg-red-500/20 text-red-300 border-red-500/30'
              : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
          }`}>
            {quote.status}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-glass-muted mb-1">Date</p>
            <p className="text-sm text-strong">{quote.timestamp.toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-xs text-glass-muted mb-1">Sent By</p>
            <p className="text-sm text-strong">{quote.user || 'N/A'}</p>
          </div>
        </div>
      </div>
    ))}
  </div>
);

// Color helper functions
const getStatusColor = (status: string) => {
  switch(status?.toLowerCase()) {
    case 'present':
    case 'committed':
    case 'met_decision_maker':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
    case 'absent':
    case 'not_interested':
    case 'rejected':
      return 'bg-red-500/20 text-red-300 border-red-500/30';
    case 'promised':
    case 'interested':
    case 'met_employee_only':
      return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    case 'callback':
    case 'no_contact':
      return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
    default:
      return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
  }
};

const getInterestColor = (interest: string) => {
  switch(interest?.toLowerCase()) {
    case 'high':
    case 'high_immediate':
      return 'text-emerald-400';
    case 'medium':
    case 'medium_considering':
      return 'text-yellow-400';
    case 'low':
    case 'low_interest':
      return 'text-red-400';
    default:
      return 'text-gray-400';
  }
};

export default CustomerHistory;


