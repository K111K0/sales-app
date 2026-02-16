import React, { useEffect, useMemo } from 'react';
import { useStore } from '../store';
import { InterestLevel, InterestLevelLabels, Call } from '../types';

// Helper function to determine outcome display from interest level
const getOutcomeFromInterest = (interestLevel: InterestLevel): { label: string; color: string } => {
  const interestInfo = InterestLevelLabels[interestLevel];
  
  // Map interest levels to outcome-like labels
  if (interestLevel === InterestLevel.HIGH_IMMEDIATE) {
    return { label: 'Sale', color: 'green' };
  } else if (interestLevel === InterestLevel.REJECTED || 
             interestLevel === InterestLevel.CLOSED_PERMANENT) {
    return { label: 'Closed', color: 'red' };
  } else if (interestLevel === InterestLevel.MEDIUM_CONSIDERING || 
             interestLevel === InterestLevel.EMPLOYEE_COOPERATIVE) {
    return { label: 'Follow Up', color: 'blue' };
  } else {
    return { label: interestInfo.label, color: interestInfo.color };
  }
};

// Helper to format call status
const formatCallStatus = (status: string): { label: string; color: string } => {
  const statusMap: Record<string, { label: string; color: string }> = {
  'connected': { label: 'Connected', color: 'green' },
  'not_reachable': { label: 'Not Reachable', color: 'red' },
  'busy': { label: 'Busy', color: 'yellow' },
  'completed': { label: 'Completed', color: 'blue' },
  'active': { label: 'Active', color: 'emerald' },
  'initiated': { label: 'Initiated', color: 'gray' }
  };
  return statusMap[status] || { label: status, color: 'gray' };
};

// Format duration helper
const formatDuration = (seconds?: number): string => {
  if (!seconds) return '0m';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins > 0) {
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  }
  return `${secs}s`;
};

const Visits: React.FC = () => {
  const { visits, calls, fetchCalls } = useStore();
  const [loading, setLoading] = React.useState(false);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = React.useState<number | null>(null);
  const itemsPerPage = 12;

  useEffect(() => {
    // Fetch calls if not loaded
    if (calls.length === 0) {
      fetchCalls();
    }
  }, [calls.length, fetchCalls]);

  // Combine visits and calls, sort by timestamp, and paginate
  const recentActivity = useMemo(() => {
    const activities: Array<{
      id: string;
      type: 'visit' | 'call';
      customerName: string;
      timestamp: string;
      data: any;
    }> = [
      ...visits.map(v => ({
        id: v.id,
        type: 'visit' as const,
        customerName: v.customerName,
        timestamp: v.timestamp,
        data: v
      })),
      ...calls.map(c => ({
        id: c.id,
        type: 'call' as const,
        customerName: c.customerName,
        timestamp: c.timestamp,
        data: c
      }))
    ];
    
    return activities.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [visits, calls]);

  // Calculate pagination
  const totalPages = Math.ceil(recentActivity.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedActivity = recentActivity.slice(startIndex, endIndex);

  return (
    <div className="space-y-6" data-tour="visits-page">
        <h1 className="text-2xl font-bold text-strong mb-6">Recent Activity</h1>
        
        {recentActivity.length === 0 ? (
            <div className="text-center py-20 bg-glass-100 rounded-2xl border border-border-glass">
                 <div className="w-16 h-16 bg-glass-200 rounded-full flex items-center justify-center mx-auto mb-4 text-glass-muted">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>
                </div>
                <h3 className="text-lg font-bold text-strong">No activity recorded</h3>
                <p className="text-glass-muted">Your visits and calls will appear here.</p>
            </div>
        ) : (
            <div>
                <div className="space-y-4" data-tour="visits-activity-list">
                    {paginatedActivity.map(activity => {
                    if (activity.type === 'visit') {
                        const visit = activity.data;
                        const outcome = getOutcomeFromInterest(visit.interestLevel);
                        return (
                            <div key={activity.id} className="bg-glass-100 border border-border-glass p-5 rounded-2xl flex flex-col md:flex-row gap-4 items-start md:items-center justify-between hover:bg-glass-200 transition-colors">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 mr-1"></div>
                                        <h3 className="font-bold text-strong text-lg">{activity.customerName}</h3>
                                        <span className="text-xs px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                            Visit
                                        </span>
                                        <span className={`text-xs px-2 py-0.5 rounded-md border ${
                                            outcome.color === 'green' ? 'bg-green-500/20 text-green-300 border-green-500/30' : 
                                            outcome.color === 'red' ? 'bg-red-500/20 text-red-300 border-red-500/30' :
                                          'bg-blue-500/20 text-blue-300 border-blue-500/30'
                                        }`}>
                                            {outcome.label}
                                        </span>
                                        {visit.requiresUrgentAction && (
                                            <span className="text-xs px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 border border-orange-500/30">
                                                Urgent
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-glass-muted text-sm line-clamp-2">{visit.notes || 'No notes'}</p>
                                    <div className="text-xs text-glass-muted mt-2 flex items-center gap-4 flex-wrap">
                                        <span className="flex items-center gap-1">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                            {new Date(activity.timestamp).toLocaleString()}
                                        </span>
                                        {visit.durationSeconds && (
                                            <span className="flex items-center gap-1">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                                {formatDuration(visit.durationSeconds)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                {visit.photoUrl && (
                                    <button
                                        onClick={() => setSelectedPhotoIndex(recentActivity.findIndex(a => a.id === activity.id))}
                                        className="flex items-center gap-2 px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 rounded-lg text-blue-300 text-sm font-semibold transition-colors"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                                        Photo
                                    </button>
                                )}
                            </div>
                        );
                    } else {
                        const call = activity.data as Call;
                        const status = formatCallStatus(call.callStatus);
                        return (
                            <div key={activity.id} className="bg-glass-100 border border-border-glass p-5 rounded-2xl flex flex-col md:flex-row gap-4 items-start md:items-center justify-between hover:bg-glass-200 transition-colors">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 mr-1"></div>
                                        <h3 className="font-bold text-strong text-lg">{activity.customerName}</h3>
                                        <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                            Call
                                        </span>
                                        <span className={`text-xs px-2 py-0.5 rounded-md border ${
                                            status.color === 'green' ? 'bg-green-500/20 text-green-300 border-green-500/30' : 
                                            status.color === 'red' ? 'bg-red-500/20 text-red-300 border-red-500/30' :
                                            status.color === 'yellow' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' :
                                          'bg-gray-500/20 text-gray-300 border-gray-500/30'
                                        }`}>
                                            {status.label}
                                        </span>
                                        {call.requiresUrgentAction && (
                                            <span className="text-xs px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 border border-orange-500/30">
                                                Urgent
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-glass-muted text-sm line-clamp-2">{call.callNotes || 'No notes'}</p>
                                    <div className="text-xs text-glass-muted mt-2 flex items-center gap-4 flex-wrap">
                                        <span className="flex items-center gap-1">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                            {new Date(activity.timestamp).toLocaleString()}
                                        </span>
                                        {call.callDurationSeconds && (
                                            <span className="flex items-center gap-1">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                                                {formatDuration(call.callDurationSeconds)}
                                            </span>
                                        )}
                                        {call.nextAction && (
                                            <span className="text-xs text-glass-muted">
                                                Next: {call.nextAction.replace(/_/g, ' ')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    }
                })}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="mt-8 flex items-center justify-between gap-4">
                        <div className="text-xs text-glass-muted">
                            Showing {startIndex + 1}-{Math.min(endIndex, recentActivity.length)} of {recentActivity.length}
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 bg-glass-200 hover:bg-glass-300 disabled:bg-glass-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold text-strong transition-colors flex items-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                                Previous
                            </button>
                            
                            <div className="flex gap-1 items-center">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                    <button
                                        key={page}
                                        onClick={() => setCurrentPage(page)}
                                        className={`w-8 h-8 rounded-lg font-semibold transition-colors ${
                                            currentPage === page
                                            ? 'bg-emerald-500 text-on-accent'
                                            : 'bg-glass-200 text-strong hover:bg-glass-300'
                                        }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                            </div>
                            
                            <button
                                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 bg-glass-200 hover:bg-glass-300 disabled:bg-glass-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold text-strong transition-colors flex items-center gap-2"
                            >
                                Next
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        )}

        {/* Photo Gallery Modal */}
        {selectedPhotoIndex !== null && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in">
                <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col">
                    {/* Close button */}
                    <button
                        onClick={() => setSelectedPhotoIndex(null)}
                        className="absolute -top-10 right-0 text-strong hover:text-gray-300 transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>

                    {/* Photo container */}
                    <div className="bg-black rounded-2xl overflow-hidden flex flex-col h-full">
                        {recentActivity[selectedPhotoIndex]?.type === 'visit' && recentActivity[selectedPhotoIndex]?.data?.photoUrl ? (
                            <>
                                <div className="flex-1 flex items-center justify-center bg-black">
                                    <img 
                                        src={recentActivity[selectedPhotoIndex].data.photoUrl}
                                        alt="Visit evidence"
                                        className="max-w-full max-h-full object-contain rounded-lg"
                                    />
                                </div>
                                
                                {/* Photo info */}
                                <div className="bg-glass-100 border-t border-border-glass p-4">
                                    <h3 className="font-bold text-strong mb-2">{recentActivity[selectedPhotoIndex].customerName}</h3>
                                    <p className="text-glass-muted text-sm mb-2">
                                        {new Date(recentActivity[selectedPhotoIndex].timestamp).toLocaleString()}
                                    </p>
                                    <p className="text-glass-muted text-sm">
                                        {recentActivity[selectedPhotoIndex].data.notes || 'No notes'}
                                    </p>
                                </div>

                                {/* Navigation */}
                                {/* <div className="bg-glass-100 border-t border-border-glass flex items-center justify-between gap-2 p-4">
                                    <button
                                        onClick={() => {
                                            let newIndex = selectedPhotoIndex - 1;
                                            while (newIndex >= 0 && (recentActivity[newIndex]?.type !== 'visit' || !recentActivity[newIndex]?.data?.photoUrl)) {
                                                newIndex--;
                                            }
                                            if (newIndex >= 0) setSelectedPhotoIndex(newIndex);
                                        }}
                                        className="px-4 py-2 bg-glass-200 hover:bg-glass-300 rounded-lg font-semibold text-strong transition-colors flex items-center gap-2"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                                        Previous
                                    </button>
                                    <span className="text-strong font-semibold">
                                        {recentActivity.slice(0, selectedPhotoIndex + 1).filter(a => a.type === 'visit' && a.data.photoUrl).length} / {recentActivity.filter(a => a.type === 'visit' && a.data.photoUrl).length}
                                    </span>
                                    <button
                                        onClick={() => {
                                            let newIndex = selectedPhotoIndex + 1;
                                            while (newIndex < recentActivity.length && (recentActivity[newIndex]?.type !== 'visit' || !recentActivity[newIndex]?.data?.photoUrl)) {
                                                newIndex++;
                                            }
                                            if (newIndex < recentActivity.length) setSelectedPhotoIndex(newIndex);
                                        }}
                                        className="px-4 py-2 bg-glass-200 hover:bg-glass-300 rounded-lg font-semibold text-strong transition-colors flex items-center gap-2"
                                    >
                                        Next
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                                    </button>
                                </div> */}
                            </>
                        ) : (
                            <div className="flex items-center justify-center h-96 text-glass-muted">
                                No photo available
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default Visits;

