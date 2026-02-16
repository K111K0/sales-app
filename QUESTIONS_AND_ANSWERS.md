# Questions & Answers

---

## Q1: How many tables in your Supabase public scheme?

**A:** 26 tables (VALIDATED after CHALLENGING and FINDING missing 3).

**Full verified list:**
1. analytics_quotations
2. audit_logs
3. bnpl_branches
4. bnpl_customer_actions
5. bnpl_customers
6. bnpl_documents
7. bnpl_orders
8. bnpl_system_events
9. bnpl_transactions
10. calls_submit
11. cs_cart_admin_users
12. cs_carts
13. cscart_customers
14. cscart_orders
15. **cscart_orders_audit** ← MISSING from live tests
16. cscart_products
17. cscart_vendors_full
18. customers_import
19. **idle_order_comments** ← MISSING from live tests
20. location_tracking
21. notifications
22. profiles
23. **realtime_messages** ← MISSING from live tests
24. targets
25. users
26. visits

**Finding methodology:** 
- Initial enumeration: 23/26 found via SERVICE_ROLE_KEY queries
- Discovered: Generated TypeScript types file `supabase/supabase (1).ts` lists schemas
- Challenge result: 3 tables exist in types but either RLS-blocked or hidden: `cscart_orders_audit`, `idle_order_comments`, `realtime_messages`

**Critical lesson:** Query live → Compare to dashboard → When mismatch, DIG DEEPER. Find the gap.

---

## Q2: How to make validation/challenge learning persistent across all future work?

**A:** See [VALIDATION_AND_CHALLENGE_FRAMEWORK.md](VALIDATION_AND_CHALLENGE_FRAMEWORK.md)

**Key practices:**
1. Before ANY answer: Claim? → Validate? → Compare? → Gap? → Report?
2. Every claim = minimum 2-source validation
3. Mismatch found = investigation required, not ignored
4. Always ask: "What am I not seeing?"
5. Reference this framework before complex tasks

---

## Q3: How to get the correct user_name (the agent)?

**A:** Join `visits` + `profiles` on user_id.

**Why:** visits table has `user_id` but NO `user_name` column. Must lookup from profiles.

**Method 1 (SQL):**
```sql
SELECT v.*, p.full_name as user_name 
FROM visits v
JOIN profiles p ON v.user_id = p.id
WHERE v.id = $1
```

**Method 2 (Async code):**
```typescript
const visit = await api.fetchVisit(visitId);
const profile = await supabase
  .from('profiles')
  .select('full_name')
  .eq('id', visit.performedById)
  .single();
const agentName = profile.data?.full_name || 'Unknown';
```

**Current gap:** visits don't store user_name directly. Every agent lookup requires JOIN or extra query.

**Better fix:** Add user_name to visits.Insert in toVisitInsert(), or create a VIEW that joins automatically.

---

