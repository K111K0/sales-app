# Calls & Location Tracking Implementation

## Database Tables Created

### 1. targets Table
Stores user-specific performance targets and goals.

**Columns:**
- `id` (uuid) - Primary key
- `email` (text, unique) - User email/reference to users table
- `target_visits` (integer) - Number of visits to complete
- `target_calls` (integer) - Number of calls to make
- `target_reachability` (integer) - Target reachability percentage
- `target_gmv` (numeric) - Target Gross Merchandise Value
- `target_quotations` (integer) - Number of quotations to send
- `working_days` (integer) - Working days available
- `user_role` (text) - User role for tracking
- `created_at` (timestamp)
- `updated_at` (timestamp)

**Indexes:**
- `targets_email_idx` - For fast lookups by email

### 2. calls_submit Table
Records all phone calls made by sales representatives.

**Columns:**
- `id` (uuid) - Primary key
- `created_at` (timestamp) - When call was recorded
- `user_id` (uuid) - Reference to authenticated user
- `customer_id` (text) - Which customer was called
- `customer_name` (text) - Display name for record
- `call_status` (text) - Status: initiated, active, completed, not_reachable, busy, connected
- `call_duration_seconds` (integer) - How long the call lasted
- `call_notes` (text) - Notes about the call
- `next_action` (text) - Follow-up action to take
- `requires_urgent_action` (boolean) - Flag for priority follow-up

**Indexes:**
- `calls_submit_user_id_idx` - For user's call history
- `calls_submit_customer_id_idx` - For customer's call history

### 3. visits_submit Table
Records customer visit checkpoints (identical to visits table for backup/audit).

**Columns:**
- `id` (uuid) - Primary key
- `created_at` (timestamp)
- `user_id` (uuid) - Reference to authenticated user
- `customer_id` (text)
- `customer_name` (text)
- `decision_maker_status` (text)
- `interest_level` (text)
- `next_action` (text)
- `notes` (text)
- `photo_url` (text)
- `manager_phone_number` (text)
- `rejection_reason` (text)
- `lat` (double precision) - Latitude
- `lng` (double precision) - Longitude
- `requires_urgent_action` (boolean)
- `follow_up_scheduled` (timestamp)
- `duration_seconds` (bigint)

**Indexes:**
- `visits_submit_user_id_idx`
- `visits_submit_customer_id_idx`

### 4. location_tracking Table
Tracks real-time location of sales representatives.

**Columns:**
- `id` (uuid) - Primary key
- `created_at` (timestamp) - When location was recorded
- `user_id` (uuid) - Reference to authenticated user
- `lat` (double precision) - Latitude
- `lng` (double precision) - Longitude
- `accuracy` (double precision, optional) - GPS accuracy in meters
- `altitude` (double precision, optional) - Altitude/elevation
- `heading` (double precision, optional) - Direction (0-360 degrees)
- `speed` (double precision, optional) - Speed in m/s

**Indexes:**
- `location_tracking_user_id_idx` - For user's location history
- `location_tracking_created_at_idx` - For time-based queries

---

## New Calling Page

### Route
`/calls/:id` - Protected route for making/recording calls

### Features

#### Call Interface
- **Customer Information Display**
  - Customer name and phone number shown prominently
  - Back button to return to Customers list

- **Call Timer**
  - Displays call duration in MM:SS format
  - Starts when "Start Call" is clicked
  - Stops automatically when "End Call & Save" is clicked

- **Call Status Selection**
  - Three options: Not Reachable, Busy, Connected
  - Visual indication of selected status
  - Defaults to "initiated" until changed

#### Call Notes
- Text area for entering call discussion notes
- Max 2000+ characters (no limit set)

#### Next Action Selection
Dropdown with predefined actions:
- Schedule Follow-up
- Send Proposal
- Call Back Later
- Mark Inactive
- No Action Required

#### Action Buttons
- **Start Call** - Enables microphone, starts timer (when not on call)
- **End Call & Save** - Stops timer, submits data, redirects to customers (when on call)
- **Cancel** - Returns to customers list without saving

#### Success Confirmation
- Green banner appears when call is saved successfully
- Auto-redirects to customers list after 1.5 seconds

---

## API Functions

### `submitCall(callData)`
Submits a completed call record to the database.

**Parameters:**
```typescript
{
  customerId: string;
  customerName: string;
  callStatus: string;
  callDurationSeconds?: number;
  callNotes?: string;
  nextAction?: string;
  requiresUrgentAction?: boolean;
}
```

**Returns:** `{ success: true, data }` or throws error

### `trackLocation(lat, lng, additionalData?)`
Records user location with optional detailed positioning data.

**Parameters:**
- `lat` (number) - Latitude
- `lng` (number) - Longitude
- `additionalData` (optional):
  - `accuracy` - GPS accuracy
  - `altitude` - Elevation
  - `heading` - Direction
  - `speed` - Movement speed

**Returns:** `{ success: true, data }` or `{ success: false, error }`

### `fetchUserTargets()`
Retrieves the authenticated user's performance targets.

**Returns:**
```typescript
{
  id: uuid;
  email: string;
  target_visits: number;
  target_calls: number;
  target_reachability: number;
  target_gmv: number;
  target_quotations: number;
  working_days: number;
  user_role: string;
}
```
Or `null` if no targets found.

### `getDashboardStats()` - Updated
Now uses real targets from `targets` table instead of hardcoded data.

**Returns:**
```typescript
{
  totalVisits: number;
  targetCompletion: number;    // Percentage
  targetCount: number;          // User's target visit count
}
```

---

## Component Updates

### CustomerCard Component
**Changes:**
1. **Call Button** (First icon - Emerald green)
   - Navigates to `/calls/:id` when clicked
   - Opens the Calls page for that customer

2. **WhatsApp Button** (Second icon - Green)
   - Opens WhatsApp with customer's phone number
   - Extracts digits from phone number automatically

3. **Maps Button** (Third icon - Blue)
   - Opens Google Maps with customer coordinates
   - Uses `https://www.google.com/maps/search/?api=1&query=`

4. **CheckIn Button** (Fourth icon - Brand colored)
   - Unchanged - still navigates to `/checkin/:id`

---

## Integration with App

### New Route
Added `/calls/:id` route to `App.tsx` with ProtectedRoute wrapper:
```typescript
<Route
  path="/calls/:id"
  element={
    <ProtectedRoute>
      <Calls />
    </ProtectedRoute>
  }
/>
```

### User Flow
```
Customers Page
    ↓
[Click Call Icon on Customer Card]
    ↓
Calls Page (/calls/:id)
    ↓
[Start Call] → Timer Starts
    ↓
[Enter Notes & Next Action]
    ↓
[End Call & Save] → submitCall() → Database
    ↓
Success Message → Redirect to Customers
```

---

## Data Persistence

### Call Records
- Each call creates a record in `calls_submit` table
- Includes full timestamp, duration, notes, and next action
- Linked to user_id for individual performance tracking

### Location Tracking
- Can be called periodically (every 30-60 seconds during sales routes)
- Provides audit trail of representative movement
- Useful for route optimization and accountability

### Target Progress
- Dashboard calculates `targetCompletion` percentage
- Based on `total_visits_submitted` / `target_visits`
- Updates in real-time as calls and visits are recorded

---

## Files Created/Modified

### Created:
- `pages/Calls.tsx` - New calling page component

### Modified:
- `services/api.ts` - Added 4 new functions
- `App.tsx` - Added Calls route import and route
- `components/CustomerCard.tsx` - Updated button handler and styling

### Database Migrations Applied:
- `create_targets_table`
- `create_calls_submit_table`
- `create_visits_submit_table`
- `create_location_tracking_table`

---

## Usage Example

### Starting a Call
```typescript
// User navigates to /calls/cust-001
// Clicks "Start Call" → Timer starts, mic access requested
// Types notes: "Customer interested in quarterly pricing"
// Selects "Schedule Follow-up" as next action
// Clicks "End Call & Save"
// API submits: {
//   customerId: "cust-001",
//   customerName: "Hotel Al-Nakheel",
//   callStatus: "connected",
//   callDurationSeconds: 487,  // ~8 minutes
//   callNotes: "Customer interested in quarterly pricing",
//   nextAction: "schedule_follow_up",
//   requiresUrgentAction: false
// }
```

### Tracking Location
```typescript
// Every 60 seconds during sales activity:
api.trackLocation(24.7548649, 46.7063625, {
  accuracy: 10,      // Within 10 meters
  altitude: 600,     // 600 meters elevation
  speed: 5.2         // Moving at 5.2 m/s
});
```

---

## Next Steps (Optional)

1. **Real-time location polling** - Start automatic location tracking when on route
2. **Call analytics** - Dashboard showing call success rates and average duration
3. **Missed call handling** - Auto-create follow-up tasks for missed calls
4. **Call recording** - Integrate with Twilio or similar for actual call recording
5. **Contact sync** - Pull customer phone numbers from contacts instead of database
6. **SMS reminders** - Send follow-up reminders based on "next_action" field

---

## Security Notes

- All routes are protected with `ProtectedRoute` component
- Database operations tied to authenticated `user_id`
- Users can only see their own calls and location history
- Consider adding Row-Level Security policies to tables
- Location data is sensitive - implement proper access controls
