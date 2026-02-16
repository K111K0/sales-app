
import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store';
import CustomerCard from '../components/CustomerCard';
import LocationStatus from '../components/LocationStatus';

const CUSTOMERS_PER_PAGE = 12;

const Customers: React.FC = () => {
  const { 
    customers, 
    fetchCustomers, 
    isLoading, 
    user,
    searchQuery,
    setSearchQuery,
    activeFilter,
    setFilter
  } = useStore();

  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    // Initial fetch
    if (customers.length === 0) {
        fetchCustomers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            c.district.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesFilter = activeFilter === 'all' 
        ? true 
        : activeFilter === 'target' 
          ? c.isTarget 
          : activeFilter === 'nearby'
            // FIX: Check user.location exists AND distance is valid. If no location, return false (none).
            ? (user.location ? (c.distance || 100) <= 2 : false)
            : true;

      return matchesSearch && matchesFilter;
    });
  }, [customers, searchQuery, activeFilter, user.location]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredCustomers.length / CUSTOMERS_PER_PAGE);
  const startIndex = (currentPage - 1) * CUSTOMERS_PER_PAGE;
  const endIndex = startIndex + CUSTOMERS_PER_PAGE;
  const paginatedCustomers = filteredCustomers.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeFilter]);

  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;
    
    if (totalPages <= maxVisible) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show first page
      pages.push(1);
      
      if (currentPage > 3) {
        pages.push('...');
      }
      
      // Show pages around current
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      
      for (let i = start; i <= end; i++) {
        if (i !== 1 && i !== totalPages) {
          pages.push(i);
        }
      }
      
      if (currentPage < totalPages - 2) {
        pages.push('...');
      }
      
      // Show last page
      if (totalPages > 1) {
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  // Note: Customers are already sorted by distance in the store when location updates.
  // We don't need to re-sort here unless the filter logic required a different sort.

  return (
    <div className="h-full flex flex-col" data-tour="customers-page">
      {/* Search & Filter Header */}
      <div className="sticky top-0 z-10 -mx-4 px-4 py-4 backdrop-blur-xl border-b border-glass-border mb-4 space-y-4">
        <div className="relative">
            <input 
                type="text" 
                placeholder="Search customers, area..." 
                className="w-full bg-glass-200 border border-glass-border rounded-xl py-3 text-white placeholder-glass-muted focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg className="absolute left-4 top-3.5 text-glass-muted" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <button
                onClick={() => setFilter('all')}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap border transition-all ${
                    activeFilter === 'all' 
                    ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20' 
                    : 'bg-glass-200 border-glass-border text-glass-muted hover:bg-glass-300'
                }`}
            >
                All
            </button>
            <button
                onClick={() => setFilter('target')}
                data-tour="customers-filter-target"
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap border transition-all ${
                    activeFilter === 'target' 
                    ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20' 
                    : 'bg-glass-200 border-glass-border text-glass-muted hover:bg-glass-300'
                }`}
            >
                 Targets
            </button>
            <button
                onClick={() => setFilter('nearby')}
                data-tour="customers-filter-nearby"
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap border transition-all ${
                    activeFilter === 'nearby' 
                    ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20' 
                    : 'bg-glass-200 border-glass-border text-glass-muted hover:bg-glass-300'
                }`}
            >
                Nearby (2km)
            </button>
        </div>
        {activeFilter === 'nearby' && (
            <div className="text-xs text-glass-muted animate-in fade-in slide-in-from-top-1 px-1">
                {user.location ? "Showing customers within 2km, sorted nearest to farthest." : "⚠️ Waiting for GPS..."}
            </div>
        )}
      </div>

      {/* List */}
      <div className="flex-1">
        {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
                <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-glass-muted">Loading customers...</p>
            </div>
        ) : filteredCustomers.length === 0 ? (
            <div className="text-center py-20 px-6">
                <div className="w-16 h-16 bg-glass-200 rounded-full flex items-center justify-center mx-auto mb-4 text-glass-muted">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">No customers found</h3>
                <p className="text-glass-muted">
                    {activeFilter === 'nearby' && !user.location
                        ? "GPS signal required to find nearby customers. Please enable location."
                        : activeFilter === 'nearby'
                        ? "No customers found within 2km of your location." 
                        : "Try adjusting your filters or search terms."}
                </p>
                {activeFilter === 'nearby' && (
                    <button 
                        onClick={() => setFilter('all')}
                        className="mt-4 px-4 py-2 bg-glass-200 hover:bg-glass-300 rounded-lg text-sm text-white transition-colors"
                    >
                        View All Customers
                    </button>
                )}
            </div>
        ) : (
            <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-20">
                    {paginatedCustomers.map(customer => (
                        <CustomerCard key={customer.id} customer={customer} />
                    ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-6 pb-20">
                        <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className="px-4 py-2 bg-glass-200 hover:bg-glass-300 border border-glass-border rounded-lg text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m15 18-6-6 6-6"/>
                            </svg>
                            Prev
                        </button>

                        <div className="flex items-center gap-1">
                            {getPageNumbers().map((page, idx) => {
                                if (page === '...') {
                                    return (
                                        <span key={`ellipsis-${idx}`} className="px-2 text-glass-muted">
                                            ...
                                        </span>
                                    );
                                }
                                
                                const pageNum = page as number;
                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => setCurrentPage(pageNum)}
                                        className={`w-10 h-10 rounded-lg font-medium transition-all ${
                                            currentPage === pageNum
                                                ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30'
                                                : 'bg-glass-200 text-glass-muted hover:bg-glass-300 hover:text-white border border-glass-border'
                                        }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                            className="px-4 py-2 bg-glass-200 hover:bg-glass-300 border border-glass-border rounded-lg text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                        >
                            Next
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m9 18 6-6-6-6"/>
                            </svg>
                        </button>
                    </div>
                )}

                {/* Page info */}
                {totalPages > 1 && (
                    <div className="text-center text-sm text-glass-muted pb-20">
                        Showing {startIndex + 1}-{Math.min(endIndex, filteredCustomers.length)} of {filteredCustomers.length} customers
                    </div>
                )}
            </>
        )}
      </div>
    </div>
  );
};

export default Customers;
