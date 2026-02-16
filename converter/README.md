# CSV Converter: Analyzer → Dhyafatech Management

Converts Google Sheets CSV exports from the Sales Analyzer to Dhyafatech Management's database schema.

## What It Does

Takes analyzer CSV files (in Arabic) and converts them to JSON format ready for Supabase import.

**Conversions:**
- ✅ Dates: `DD/MM/YYYY HH:MM:SS` → ISO format
- ✅ Coordinates: `lat,lng` strings → objects
- ✅ Arabic labels → English database values
- ✅ Status mappings: `ناجحة` → `successful`, etc.

## Installation

```bash
# Already included, requires Python 3.6+
# No external dependencies
```

## Usage

### Convert Visits
```bash
python converter.py visits.csv visits_output.json
```

### Convert Calls/CRM
```bash
python converter.py calls.csv calls_output.json
# or
python converter.py crm.csv calls_output.json
```

### Convert Orders
```bash
python converter.py orders.csv orders_output.json
# or
python converter.py forms.csv orders_output.json
```

### Convert Quotations
```bash
python converter.py quotations.csv quotations_output.json
```

### Convert Targets
```bash
python converter.py targets.csv targets_output.json
```

## Field Mappings

### Visits CSV → visits_output.json

| Analyzer Field | CSV Column (EN) | CSV Column (AR) | Output Field | Type |
|---|---|---|---|---|
| Date/Time | Timestamp | التاريخ | timestamp | ISO string |
| Sales Rep | Assignee | المندوب | assignee | string |
| Customer Name | Customer | العميل | customer | string |
| Customer Phone | Phone Number | الهاتف | phone_number | string |
| Notes | Notes | الملاحظات | notes | string |
| Customer Location | Customer Location | موقع العميل | customer_lat, customer_lng | float |
| Device Location | Location Stamp | موقع الجهاز | location_lat, location_lng | float |
| Visit Result | Success Status | حالة النجاح | success_status | `successful`, `unsuccessful`, `pending` |
| Result Details | Result | النتيجة | result | string |
| Next Step | Next Action | الإجراء التالي | next_action | string |

### Calls CSV → calls_output.json

| Analyzer Field | CSV Column (EN) | CSV Column (AR) | Output Field | Type |
|---|---|---|---|---|
| Date/Time | Timestamp | التاريخ | timestamp | ISO string |
| Ticket | Ticket ID | معرف التذكرة | ticket_id | string |
| Customer | Customer ID | معرف العميل | customer_id | string |
| Rep | Admin User | المستخدم | admin_user | string |
| Reason | Reason | السبب | reason | string |
| Response | Response | الرد | response | string |
| Call Result | Outcome | النتيجة | outcome | `reached`, `not_reachable`, `busy` |
| Next Step | Next Action | الإجراء التالي | next_action | string |
| Notes | Comment | تعليق | comment | string |
| Duration (secs) | Calculated Duration | المدة المحسوبة | calculated_duration | integer |

### Orders CSV → orders_output.json

| Analyzer Field | CSV Column (EN) | CSV Column (AR) | Output Field | Type |
|---|---|---|---|---|
| Order ID | Order ID | معرف الطلب | order_id | string |
| Date | Timestamp | التاريخ | timestamp | ISO string |
| Customer | Customer Name | اسم العميل | customer_name | string |
| Email | Email | البريد الإلكتروني | email | string |
| Amount | Total | الإجمالي | total | float |
| Status | Status | الحالة | status | string |
| Created By | Issuer | المصدر | issuer | string |
| Company | Company | الشركة | company | string |

### Quotations CSV → quotations_output.json

| Analyzer Field | CSV Column (EN) | CSV Column (AR) | Output Field | Type |
|---|---|---|---|---|
| Date | Timestamp | التاريخ | timestamp | ISO string |
| Sales Rep | User | المستخدم | user_email | string |
| Customer | Customer | العميل | customer_name | string |
| Amount | Amount | المبلغ | amount | float |
| Status | Status | الحالة | status | string |

### Targets CSV → targets_output.json

| Analyzer Field | CSV Column (EN) | CSV Column (AR) | Output Field | Type |
|---|---|---|---|---|
| Email | Email | البريد الإلكتروني | email | string |
| Role | User Role | دور المستخدم | user_role | string |
| Visit Target | Target Visits | هدف الزيارات | target_visits | integer |
| Call Target | Target Calls | هدف المكالمات | target_calls | integer |
| Reachability Target | Target Reachability | هدف الوصول | target_reachability | integer |
| Revenue Target | Target GMV | هدف الإيرادات | target_gmv | float |
| Quotation Target | Target Quotations | هدف العروض | target_quotations | integer |
| Name | User Name | اسم المستخدم | user_name | string |

## Status Mappings

### Visit Status (success_status)

| Arabic | English | Database Value |
|---|---|---|
| ناجحة | Successful | `successful` |
| غير ناجحة | Unsuccessful | `unsuccessful` |
| قيد الانتظار | Pending | `pending` |

### Call Outcome (outcome)

| Arabic | English | Database Value |
|---|---|---|
| تم التواصل | Reached | `reached` |
| لم يتم التواصل | No Answer | `not_reachable` |
| مشغول | Busy | `busy` |

### Customer Class

| Arabic | English | Database Value |
|---|---|---|
| أ | A | `A` |
| ب | B | `B` |
| ج | C | `C` |
| د | D | `D` |
| هـ | E | `E` |

## Output Format

Each JSON file contains an array of objects:

```json
[
  {
    "timestamp": "2024-01-15T10:30:00",
    "assignee": "أحمد محمد",
    "customer": "شركة الخليج",
    "phone_number": "+966501234567",
    "notes": "عميل مهتم بالمنتج",
    "customer_lat": 24.7136,
    "customer_lng": 46.6753,
    "location_lat": 24.7140,
    "location_lng": 46.6755,
    "success_status": "successful",
    "result": "تم إنشاء طلب",
    "next_action": "متابعة التسليم",
    "raw_timestamp": "15/01/2024 10:30:00"
  }
]
```

## Import to Supabase

After conversion, use the output JSON to populate Supabase tables:

1. **Using SQL Editor:**
```sql
-- Login to Supabase Console
-- Navigate to: SQL Editor
-- Run COPY command (if CSV format) or INSERT statements
```

2. **Using Python/Node script:**
```python
import json
import subprocess

# Read converted JSON
with open('visits_output.json') as f:
    records = json.load(f)

# Insert to Supabase
for record in records:
    # Use supabase-py or similar client
    pass
```

3. **Using pg_restore (for database dump):**
```bash
# Export JSON to CSV first
python -c "import json, csv; ..."
```

## Troubleshooting

### "Could not parse date"
- Check date format in CSV
- Supported: `DD/MM/YYYY HH:MM:SS`, `YYYY-MM-DD HH:MM:SS`

### "Unknown file type"
- Filename should contain: `visit`, `call`, `crm`, `order`, `form`, `quotation`, or `target`

### "FileNotFoundError"
- Check CSV file exists in current directory
- Verify filename spelling

## Advanced Usage

### Batch Convert All Files
```bash
# Convert all CSVs in current directory
for file in *.csv; do
  python converter.py "$file" "${file%.csv}.json"
done
```

### With Custom Mappings
Edit `converter.py` to customize:
- `VISIT_STATUS_MAP`
- `CALL_OUTCOME_MAP`
- `CUSTOMER_CLASS_MAP`

Then run converter again.

## Notes

- ✅ Handles both English and Arabic column names
- ✅ Skips empty rows
- ✅ Provides warnings for unparseable data
- ✅ Creates valid JSON ready for import
- ⚠️ Always test in development Supabase before production

