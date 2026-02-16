import React, { useState } from 'react';
import { Customer, CustomerClass } from '../types';
import { formatDistance } from '../utils/location';
import { useNavigate } from 'react-router-dom';

interface CustomerCardProps {
  customer: Customer;
}

const CustomerCard: React.FC<CustomerCardProps> = ({ customer }) => {
  const navigate = useNavigate();
  const [showCallConfirm, setShowCallConfirm] = useState(false);

  const handleConfirmCall = () => {
    const phoneNumber = customer.phone.replace(/\D/g, '');
    navigator.clipboard.writeText(phoneNumber).catch(() => {});
    window.location.href = `tel:${phoneNumber}`;
    setShowCallConfirm(false);
    navigate(`/calls/${customer.id}`, { state: { fromCardConfirm: true } });
  };

  const handleViewHistory = () => {
    navigate(`/customer/${customer.id}`);
  };

  const getClassColor = (c: CustomerClass) => {
    switch(c) {
      case CustomerClass.A: return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case CustomerClass.B: return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case CustomerClass.C: return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  return (
    <div
      data-tour="customer-card"
      className="group relative bg-glass-100 hover:bg-glass-200 border border-border-glass rounded-2xl p-5 transition-all duration-300 hover:shadow-[0_0_30px_rgba(79,70,229,0.15)] hover:-translate-y-1"
    >
      {/* Target Badge */}
      {customer.isTarget && (
        <div className="absolute -top-2 -right-2 bg-gradient-to-r from-red-500 to-pink-600 text-on-accent text-xs font-bold px-3 py-1 rounded-full shadow-lg z-10 flex items-center gap-1 animate-pulse">
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
          TARGET
        </div>
      )}

      {/* Clickable Customer Info Section */}
      <button 
        onClick={handleViewHistory}
        className="w-full text-left hover:opacity-80 transition-opacity mb-3"
        title="View customer history"
      >
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-bold text-strong mb-1 leading-tight group-hover:text-brand-500 transition-colors">
              {customer.name}
            </h3>
            <p className="text-sm text-glass-muted flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              {customer.district}, {customer.area}
            </p>
          </div>
          <div className={`px-2.5 py-1 rounded-lg border text-xs font-bold backdrop-blur-md ${getClassColor(customer.classType)}`}>
            Class {customer.classType}
          </div>
        </div>
      </button>

      <div className="flex items-center gap-4 my-4">
        <div className="flex items-center gap-1.5 text-xs text-brand-300 bg-brand-500/10 px-2 py-1 rounded-md border border-brand-500/20">
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 14 7.4 7.4c.8.8.8 2.1 0 2.8l-.6.6c-.8.8-2.1.8-2.8 0L8.5 17.5c-3.4-3.4-3.4-9 0-12.4L10 3.6c.8-.8 2.1-.8 2.8 0l.6.6c.8.8.8 2.1 0 2.8L6 14.4V14"/></svg>
          {customer.phone}
        </div>
        {customer.distance !== undefined && (
          <div className="flex items-center gap-1.5 text-xs text-glass-muted">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            {formatDistance(customer.distance)} away
          </div>
        )}
      </div>

      <div className="grid grid-cols-5 gap-2 mt-4 pt-4 border-t border-border-glass">
        <button 
          onClick={() => setShowCallConfirm(true)}
          data-tour="customer-call-button"
          className="flex flex-col items-center justify-center p-2 rounded-xl hover:bg-emerald-600 transition-colors gap-1 text-glass-muted hover:text-on-accent hover:bg-opacity-20"
          title="Call customer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
        </button>
        <button 
           onClick={() => window.open(`https://wa.me/${customer.phone.replace(/\D/g, '')}`)}
           className="flex flex-col items-center justify-center p-2 rounded-xl hover:bg-glass-200 transition-colors gap-1 text-glass-muted hover:text-green-400"
           title="Send WhatsApp message"
        >
           <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
        </button>
        <button 
           onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${customer.location.lat},${customer.location.lng}`)}
           className="flex flex-col items-center justify-center p-2 rounded-xl hover:bg-glass-200 transition-colors gap-1 text-glass-muted hover:text-blue-400"
           title="View on map"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
        </button>
        <button 
          onClick={handleViewHistory}
          className="flex flex-col items-center justify-center p-2 rounded-xl hover:bg-blue-600 transition-colors gap-1 text-glass-muted hover:text-blue-300 hover:bg-opacity-20"
          title="View customer history"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
        </button>
        <button 
          onClick={() => navigate(`/checkin/${customer.id}`)}
          data-tour="customer-checkin-button"
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-brand-600 hover:bg-brand-500 transition-colors gap-1 text-on-accent shadow-lg shadow-brand-500/30"
          title="Check in / Record interaction"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
        </button>
      </div>

      {/* Call Confirmation Modal - on card, not inside Calls page */}
      {showCallConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-glass-100 border border-border-glass rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in duration-300">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-400">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-strong mb-2">Confirm Call</h3>
                <p className="text-glass-muted text-sm mb-4">
                  You are about to call <strong className="text-strong">{customer.name}</strong>
                </p>
                <p className="text-glass-muted text-sm mb-4">
                  Phone: <strong className="text-strong">{customer.phone}</strong>
                </p>
                <p className="text-xs text-glass-muted mb-4">
                  The call timer will start when you continue to the call screen.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleConfirmCall}
                    className="flex-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-on-accent rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                    </svg>
                    Copy Number / Call
                  </button>
                  <button
                    onClick={() => setShowCallConfirm(false)}
                    className="px-4 py-2 bg-glass-200 hover:bg-glass-300 border border-border-glass text-glass-muted rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerCard;
