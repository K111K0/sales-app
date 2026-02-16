# KPI Metrics Data Flow Trace (Source → Render)

This document traces how call and visit KPIs flow from Supabase to the Performance Analytics UI, to help debug incorrect date-bucket metrics.

---

## 1. SOURCE: Supabase Tables

| Table | Key Columns | Fetch Location |
|-------|-------------|----------------|
| `calls_submit` | `id`, `created_at`, `user_id`, `call_status`, ... | `performanceAnalyticsService.ts` L179 |
| `visits` | `id`, `created_at`, `timestamp`, `user_id`, ... | `performanceAnalyticsService.ts` L184 |
| `targets` | `email`, `Name`, `target_calls`, `target_visits`, ... | `performanceAnalyticsService.ts` L158 |
| `profiles` | `id`, `email`, `full_name` | `performanceAnalyticsService.ts` L156 |
| `cs_cart_admin_users` | `id`, `cs_cart_user_id`, `email`, ... | `performanceAnalyticsService.ts` L164 |

**Important:** `calls_submit` does **not** have `user_email` in schema – only `user_id`. User resolution is done via `profiles.id` → `profiles.email`.

---

## 2. FETCH: `performanceAnalyticsService.fetchPerformanceAnalyticsData()`

**File:** `pages/admin/services/performanceAnalyticsService.ts`

- Fetches **all rows** from each table (no date filter at DB level)
- For calls: `fetchAllRows('calls_submit', 'id,created_at,user_id,call_status,...')`
- Normalizes via `normalizeAnalyticsData()` from `analyticsNormalizer.ts`

---

## 3. NORMALIZE: `analyticsNormalizer.normalizeAnalyticsData()`

**File:** `pages/admin/services/analyticsNormalizer.ts`

### Calls (L150–167)
- `adminUser` = `resolveEmail(row.user_email, row.user_id, lookups)`  
  - `user_email` is not selected for `calls_submit` → typically `undefined`  
  - Uses `user_id` → `emailByProfileId.get(user_id)` → profile email (full email)
- `timestamp` = `toDate(row.created_at)` – uses `created_at` for calls

### Visits (L169–198)
- `assignee` = `resolveEmail(row.user_email, row.user_id, lookups)`
- `timestamp` = `toDate(row.timestamp)` or fallback `toDate(row.created_at)`

### `resolveEmail` (L65–91)
Returns full email from: profile id, cs_cart id, or `emailByAlias` (alias → full email). Otherwise returns `unknown:{id}`.

---

## 4. COMPONENT: `PerformanceAnalytics.tsx`

**File:** `pages/admin/components/PerformanceAnalytics.tsx`

### 4a. Initial fetch (L299–334)
- Calls `fetchPerformanceAnalyticsData()` once on mount
- Stores raw result in `rawData` (callsData, visitsData, ordersData, targetsData)

### 4b. Reprocess on filter change (L336–353)
- Calls `processData(rawData, ..., dateRange.start, dateRange.end, selectedUser)`
- Uses `utils/analyticsProcessor.processData()` (not `../utils` – different path; verify import)

---

## 5. PROCESS: `analyticsProcessor.processData()`

**File:** `utils/analyticsProcessor.ts`

### 5a. Date filtering (L629–644)
```javascript
const start = parseUtcDate(startDate);  // e.g. 2026-02-01 00:00 UTC
const end = parseUtcDate(endDate); end.setUTCHours(23,59,59,999);

filteredCalls = allCalls.filter(c => isInDateRange(c.timestamp));
// isInDateRange: tsDateUtc >= start && tsDateUtc <= end
```

### 5b. Multi-period stats (L993–998)
```javascript
const agentMultiPeriodStats = calculateMultiPeriodStats(
  allTargets,
  filteredCalls,  // ← only calls in selected date range
  filteredVisits,
  filteredOrders,
  multiPeriodStartDate,
  multiPeriodEndDate
);
```

---

## 6. DATE BUCKETING: `analyticsProcessor.calculateMultiPeriodStats()`

**File:** `utils/analyticsProcessor.ts` L97–256

### Date boundaries (UTC)
- `actualToday` = UTC midnight of today
- `actualYesterday` = UTC midnight of yesterday
- `actualLast6WorkingStart` = **local** midnight of 6 working days ago (Sun–Thu)

### Bug: mixed UTC vs local
`actualLast6WorkingStart` uses `getLast6WorkingDaysStartDate()`, which relies on local time via `setHours(0,0,0,0)` and `getDay()`, while other boundaries use UTC. This can cause off‑by‑one errors near midnight and timezone boundaries.

### `updateStat()` logic
For each call: `updateStat(c.adminUser, c.timestamp, 'calls', 1)`  
Agent key: `agentMap[normEmail]` – map is keyed by **full target email**.

- TODAY: `date >= actualToday`
- YESTERDAY: `date >= actualYesterday && date < actualToday`
- LAST6: `date >= actualLast6WorkingStart`
- MTD: `date >= monthToDateStart` (custom range start or 1st of month)

### Bug: agent matching
- `agentMap` is keyed by full email from targets.
- `c.adminUser` comes from profile resolution (full email).
- If profile email format differs from target email (e.g. different domain/casing), calls can be dropped silently.

---

## 7. RANGE STATS CACHE (Selected Period)

**File:** `PerformanceAnalytics.tsx` L384–447

When `isFiltered` (custom date range), “الفترة المختارة” uses `getRangeStatsForAgent(agent)` instead of `agent.monthToDate`.

### Building the cache
- Uses **rawData** (all calls/visits), not `data` (filtered).
- For each target email: filters calls where `cDateUtc >= startDateUtc && cDate <= endDate && cEmail === email`.
- `cEmail` = `normEmail(c.adminUser)`.
- Cache key = full target email (e.g. `m.abdallah@company.com`).

### Lookup
- `agent.email` from `calculateMultiPeriodStats` = local part (e.g. `m.abdallah`).
- `getRangeStatsForAgent` matches via `k.split('@')[0] === key` to map local part → full email → cache entry.

---

## 8. RENDER: Team Performance Tab

**File:** `PerformanceAnalytics.tsx` L520–725

### Per bucket source
| Bucket (Arabic) | Data source | Notes |
|-----------------|-------------|--------|
| اليوم (Today) | `agent.today.calls` | From `calculateMultiPeriodStats` |
| أمس (Yesterday) | `agent.yesterday.calls` | From `calculateMultiPeriodStats` |
| آخر 6 أيام (Last 6 Days) | `agent.last6WorkingDays.calls` | From `calculateMultiPeriodStats` |
| الفترة المختارة (Selected Period) | `getRangeStatsForAgent(agent).calls` | From `rangeStatsCache` when filtered |

### Targets
- Today / Yesterday: `dailyTargetCalls`
- Last 6 Days: `dailyTargetCalls * 6`
- Selected Period: `(monthlyTargets.calls / 22) * activeDays` (scaled by range)

---

## Known issues

1. **Selected Period vs Last 6 Days both showing 689**  
   Overlap in date logic: filtered data (e.g. Feb 1–14) plus `last6WorkingDays` (e.g. Feb 4–15) can count the same calls if most fall in the overlap.

2. **Yesterday/Today = 0**  
   - Correct if there are no calls on those days in the filtered set.  
   - Or: `actualToday`/`actualYesterday` use UTC while data might be stored/displayed in local time, causing misclassification.

3. **`actualLast6WorkingStart` in local time**  
   Inconsistent with UTC boundaries used for today/yesterday/MTD.

4. **Admin user vs target email mismatch**  
   If `c.adminUser` is not exactly a target email, those calls are not attributed to any agent.

---

## Fixes applied (2026-02-15)

1. **Unified date handling to UTC**  
   `getLast6WorkingDaysStartDate()` now uses UTC (`getUTCDate`, `getUTCDay`) instead of local time.

2. **Robust agent matching**  
   - In `calculateMultiPeriodStats`: added `emailToAgentKey` and `resolveAgentKey()` so `updateStat` matches both full email and local part.
   - In `rangeStatsCache`: added `isAgentMatch()` for calls/visits to match `adminUser`/`assignee` by full email or local part.

3. *(Consider)* **Clear separation of concepts**  
   - “Selected Period” = user-chosen range.  
   - “Last 6 Days” = rolling window from today.  
   Consider whether “Last 6 Days” should be relative to the selected range or to the current date, and implement accordingly.
