import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { api } from '../services/api';
import { useStore } from '../store';

const Calls: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { customers, fetchCustomers, fetchCalls, activeCall, startCall, endCall } = useStore();

  const [customer, setCustomer] = useState<{ id: string; name: string; phone: string } | null>(null);
  const [isOnCall, setIsOnCall] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [callStartTime, setCallStartTime] = useState<number | null>(null);
  const [callStatus, setCallStatus] = useState<string>('initiated');
  const [callNotes, setCallNotes] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const appliedCardConfirm = useRef(false);
  const syncedFromActiveCall = useRef(false);

  // Sync from store when we're on the active call's customer (e.g. resume after refresh)
  useEffect(() => {
    if (activeCall?.customerId === id && !syncedFromActiveCall.current) {
      syncedFromActiveCall.current = true;
      setIsOnCall(true);
      setCallStartTime(activeCall.startTime);
    }
  }, [activeCall, id]);

  // Auto-start timer when coming from card confirmation (once); block if another call is active
  useEffect(() => {
    const fromCard = (location.state as { fromCardConfirm?: boolean })?.fromCardConfirm;
    if (activeCall && activeCall.customerId !== id) return;
    if (!fromCard || !customer || appliedCardConfirm.current) return;
    appliedCardConfirm.current = true;
    setIsOnCall(true);
    setCallStartTime(Date.now());
    startCall(customer.id);
    try {
      navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
        mediaStreamRef.current = stream;
      }).catch(() => {});
    } catch {
      // ignore
    }
  }, [(location.state as { fromCardConfirm?: boolean })?.fromCardConfirm, customer, id, activeCall]);

  // Fetch customer data
  useEffect(() => {
    if (id) {
      const foundCustomer = customers.find((c) => c.id === id);
      if (foundCustomer) {
        setCustomer({ id: foundCustomer.id, name: foundCustomer.name, phone: foundCustomer.phone });
      } else if (customers.length === 0) {
        fetchCustomers().then(() => {
          const { customers: updated } = useStore.getState();
          const found = updated.find((c) => c.id === id);
          if (found) setCustomer({ id: found.id, name: found.name, phone: found.phone });
          else setError('Customer not found');
        });
      } else {
        setError('Customer not found');
      }
    }
  }, [id, customers]);

  // Timer for call duration
  useEffect(() => {
    if (callStartTime !== null) {
      timerRef.current = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - callStartTime) / 1000));
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callStartTime]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStartCall = async () => {
    try {
      setError(null);
      try {
        mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        // demo mode
      }
      setIsOnCall(true);
      setCallStartTime(Date.now());
      startCall(customer!.id);
    } catch (err: any) {
      setError('Failed to start: ' + err.message);
    }
  };

  const handleSave = async () => {
    if (!customer) return;
    const status = ['not_reachable', 'busy', 'connected'].includes(callStatus) ? callStatus : 'not_reachable';
    try {
      setError(null);
      setLoading(true);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      setIsOnCall(false);
      setCallStartTime(null);

      await api.submitCall({
        customerId: customer.id,
        customerName: customer.name,
        callStatus: status,
        callDurationSeconds: callDuration,
        callNotes,
        nextAction,
        requiresUrgentAction: false,
      });

      setCallNotes('');
      setNextAction('');
      setCallStatus('initiated');
      setCallDuration(0);
      endCall();
      
      // Fetch calls but don't wait - navigate regardless
      fetchCalls().catch(err => console.warn('Failed to fetch calls:', err));
      
      setLoading(false);
      navigate('/visits');
    } catch (err: any) {
      setError('Failed to save call: ' + err.message);
      setLoading(false);
    }
  };

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="text-strong text-center">Loading customer...</div>
      </div>
    );
  }

  // Block: another call is active (same pattern as CheckIn "Active Visit Detected")
  const isCallActiveElsewhere = activeCall && activeCall.customerId !== id;
  if (isCallActiveElsewhere) {
    const activeCustomer = customers.find((c) => c.id === activeCall.customerId);
    return (
      <div className="h-[calc(100vh-100px)] flex flex-col items-center justify-center animate-in fade-in p-4">
        <div className="w-full max-w-sm backdrop-blur-xl border border-border-glass rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent" />
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl" />
          <div className="w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center mx-auto mb-6 relative">
            <div className="absolute inset-0 border-2 border-orange-500/30 rounded-full animate-ping" />
            <div className="absolute inset-0 border border-orange-500/50 rounded-full animate-pulse" />
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-orange-400 relative z-10">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-strong mb-2">Active Call Detected</h2>
          <p className="text-glass-muted mb-6 text-sm leading-relaxed">
            You have an open call in progress. Please complete it before starting a new one.
          </p>
          <div className=" rounded-xl p-4 mb-8 border border-border-glass shadow-inner">
            <div className="text-[10px] text-glass-muted uppercase tracking-widest font-bold mb-1">Ongoing Call With</div>
            <div className="text-lg font-bold text-orange-200 truncate">
              {activeCustomer?.name || 'Unknown'}
            </div>
            {activeCustomer && <div className="text-xs text-glass-muted mt-1">{activeCustomer.phone}</div>}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                endCall();
                navigate('/customers');
              }}
              className="flex-1 py-4 bg-glass-200 hover:bg-glass-300 rounded-xl font-bold text-strong transition-colors border border-border-glass"
            >
              Clear Stuck Call
            </button>
            <button
              onClick={() => navigate(`/calls/${activeCall.customerId}`)}
              className="flex-1 py-4 bg-gradient-to-r from-orange-600 to-red-600 rounded-xl font-bold text-on-accent shadow-lg shadow-orange-600/20 hover:scale-[1.02] transition-transform flex items-center justify-center gap-3 group"
            >
              <span>Resume Call</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:translate-x-1 transition-transform">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const nextActionOptions = [
    { value: 'schedule_follow_up', label: 'Schedule Follow-up' },
    { value: 'send_proposal', label: 'Send Proposal' },
    { value: 'call_back_later', label: 'Call Back Later' },
    { value: 'mark_inactive', label: 'Mark Inactive' },
    { value: 'no_action', label: 'No Action Required' },
  ];

  const statusOptions = [
    { id: 'not_reachable', label: 'Not Reachable', active: 'bg-red-500/20 border-red-500', icon: 'text-red-500' },
    { id: 'busy', label: 'Busy', active: 'bg-yellow-500/20 border-yellow-500', icon: 'text-yellow-500' },
    { id: 'connected', label: 'Connected', active: 'bg-emerald-500/20 border-emerald-500', icon: 'text-emerald-500' },
  ];

  const canSave = callNotes.trim().length > 0 && nextAction.length > 0 && statusOptions.some((o) => o.id === callStatus);

  // --- Single screen: header + timer + form + save ---
  return (
    <div className="max-w-xl mx-auto pb-28 animate-in fade-in">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-strong mb-1 tracking-tight">{customer.name}</h1>
        <p className="text-glass-muted flex items-center gap-2 text-sm">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          {customer.phone}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 text-red-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Timer or Start */}
      <div className="relative flex justify-center mb-8">
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full blur-2xl transition-opacity duration-500 ${isOnCall ? 'bg-emerald-500/20 opacity-100' : 'opacity-0'}`} />
        <button
          onClick={handleStartCall}
          disabled={loading || isOnCall}
          data-tour="calls-start-button"
          className={`relative z-10 w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all duration-300 border-4 backdrop-blur-sm ${
            isOnCall
              ? 'bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border-emerald-500/60 cursor-default'
              : 'bg-gradient-to-br from-brand-500/10 to-emerald-600/10 border-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.25)] hover:shadow-[0_0_50px_rgba(16,185,129,0.35)] hover:scale-105 active:scale-95'
          }`}
        >
          {isOnCall && (
            <div className="absolute inset-[-4px] rounded-full border-2 border-emerald-500/40 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite]" />
          )}
          <div className={`mb-2 ${isOnCall ? 'text-emerald-400' : 'text-emerald-400'}`}>
            {isOnCall ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="translate-x-0.5">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            )}
          </div>
          <div className="text-4xl font-black text-strong tracking-widest tabular-nums leading-none">
            {isOnCall ? formatTime(callDuration) : 'Start'}
          </div>
          <div className={`text-xs font-bold uppercase tracking-widest mt-2 ${isOnCall ? 'text-emerald-300' : 'text-emerald-300/80'}`}>
            {isOnCall ? 'Call in progress' : 'Start Call'}
          </div>
        </button>
      </div>

      {/* Form: Status, Next Action, Notes */}
      <div className="space-y-6" data-tour="calls-selections">
        <div>
          <label className="block text-sm font-bold text-glass-muted mb-3 uppercase tracking-wider">Call Status</label>
          <div className="grid grid-cols-3 gap-2">
            {statusOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCallStatus(opt.id)}
                className={`py-3 rounded-xl font-bold text-sm border transition-all ${
                  callStatus === opt.id ? `${opt.active} text-strong` : 'bg-glass-200 border-border-glass text-glass-muted hover:bg-glass-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-glass-muted mb-3 uppercase tracking-wider">Next Action</label>
          <div className="grid grid-cols-1 gap-2">
            {nextActionOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setNextAction(opt.value)}
                className={`p-4 rounded-xl border text-sm font-medium transition-all text-left flex items-center justify-between ${
                  nextAction === opt.value
                    ? 'bg-brand-500/20 border-brand-500 text-on-accent'
                    : 'bg-glass-200 border-border-glass text-glass-muted hover:bg-glass-300 hover:text-strong'
                }`}
              >
                {opt.label}
                {nextAction === opt.value && (
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-glass-muted mb-3 uppercase tracking-wider">Notes</label>
          <textarea
            value={callNotes}
            onChange={(e) => setCallNotes(e.target.value)}
            rows={3}
            placeholder="What was discussed?"
            className="w-full bg-glass-200 border border-border-glass rounded-xl p-4 text-strong placeholder-glass-muted focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-4 mt-8">
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="py-4 px-6 bg-glass-200 hover:bg-glass-300 rounded-xl font-bold text-strong transition-colors border border-border-glass"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={loading || !canSave}
          data-tour="calls-save-button"
          className="flex-1 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-xl font-bold text-on-accent shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving...
            </>
          ) : isOnCall ? (
            <>
              Save & End Call
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </>
          ) : (
          'Save Call'
          )}
        </button>
      </div>
    </div>
  );
};

export default Calls;


