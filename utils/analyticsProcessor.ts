
import { ta } from 'date-fns/locale';
import { CallRecord, VisitRecord, OrderRecord, TargetRecord, QuotationRecord, SuspiciousActivity, Insight, HourlyStat, TrackingRecord, TimeStats, MapPoint, MapRoute, TrendData, BehavioralProfile, CustomerInteraction, DailyWorkMetrics, WorkforceStats, SummaryCardData, CallOutcomeStat, OrderStats, SalesTeamMetrics, AgentMultiPeriodProfile, PeriodStats } from '../types';
import { Target } from 'lucide-react';

// --- PERFORMANCE OPTIMIZATION: CHUNKED PROCESSING ---
/**
 * Process synchronous work in chunks to avoid blocking the main thread
 * Yields control to browser every N iterations
 */
export const processInChunks = async <T, R>(
  items: T[],
  processFn: (item: T) => R,
  chunkSize: number = 500,
  onProgress?: (current: number, total: number) => void
): Promise<R[]> => {
  const results: R[] = [];
  
  for (let i = 0; i < items.length; i += chunkSize) {
    // Process chunk synchronously
    const chunk = items.slice(i, i + chunkSize);
    for (const item of chunk) {
      results.push(processFn(item));
    }
    
    // Yield to browser
    if (i + chunkSize < items.length) {
      await new Promise(resolve => setTimeout(resolve, 0));
      onProgress?.(Math.min(i + chunkSize, items.length), items.length);
    }
  }
  
  return results;
};

// Helper to parse DD/MM/YYYY HH:mm:ss
// Returns a UTC Date to avoid timezone offset issues
export const parseCustomDate = (dateStr: string): Date => {
  if (!dateStr) return new Date();
  if (dateStr.includes('-')) {
      // Handle YYYY-MM-DD HH:mm:ss (ISO format)
      const date = new Date(dateStr.replace(' ', 'T'));
      return date;
  }
  const [datePart, timePart] = dateStr.split(' ');
  const [day, month, year] = datePart.split('/').map(Number);
  
  if (!timePart) {
      // DD/MM/YYYY format - create UTC date to avoid timezone offset
      return new Date(Date.UTC(year, month - 1, day));
  }

  const [hours, minutes, seconds] = timePart.split(':').map(Number);
  // Create UTC date with time to avoid timezone offset
  return new Date(Date.UTC(year, month - 1, day, hours || 0, minutes || 0, seconds || 0));
};

export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

const parseCoords = (coordStr: string) => {
    if(!coordStr || coordStr.trim() === '') return null;
    const parts = coordStr.split(/,|\|/); // Handle comma or pipe separator
    if(parts.length < 2) return null;
    return { lat: parseFloat(parts[0]), lng: parseFloat(parts[1]) };
};

// --- MULTI-PERIOD AGENT ANALYTICS ---

// Helper to determine start date of "Last 6 Working Days" (Sun-Thu)
// Uses UTC to match other date boundaries (actualToday, actualYesterday, monthToDateStart)
function getLast6WorkingDaysStartDate(): Date {
    const now = new Date();
    let d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
    let count = 0;
    while (count < 6) {
        d.setUTCDate(d.getUTCDate() - 1);
        const day = d.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat
        if (day !== 5 && day !== 6) {
            count++;
        }
    }
    return d;
}

export const calculateMultiPeriodStats = (
    targets: TargetRecord[],
    calls: CallRecord[],
    visits: VisitRecord[],
    orders: OrderRecord[],
    startDate?: Date,
    endDate?: Date
): AgentMultiPeriodProfile[] => {
    // DEBUG: Disabled verbose logging for performance
    // console.log('[calculateMultiPeriodStats] Called with:', { startDate, endDate, calls: calls.length, visits: visits.length, orders: orders.length });
    
    // CRITICAL FIX: Always use ACTUAL today/yesterday (not corrupted by date range selection)
    // Use UTC-normalized dates to match database timestamps
    const getUtcMidnight = (date: Date) => {
        const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
        return utc;
    };
    
    const actualToday = getUtcMidnight(new Date());
    const actualYesterday = new Date(actualToday);
    actualYesterday.setUTCDate(actualYesterday.getUTCDate() - 1);
    
    const actualLast6WorkingStart = getLast6WorkingDaysStartDate();
    
    // Determine monthToDateStart based on whether we're filtering or using default
    let monthToDateStart: Date;
    
    if (startDate && endDate) {
        // Using provided date range
        monthToDateStart = getUtcMidnight(new Date(startDate));
        
        console.log('[calculateMultiPeriodStats] Using CUSTOM date range:');
        console.log('  monthToDateStart:', monthToDateStart.toISOString());
        console.log('  actualToday:', actualToday.toISOString());
        console.log('  actualYesterday:', actualYesterday.toISOString());
        console.log('  actualLast6WorkingStart:', actualLast6WorkingStart.toISOString());
    } else {
        // Default: use actual today/MTD
        const now = new Date();
        monthToDateStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
        
        console.log('[calculateMultiPeriodStats] Using DEFAULT (TODAY\'s) date range');
    }

    // Initial Map
    const agentMap: Record<string, AgentMultiPeriodProfile> = {};
    // Map both full email and local part to agent key, for robust matching (adminUser/assignee can be either)
    const emailToAgentKey: Record<string, string> = {};

    // Initialize with Targets to ensure all agents are present (skip targets with no email)
    targets.forEach(t => {
        const rawEmail = (t.email || '').trim();
        if (!rawEmail) return;
        const email = rawEmail.toLowerCase();
        const localPart = email.split('@')[0];
        agentMap[email] = {
            email: localPart,
            user: t.userName || t.user || localPart,
            role: t.user, // Using 'user' column as role/job title
            monthlyTargets: {
                calls: t.targetCalls || 0,
                visits: t.targetVisits || 0,
                revenue: t.targetGmv || 0
            },
            today: { calls: 0, visits: 0, revenue: 0 },
            yesterday: { calls: 0, visits: 0, revenue: 0 },
            last6WorkingDays: { calls: 0, visits: 0, revenue: 0 },
            monthToDate: { calls: 0, visits: 0, revenue: 0 },
            lastActive: undefined
        };
        emailToAgentKey[email] = email;
        if (localPart && !emailToAgentKey[localPart]) {
            emailToAgentKey[localPart] = email;
        }
    });

    const resolveAgentKey = (userIdentifier: string): string | null => {
        const norm = (userIdentifier || '').toLowerCase().trim();
        if (!norm) return null;
        return emailToAgentKey[norm] ?? emailToAgentKey[norm.split('@')[0]] ?? null;
    };

    // Helper to increment stats
    const updateStat = (email: string, date: Date, type: 'calls' | 'visits' | 'revenue', value: number = 1) => {
        const agentKey = resolveAgentKey(email);
        if (!agentKey || !agentMap[agentKey]) return;

        const profile = agentMap[agentKey];
        
        // Update Last Active
        if (!profile.lastActive || date > profile.lastActive) {
            profile.lastActive = date;
        }

        // Categorize the data - use ACTUAL calendar dates for today/yesterday
        let categorized = [];
        
        // TODAY - Always use actual today
        if (date >= actualToday) {
            profile.today[type] += value;
            categorized.push('TODAY');
        }

        // YESTERDAY - Always use actual yesterday
        if (date >= actualYesterday && date < actualToday) {
            profile.yesterday[type] += value;
            categorized.push('YESTERDAY');
        }

        // Last 6 Working Days (Rolling) - Always use actual rolling window
        if (date >= actualLast6WorkingStart) {
            profile.last6WorkingDays[type] += value;
            categorized.push('LAST6');
        }

        // Month to Date or Range - Use the custom range if provided
        if (date >= monthToDateStart) {
            profile.monthToDate[type] += value;
            categorized.push('MTD');
        }
        
        // DEBUG: Log disabled for performance (was logging 1000+ times on dashboard load)
        // if (type === 'revenue' && value > 0) {
        //     console.log(`[updateStat] ${email} ${type}=${value} on ${date.toISOString()} -> ${categorized.join(',') || 'NONE'}`);
        // }
    };

    // Process Calls
    calls.forEach(c => {
        updateStat(c.adminUser, c.timestamp, 'calls', 1);
    });

    // Process Visits
    visits.forEach(v => {
        updateStat(v.assignee, v.timestamp, 'visits', 1);
    });

    // Process Orders (Revenue) - Only Completed
    // Normalize and match issuer_email with target emails
    const norm = (s: string) => s ? s.toLowerCase().trim() : '';
    
    orders.forEach(o => {
        if (o.statusCode === 'C' || o.status === 'Completed' || o.status === 'P' || o.status === 'Paid')  {
            // Get issuer email and normalize it
            let issuerEmail = o.issuer || o.email;
            
            // If issuer is not an email, try to find issuer_email from parsing
            // For now, assume issuer contains the email or identifier
            const normalizedIssuer = norm(issuerEmail);
            
            // Find matching agent by normalized email
            for (const [agentEmail, agent] of Object.entries(agentMap)) {
                if (norm(agentEmail) === normalizedIssuer) {
                    updateStat(agentEmail, o.timestamp, 'revenue', o.total);
                    break;
                }
            }
        }
    });

    // Sort by Month to Date Revenue -> Visits -> Calls
    return Object.values(agentMap).sort((a,b) => {
        if (b.monthToDate.revenue !== a.monthToDate.revenue) {
            return b.monthToDate.revenue - a.monthToDate.revenue;
        }
        if (b.monthToDate.visits !== a.monthToDate.visits) {
            return b.monthToDate.visits - a.monthToDate.visits;
        }
        return b.monthToDate.calls - a.monthToDate.calls;
    });
};

// --- SALES TEAM ANALYTICS (Target Based) ---

export const processSalesTeamPerformance = (
    targets: TargetRecord[],
    calls: CallRecord[],
    visits: VisitRecord[],
    orders: OrderRecord[]
) => {
    // Helper to normalize strings
    const norm = (s: string) => s ? s.toLowerCase().trim() : '';

    // Create maps for lookup by email and name
    const targetByEmail: Record<string, TargetRecord> = {};
    const targetByName: Record<string, TargetRecord> = {}; 

    targets.forEach(t => {
        if (t.email) targetByEmail[norm(t.email)] = t;
        if (t.userName) targetByName[norm(t.userName)] = t;
    });

    // Function to find target for a record
    const findTarget = (identifier: string) => {
        const n = norm(identifier);
        if (!n) return null;
        if (targetByEmail[n]) return targetByEmail[n];
        // Try name match if strict email fails
        if (targetByName[n]) return targetByName[n];
        return null;
    };

    // 1. Group Calls by User
    const callsCount: Record<string, number> = {};
    calls.forEach(c => {
        const t = findTarget(c.adminUser);
        if (t) {
            callsCount[t.email] = (callsCount[t.email] || 0) + 1;
        }
    });

    // 2. Group Visits by User
    const visitsCount: Record<string, number> = {};
    visits.forEach(v => {
        const t = findTarget(v.assignee);
        if (t) {
            visitsCount[t.email] = (visitsCount[t.email] || 0) + 1;
        }
    });

    // 3. Group Revenue by User (Completed Orders Only)
    const gmvCount: Record<string, number> = {};
    orders.forEach(o => {
        if (o.statusCode === 'C' || o.status === 'Completed'   || o.status === 'P' || o.status === 'Paid') { 
            // Try issuer first
            let t = findTarget(o.issuer);
            // issuer_email of orders data = email of targets data
            
            if (t) {
                gmvCount[t.email] = (gmvCount[t.email] || 0) + o.total;
            }
        }
    });

};


// --- WORKFORCE ANALYTICS ---
export const calculateWorkforceStats = (
    calls: CallRecord[], 
    visits: VisitRecord[], 
    orders: OrderRecord[],
    targets: TargetRecord[],
    selectedUser: string
): { dailyMetrics: DailyWorkMetrics[], overall: WorkforceStats } => {
    
    // Helper to normalize strings
    const norm = (s: string) => s ? s.toLowerCase().trim() : '';
    
    // 1. Combine all activities into a single timeline
    const allActivities = [
        ...calls.map(c => ({ 
            timestamp: c.timestamp, 
            type: 'Call' as const, 
            isSuccess: c.outcome === 'Reached',
            loc: null,
            val: 0
        })),
        ...visits.map(v => ({ 
            timestamp: v.timestamp, 
            type: 'Visit' as const, 
            isSuccess: v.successStatus.includes('ناجحة') || v.successStatus.includes('Successful'),
            loc: v.customerLocation,
            val: 0
        })),
        ...orders.map(o => ({
            timestamp: o.timestamp,
            type: 'Order' as const,
            isSuccess: true,
            loc: null,
            val: o.statusCode === 'C' || o.status === 'Completed' || o.status === 'P' || o.status === 'Paid' ? o.total : 0 // Only count Completed orders for revenue
        }))
    ].sort((a,b) => a.timestamp.getTime() - b.timestamp.getTime());

    // 2. Group by Date
    const days: Record<string, typeof allActivities> = {};
    allActivities.forEach(act => {
        const dateKey = act.timestamp.toDateString();
        if(!days[dateKey]) days[dateKey] = [];
        days[dateKey].push(act);
    });

    // 3. Calculate Daily Metrics
    const dailyMetrics: DailyWorkMetrics[] = Object.keys(days).map(dateKey => {
        const acts = days[dateKey];
        const startTime = acts[0].timestamp;
        const endTime = acts[acts.length - 1].timestamp;
        const hoursWorked = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

        const visitsOnly = acts.filter(a => a.type === 'Visit' && a.loc);
        let distanceMeters = 0;
        for(let i=0; i < visitsOnly.length - 1; i++) {
            if (visitsOnly[i].loc && visitsOnly[i+1].loc) {
                distanceMeters += calculateDistance(
                    visitsOnly[i].loc!.lat, visitsOnly[i].loc!.lng,
                    visitsOnly[i+1].loc!.lat, visitsOnly[i+1].loc!.lng
                );
            }
        }
        
        const visitsOnlyActs = acts.filter(a => a.type === 'Visit');
        const firstVisitTime = visitsOnlyActs.length > 0 ? visitsOnlyActs[0].timestamp : null;
        const lastVisitTime = visitsOnlyActs.length > 0 ? visitsOnlyActs[visitsOnlyActs.length - 1].timestamp : null;

        let idleMinutes = 0;
        for(let i=0; i < acts.length - 1; i++) {
            const gap = (acts[i+1].timestamp.getTime() - acts[i].timestamp.getTime()) / (1000 * 60);
            if (gap > 30) idleMinutes += (gap - 30);
        }

        const successCount = acts.filter(a => a.type !== 'Order' && a.isSuccess).length;
        const orderCount = acts.filter(a => a.type === 'Order').length;
        const revenue = acts.reduce((sum, a) => sum + a.val, 0);

        return {
            date: dateKey,
            startTime,
            endTime,
            firstVisitTime,
            lastVisitTime,
            hoursWorked: hoursWorked > 0 ? hoursWorked : 0.5,
            firstActivityType: acts[0].type,
            lastActivityType: acts[acts.length - 1].type,
            distanceTraveledKm: distanceMeters / 1000,
            activityCount: acts.length,
            successCount,
            orderCount,
            revenue,
            idleTimeMinutes: idleMinutes
        };
    }).sort((a,b) => b.startTime.getTime() - a.startTime.getTime());

    // 4. Overall Stats
    const totalActiveDays = dailyMetrics.length;
    const totalHoursWorked = dailyMetrics.reduce((sum, d) => sum + d.hoursWorked, 0);
    const totalDistanceTraveled = dailyMetrics.reduce((sum, d) => sum + d.distanceTraveledKm, 0);
    const totalRevenue = dailyMetrics.reduce((sum, d) => sum + d.revenue, 0);

    const uniqueCustomers = new Set([...calls.map(c=>c.customerId), ...visits.map(v=>v.customer)]).size;
    const totalTickets = calls.length + visits.length;
    
    const reachedCount = calls.filter(c => c.outcome === 'Reached').length;
    const reachability = calls.length > 0 ? (reachedCount / calls.length) * 100 : 0;
    
    const successfulInteractions = calls.filter(c=>c.outcome==='Reached').length + visits.filter(v=>v.successStatus.includes('ناجحة') || v.successStatus.includes('Successful')).length;
    const conversionRate = totalTickets > 0 ? (successfulInteractions / totalTickets) * 100 : 0;

    const ticketsInRange = totalTickets;
    const avgTicketsPerHour = totalHoursWorked > 0 ? ticketsInRange / totalHoursWorked : 0;

    // --- TARGET CALCULATIONS ---
    let visitTarget = 0;
    let callTarget = 0;
    let revenueTarget = 0;

    if (selectedUser === 'All Users') {
        // Sum of all targets
        visitTarget = targets.reduce((sum, t) => sum + (t.targetVisits || 0), 0);
        callTarget = targets.reduce((sum, t) => sum + (t.targetCalls || 0), 0);
        revenueTarget = targets.reduce((sum, t) => sum + (t.targetGmv || 0), 0);
    } else { // Specific issuer_email of orders data = email of targets data
        const t = targets.find(t => norm(t.email) === norm(selectedUser));
        if (t) {
            visitTarget = t.targetVisits || 0;
            callTarget = t.targetCalls || 0;
            revenueTarget = t.targetGmv || 0;
        }
    }


    return {
        dailyMetrics,
        overall: {
            totalActiveDays,
            avgDailyHours: totalActiveDays ? totalHoursWorked / totalActiveDays : 0,
            totalHoursWorked,
            totalDistanceTraveled,
            avgDailyDistance: totalActiveDays ? totalDistanceTraveled / totalActiveDays : 0,
            hourCorrelation: "Positive Correlation",
            totalRevenue,
            conversionRate,
            reachability,
            ticketsInRange,
            avgTicketsPerHour,
            uniqueCustomers,
            visitTarget,
            callTarget,
            revenueTarget,
            visitAchievement: visitTarget > 0 ? (visits.length / visitTarget) * 100 : 0,
            callAchievement: callTarget > 0 ? (calls.length / callTarget) * 100 : 0,
            revenueAchievement: revenueTarget > 0 ? (totalRevenue / revenueTarget) * 100 : 0
        }
    };
};

export const calculateOrderStats = (orders: OrderRecord[]): OrderStats => {
    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.statusCode === 'C' || o.status === 'Completed' || o.status === 'P' || o.status === 'Paid').length;
    const deliveredGmv = orders.reduce((sum, o) => o.statusCode === 'C' ? sum + o.total : sum, 0);
    const idleOrders = orders.filter(o => o.isIdle);
    const totalIdleHours = idleOrders.reduce((sum, o) => sum + (o.idleHours || 0), 0);
    
    return {
        totalOrders,
        completedOrders,
        fulfillmentRate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
        idleOrdersCount: idleOrders.length,
        avgIdleTime: idleOrders.length > 0 ? totalIdleHours / idleOrders.length : 0,
        deliveredGmv
    };
};

export const generateTrends = (calls: CallRecord[], visits: VisitRecord[], orders: OrderRecord[]) => {
    const daily: Record<string, TrendData> = {};
    const weekly: Record<string, TrendData> = {};
    const monthly: Record<string, TrendData> = {};

    const processItem = (date: Date, type: 'call' | 'visit' | 'order', success: boolean, val: number = 0) => {
        const dayKey = date.toISOString().split('T')[0];
        const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
        const onejan = new Date(date.getFullYear(), 0, 1);
        const weekNum = Math.ceil((((date.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
        const weekKey = `${date.getFullYear()}-W${weekNum}`;

        [
            { key: dayKey, dict: daily },
            { key: weekKey, dict: weekly },
            { key: monthKey, dict: monthly }
        ].forEach(({ key, dict }) => {
            if (!dict[key]) dict[key] = { period: key, calls: 0, visits: 0, orders: 0, revenue: 0, successRate: 0, _successCount: 0, _totalCount: 0 } as any;
            if (type === 'call') dict[key].calls++;
            else if (type === 'visit') dict[key].visits++;
            else if (type === 'order') {
                dict[key].orders++;
                dict[key].revenue += val; // Note: For trends we usually show generated revenue volume
            }
            
            if (type !== 'order') {
                (dict[key] as any)._totalCount++;
                if (success) (dict[key] as any)._successCount++;
            }
        });
    };

    calls.forEach(c => processItem(c.timestamp, 'call', c.outcome === 'Reached'));
    visits.forEach(v => processItem(v.timestamp, 'visit', v.successStatus.includes('ناجحة') || v.successStatus.includes('Successful')));
    orders.forEach(o => processItem(o.timestamp, 'order', true, o.statusCode === 'C' ? o.total : 0));

    const finalize = (dict: Record<string, TrendData>) => Object.values(dict).map(d => ({
        ...d,
        successRate: (d as any)._totalCount > 0 ? Math.round(((d as any)._successCount / (d as any)._totalCount) * 100) : 0
    })).sort((a,b) => a.period.localeCompare(b.period));

    return {
        daily: finalize(daily),
        weekly: finalize(weekly),
        monthly: finalize(monthly)
    };
};

export const analyzeBehavior = (visits: VisitRecord[]): BehavioralProfile => {
    const sorted = [...visits].sort((a,b) => a.timestamp.getTime() - b.timestamp.getTime());
    let totalDist = 0;
    let count = 0;
    
    const days: Record<string, VisitRecord[]> = {};
    sorted.forEach(v => {
        const d = v.timestamp.toDateString();
        if(!days[d]) days[d] = [];
        days[d].push(v);
    });

    Object.values(days).forEach(dayVisits => {
        for(let i=1; i<dayVisits.length; i++) {
            if(dayVisits[i].customerLocation && dayVisits[i-1].customerLocation) {
                totalDist += calculateDistance(
                    dayVisits[i-1].customerLocation!.lat, dayVisits[i-1].customerLocation!.lng,
                    dayVisits[i].customerLocation!.lat, dayVisits[i].customerLocation!.lng
                );
                count++;
            }
        }
    });

    const avgDist = count > 0 ? totalDist / count : 0;
    
    let pattern: 'Cluster' | 'Linear' | 'Scattered' = 'Linear';
    let efficiency = 50;

    if (avgDist < 3000) { 
        pattern = 'Cluster';
        efficiency = 90; 
    } else if (avgDist > 10000) { 
        pattern = 'Scattered';
        efficiency = 40;
    }

    const successCount = visits.filter(v => v.successStatus.includes('ناجحة') || v.successStatus.includes('Successful')).length;
    const successRate = visits.length > 0 ? (successCount / visits.length) : 0;
    
    let intent = "Balanced Prospecting";
    if (pattern === 'Cluster' && successRate > 0.6) intent = "Territory Farming (Harvesting)";
    if (pattern === 'Scattered' && successRate < 0.3) intent = "Wild Hunting (Exploration)";
    if (pattern === 'Cluster' && successRate < 0.3) intent = "Territory Saturation (High Effort, Low Yield)";

    const narrative = `Agent demonstrates a **${pattern}** movement strategy with an average hop of ${(avgDist/1000).toFixed(1)}km. 
    The primary intent appears to be **${intent}**. 
    Geospatial efficiency is rated at **${efficiency}/100** based on travel-to-visit ratio.`;

    return {
        intent,
        focusArea: "Riyadh Central/North", 
        movementPattern: pattern,
        efficiencyScore: efficiency,
        narrative
    };
};

export const normalizeMapData = (visits: VisitRecord[], tracking: TrackingRecord[]) => {
    const allPoints = [
        ...visits.filter(v => v.customerLocation).map(v => v.customerLocation!),
        ...tracking
    ];

    if (allPoints.length === 0) return { mapRoutes: [], mapPoints: [], bounds: null };

    const minLat = Math.min(...allPoints.map(p => p.lat));
    const maxLat = Math.max(...allPoints.map(p => p.lat));
    const minLng = Math.min(...allPoints.map(p => p.lng));
    const maxLng = Math.max(...allPoints.map(p => p.lng));

    const latSpan = maxLat - minLat;
    const lngSpan = maxLng - minLng;
    
    const padding = 0.1;
    const maxDim = Math.max(latSpan, lngSpan);
    
    const span = maxDim * (1 + 2 * padding);
    
    const yOffset = (maxDim - latSpan) / 2;
    const xOffset = (maxDim - lngSpan) / 2;

    const bounds = {
        minLat: minLat - yOffset - (maxDim * padding),
        maxLat: maxLat + yOffset + (maxDim * padding),
        minLng: minLng - xOffset - (maxDim * padding),
        maxLng: maxLng + xOffset + (maxDim * padding),
    };

    const project = (lat: number, lng: number) => ({
        x: ((lng - bounds.minLng) / span) * 100,
        y: 100 - ((lat - bounds.minLat) / span) * 100 
    });

    const mapPoints: MapPoint[] = visits
        .filter(v => v.customerLocation)
        .map(v => ({
            ...project(v.customerLocation!.lat, v.customerLocation!.lng),
            lat: v.customerLocation!.lat,
            lng: v.customerLocation!.lng,
            type: 'visit',
            ref: v,
            timestamp: v.timestamp
        }));

    const mapRoutes: MapRoute[] = [];
    const visitsByDay: Record<string, VisitRecord[]> = {};
    const sortedVisits = [...visits].sort((a,b) => a.timestamp.getTime() - b.timestamp.getTime());
    
    sortedVisits.forEach(v => {
        if(!v.customerLocation) return;
        const d = v.timestamp.toDateString();
        if(!visitsByDay[d]) visitsByDay[d] = [];
        visitsByDay[d].push(v);
    });

    Object.keys(visitsByDay).forEach(date => {
        const points = visitsByDay[date].map(v => ({
            ...project(v.customerLocation!.lat, v.customerLocation!.lng),
            lat: v.customerLocation!.lat,
            lng: v.customerLocation!.lng,
            type: 'visit' as const,
            ref: v,
            timestamp: v.timestamp
        }));
        if (points.length > 1) {
            mapRoutes.push({ date, points });
        }
    });

    return { mapPoints, mapRoutes, bounds };
};

const generateSummaryCards = (
    workforce: WorkforceStats, 
    dailyMetrics: DailyWorkMetrics[], 
    suspiciousCount: number,
    orderStats: OrderStats
): SummaryCardData[] => {
    
    const getAvgTime = (dates: (Date | null)[]) => {
        const validDates = dates.filter((d): d is Date => d !== null);
        if (validDates.length === 0) return "--:--";
        const totalMinutes = validDates.reduce((acc, d) => acc + d.getHours() * 60 + d.getMinutes(), 0);
        const avgMinutes = totalMinutes / validDates.length;
        const h = Math.floor(avgMinutes / 60);
        const m = Math.floor(avgMinutes % 60);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${h12.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${ampm}`;
    };

    const allStarts = dailyMetrics.map(d => d.startTime);
    const allEnds = dailyMetrics.map(d => d.endTime);

    return [
        {
            title: "إجمالي المبيعات",
            value: `${workforce.totalRevenue.toLocaleString()}`,
            subtitle: "ريال سعودي",
            color: "text-green-600",
            icon: ""
        },
        {
            title: "طلبات مكتملة",
            value: `${orderStats.completedOrders}`,
            subtitle: `معدل إنجاز ${orderStats.fulfillmentRate.toFixed(1)}%`,
            color: "text-blue-500",
            icon: "CheckSquare"
        },
        {
            title: "طلبات معلقة",
            value: `${orderStats.idleOrdersCount}`,
            subtitle: "متأخرة عن الوقت المحدد",
            color: "text-amber-500",
            icon: "Clock"
        },
         {
            title: "المسافة المقطوعة",
            value: `${workforce.totalDistanceTraveled.toFixed(1)} كم`,
            subtitle: `${workforce.avgDailyDistance.toFixed(0)} كم/يوم`,
            color: "text-blue-500",
            icon: "Map"
        },
        {
            title: "وقت الدخول",
            value: getAvgTime(allStarts),
            subtitle: "متوسط بداية اليوم",
            color: "text-emerald-500",
            icon: "Sun"
        },
        {
            title: "وقت الخروج",
            value: getAvgTime(allEnds),
            subtitle: "متوسط نهاية اليوم",
            color: "text-rose-500",
            icon: "Moon"
        },
        {
            title: "تنبيهات",
            value: `${suspiciousCount}`,
            subtitle: "سجلات تحتاج مراجعة",
            color: "text-red-500",
            icon: "AlertTriangle"
        },
        {
            title: "معدل المكالمات", //tickets = the callsactivities
            value: `${workforce.avgTicketsPerHour.toFixed(2)}`,
            subtitle: "مكالمة / ساعة",
            color: "text-purple-500",
            icon: "Phone"
        }
    ];
}; 

export const generateSmartInsights = (calls: CallRecord[], visits: VisitRecord[], suspicious: SuspiciousActivity[], tracking: TrackingRecord[], timeStats: TimeStats): { list: Insight[], hourlyStats: HourlyStat[], totalDistance: number } => {
    const insights: Insight[] = [];
    const callsByHour = new Array(24).fill(0);
    const visitsByHour = new Array(24).fill(0);
    const successfulCallsByHour = new Array(24).fill(0);
    const successfulVisitsByHour = new Array(24).fill(0);

    calls.forEach(c => {
        const h = c.timestamp.getHours();
        callsByHour[h]++;
        if (c.outcome === 'Reached') successfulCallsByHour[h]++;
    });
    visits.forEach(v => {
        const h = v.timestamp.getHours();
        visitsByHour[h]++;
        if (v.successStatus.includes('ناجحة') || v.successStatus.includes('Successful')) successfulVisitsByHour[h]++;
    });

    const hourlyStats: HourlyStat[] = Array.from({ length: 24 }, (_, i) => ({
        hour: i,
        calls: callsByHour[i],
        visits: visitsByHour[i],
        callSuccessRate: callsByHour[i] > 0 ? (successfulCallsByHour[i] / callsByHour[i]) * 100 : 0,
        visitSuccessRate: visitsByHour[i] > 0 ? (successfulVisitsByHour[i] / visitsByHour[i]) * 100 : 0,
    }));

    let totalDistance = 0;
    const sortedTracking = [...tracking].sort((a,b) => a.timestamp.getTime() - b.timestamp.getTime());
    for(let i=1; i<sortedTracking.length; i++) {
        const p1 = sortedTracking[i-1];
        const p2 = sortedTracking[i];
        const timeDiffHours = (p2.timestamp.getTime() - p1.timestamp.getTime()) / (1000 * 60 * 60);
        if(timeDiffHours < 2) {
             totalDistance += calculateDistance(p1.lat, p1.lng, p2.lat, p2.lng);
        }
    }
    
    if (timeStats.avgVisitDurationSuccess > 20 && timeStats.avgVisitDurationFail < 15) {
        insights.push({ title: "عامل الصبر", type: "positive", content: `الزيارات الناجحة تستغرق وقتاً أطول.`, metric: `+${(timeStats.avgVisitDurationSuccess - timeStats.avgVisitDurationFail).toFixed(0)} دقيقة` });
    }
    
    const visitSuccessRate = visits.length > 0 ? (visits.filter(v => v.successStatus.includes('ناجحة') || v.successStatus.includes('Successful')).length / visits.length * 100).toFixed(1) : '0';
    insights.push({ title: "العائد الميداني", type: "info", content: `نسبة نجاح الزيارات الميدانية ${visitSuccessRate}%`, metric: `${visitSuccessRate}%` });

    const spoofedVisits = visits.filter(v => v.distanceDiscrepancy > 5000).length;
    if (spoofedVisits > 0) {
        insights.push({ title: "دقة الموقع", type: "critical", content: `تم اكتشاف ${spoofedVisits} زيارة بفرق >5كم`, metric: `${spoofedVisits} تنبيه` });
    }

    return { list: insights, hourlyStats, totalDistance };
};

export const processData = (
    calls: CallRecord[], 
    visits: VisitRecord[], 
    orders: OrderRecord[] = [], 
    tracking: TrackingRecord[] = [], 
    targets: TargetRecord[] = [],
    startDate?: string, 
    endDate?: string,
    selectedUser: string = 'All Users',
    _quotations: QuotationRecord[] = []
) => {
    const allCalls = Array.isArray(calls) ? calls : [];
    const allVisits = Array.isArray(visits) ? visits : [];
    const allOrders = Array.isArray(orders) ? orders : [];
    const allTargets = Array.isArray(targets) ? targets : [];
    const trackingData = Array.isArray(tracking) ? tracking : [];
    
    // --- 2. EXTRACT USERS FOR FILTER ---
    const usersList = Array.from(new Set([
        ...allTargets.map(t => t.email.split('@')[0]),
    ])).filter(u => u && u.trim() !== '').sort((a,b) => a.localeCompare(b));

    // --- 3. FILTER DATA BY DATE RANGE ---
    // Parse dates as UTC to match database timestamps properly
    const parseUtcDate = (dateStr: string): Date => {
      if (!dateStr) return new Date('2000-01-01T00:00:00.000Z');
      const [year, month, day] = dateStr.split('-').map(Number);
      // Create UTC date at midnight
      return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    };
    
    const start = startDate ? parseUtcDate(startDate) : new Date('2000-01-01T00:00:00.000Z');
    const end = endDate ? parseUtcDate(endDate) : new Date('2030-01-01T00:00:00.000Z');
    // Set end to end of day in UTC
    end.setUTCHours(23, 59, 59, 999);
    
    const isUserMatch = (email: string) => selectedUser === 'All Users' || email.toLowerCase().trim() === selectedUser.toLowerCase().trim();
    const isInDateRange = (timestamp: Date | string) => {
      // Normalize timestamp to Date
      let ts: Date;
      if (typeof timestamp === 'string') {
        ts = new Date(timestamp);
      } else if (timestamp instanceof Date) {
        ts = timestamp;
      } else {
        return false;
      }
      
      // Convert to UTC date-only for comparison
      const tsDateUtc = new Date(Date.UTC(ts.getUTCFullYear(), ts.getUTCMonth(), ts.getUTCDate(), 0, 0, 0, 0));
      
      return tsDateUtc >= start && tsDateUtc <= end;
    };

    // Filter all data by date range
    const filteredCalls = allCalls.filter(c => isInDateRange(c.timestamp));
    const filteredVisits = allVisits.filter(v => isInDateRange(v.timestamp));
    const filteredOrders = allOrders.filter(o => isInDateRange(o.timestamp));

    // --- 4. CALCULATE STATS ON FILTERED DATA (OPTIMIZED) ---
    // Single pass through calls to calculate multiple metrics
    const callOutcomeCounts: Record<string, number> = {};
    const customerFreqMap: Record<string, CustomerInteraction> = {};
    const callsByDate: Record<string, { date: string, reached: number, noAnswer: number, fullDate: Date }> = {};
    
    filteredCalls.forEach(c => {
        // Track call outcomes
        const key = c.response || c.outcome;
        callOutcomeCounts[key] = (callOutcomeCounts[key] || 0) + 1;
        
        // Track customer frequency - avoid redundant date checks
        if (!customerFreqMap[c.customerId]) {
            customerFreqMap[c.customerId] = { 
                customerId: c.customerId, 
                count: 0, 
                lastContact: c.timestamp,
                outcomes: {}
            };
        }
        const customer = customerFreqMap[c.customerId];
        customer.count++;
        customer.outcomes[c.outcome] = (customer.outcomes[c.outcome] || 0) + 1;
        if (c.timestamp > customer.lastContact) customer.lastContact = c.timestamp;
        
        // Track calls by date - single check
        const d = c.timestamp.toLocaleDateString(); 
        if (!callsByDate[d]) callsByDate[d] = { date: d, reached: 0, noAnswer: 0, fullDate: c.timestamp };
        if (c.outcome === 'Reached') callsByDate[d].reached++;
        if (c.outcome === 'No Answer') callsByDate[d].noAnswer++;
    });
    
    const totalCallsCount = filteredCalls.length;
    const callOutcomeStats: CallOutcomeStat[] = Object.entries(callOutcomeCounts)
        .map(([name, count]) => ({
            name,
            count,
            percentage: totalCallsCount > 0 ? (count / totalCallsCount) * 100 : 0
        }))
        .sort((a, b) => b.count - a.count);

    const customerFrequency = Object.values(customerFreqMap).sort((a, b) => b.count - a.count);
    const callOutcomeTrends = Object.values(callsByDate).sort((a,b) => a.fullDate.getTime() - b.fullDate.getTime());

    // Time calculations - OPTIMIZED: Single pass with early termination
    const sortedVisits = [...filteredVisits].sort((a,b) => a.timestamp.getTime() - b.timestamp.getTime());
    let sumSuccessDuration = 0; let countSuccessDuration = 0;
    let sumFailDuration = 0; let countFailDuration = 0;
    let rushedVisitsCount = 0; let longVisitsCount = 0;

    // Single pass through visits - avoid redundant checks
    for (let i = 0; i < sortedVisits.length - 1; i++) {
        const current = sortedVisits[i];
        const next = sortedVisits[i+1];
        const currentDate = current.timestamp.getDate();
        const nextDate = next.timestamp.getDate();
        
        // Skip if different dates
        if (currentDate !== nextDate) continue;
        
        const diffMins = (next.timestamp.getTime() - current.timestamp.getTime()) / 1000 / 60;
        
        // Skip if duration out of bounds
        if (diffMins < 0 || diffMins >= 120) continue;
        
        current.calculatedDuration = diffMins;
        
        // Check success status once
        const isSuccessful = current.successStatus.includes('ناجحة') || current.successStatus.includes('Successful');
        
        if (isSuccessful) {
            sumSuccessDuration += diffMins;
            countSuccessDuration++;
        } else {
            sumFailDuration += diffMins;
            countFailDuration++;
        }
        
        // Track visit types
        if (diffMins < 15) rushedVisitsCount++;
        else if (diffMins > 45) longVisitsCount++;
    }

    const sortedCalls = [...filteredCalls].sort((a,b) => a.timestamp.getTime() - b.timestamp.getTime());
    let sumCallGap = 0; let countCallGap = 0;
    let rapidCallCount = 0; 
    
    // Single optimized pass through calls
    for (let i = 0; i < sortedCalls.length - 1; i++) {
        const current = sortedCalls[i];
        const next = sortedCalls[i+1];
        const currentDate = current.timestamp.getDate();
        const nextDate = next.timestamp.getDate();
        
        // Skip if different dates
        if (currentDate !== nextDate) continue;
        
        const diffMins = (next.timestamp.getTime() - current.timestamp.getTime()) / 1000 / 60;
        
        if (diffMins >= 60) continue;
        
        current.calculatedDuration = diffMins;
        sumCallGap += diffMins;
        countCallGap++;
        
        if (diffMins < 1) rapidCallCount++;
    }

    const timeStats: TimeStats = {
        avgVisitDurationSuccess: countSuccessDuration > 0 ? sumSuccessDuration / countSuccessDuration : 0,
        avgVisitDurationFail: countFailDuration > 0 ? sumFailDuration / countFailDuration : 0,
        avgCallGap: countCallGap > 0 ? sumCallGap / countCallGap : 0,
        rushedVisitsCount,
        longVisitsCount,
        avgIdleTime: 0 
    };

    // Calculate Workforce Stats with Targets
    const { dailyMetrics, overall: workforce } = calculateWorkforceStats(filteredCalls, filteredVisits, filteredOrders, allTargets, selectedUser);
    const orderStats = calculateOrderStats(filteredOrders);
    
    // --- CALCULATE MULTI-PERIOD AGENT STATS ---
    const multiPeriodStartDate = startDate ? new Date(startDate) : undefined;
    const multiPeriodEndDate = endDate ? new Date(endDate) : undefined;
    // Reduced logging for performance
    if (process.env.NODE_ENV === 'development') {
        console.log('[processData] Computing multi-period stats...');
    }
    const agentMultiPeriodStats = calculateMultiPeriodStats(allTargets, filteredCalls, filteredVisits, filteredOrders, multiPeriodStartDate, multiPeriodEndDate);
    const salesTeamPerformance = processSalesTeamPerformance(allTargets, filteredCalls, filteredVisits, filteredOrders);
    
    const totalIdle = dailyMetrics.reduce((sum, d) => sum + d.idleTimeMinutes, 0);
    timeStats.avgIdleTime = dailyMetrics.length ? totalIdle / dailyMetrics.length : 0;

    const missingLocationCount = filteredVisits.filter(v => !v.locationStamp).length;
    
    // OPTIMIZED: Single pass for visit success stats
    const visitSuccessStats = { rate: 0, trend: 0 };
    if (filteredVisits.length > 0) {
        // Count successful visits in one pass
        let successCount = 0;
        filteredVisits.forEach(v => {
            if (v.successStatus.includes('ناجحة') || v.successStatus.includes('Successful')) {
                successCount++;
            }
        });
        visitSuccessStats.rate = (successCount / filteredVisits.length) * 100;
        
        // Calculate trend using midpoint
        const midPoint = sortedVisits[Math.floor(sortedVisits.length / 2)].timestamp;
        let recentSuccess = 0, recentTotal = 0;
        let oldSuccess = 0, oldTotal = 0;
        
        // Second optimized pass for trend
        filteredVisits.forEach(v => {
            const isSuccess = v.successStatus.includes('ناجحة') || v.successStatus.includes('Successful');
            if (v.timestamp >= midPoint) {
                recentTotal++;
                if (isSuccess) recentSuccess++;
            } else {
                oldTotal++;
                if (isSuccess) oldSuccess++;
            }
        });
        
        const recentRate = recentTotal > 0 ? (recentSuccess / recentTotal) * 100 : 0;
        const oldRate = oldTotal > 0 ? (oldSuccess / oldTotal) * 100 : 0;
        visitSuccessStats.trend = recentRate - oldRate;
    }

    const suspicious: SuspiciousActivity[] = [];
    
    // Single pass for suspicious activities - avoid repeated filtering
    filteredVisits.forEach(v => {
        if(v.distanceDiscrepancy > 5000) {
            suspicious.push({ 
                type: 'VISIT_LOCATION', 
                severity: 'MEDIUM', 
                description: `Location mismatch ${v.distanceDiscrepancy.toFixed(0)}m`, 
                recordReference: v, 
                timestamp: v.timestamp 
            });
        }
    });

    const insightStartTime = Date.now();
    const { list: insights, hourlyStats, totalDistance } = generateSmartInsights(filteredCalls, filteredVisits, suspicious, trackingData, timeStats);
    const insightsDuration = Date.now() - insightStartTime;
    if (process.env.NODE_ENV === 'development' && insightsDuration > 100) {
        console.log(`[Performance] generateSmartInsights took ${insightsDuration}ms`);
    }
    
    const trends = generateTrends(filteredCalls, filteredVisits, filteredOrders);
    const { mapPoints, mapRoutes, bounds } = normalizeMapData(filteredVisits, trackingData);
    const behavior = analyzeBehavior(filteredVisits);
    
    const summaryCards = generateSummaryCards(workforce, dailyMetrics, suspicious.length, orderStats);
    return { 
        calls: filteredCalls, 
        visits: filteredVisits,
        orders: filteredOrders,
        suspicious, 
        insights, 
        hourlyStats, 
        totalDistance, 
        timeStats, 
        trends, 
        mapPoints, 
        mapRoutes, 
        behavior,
        customerFrequency,
        callOutcomeTrends,
        rapidCallCount,
        missingLocationCount,
        visitSuccessStats,
        dailyMetrics,
        targetMetrics: allTargets.filter(t => selectedUser === 'All Users' || t.email.toLowerCase().trim() === selectedUser.toLowerCase().trim()),
        workforce,
        summaryCards,
        callOutcomeStats,
        usersList,
        orderStats,
        salesTeamPerformance,
        agentMultiPeriodStats
    };
};
