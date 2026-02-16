#!/usr/bin/env python3
"""
CSV Converter: Analyzer Format → Dhyafatech Management Schema
Converts Google Sheets CSV export to Supabase-ready JSON

Usage:
  python converter.py visits.csv visits_output.json
  python converter.py calls.csv calls_output.json
"""

import csv
import json
import sys
from datetime import datetime
from typing import Dict, List, Any, Optional

class CSVConverter:
    """Convert analyzer CSV format to DhyafaTech Managementschema"""
    
    # Arabic status mappings
    VISIT_STATUS_MAP = {
      'ناجحة': 'successful',
      'successful': 'successful',
      'Successful': 'successful',
      'غير ناجحة': 'unsuccessful',
      'unsuccessful': 'unsuccessful',
      'Unsuccessful': 'unsuccessful',
      'قيد الانتظار': 'pending',
      'pending': 'pending',
      'Pending': 'pending',
    }
    
    CALL_OUTCOME_MAP = {
      'تم التواصل': 'reached',
      'Reached': 'reached',
      'reached': 'reached',
      'لم يتم التواصل': 'not_reachable',
      'No Answer': 'not_reachable',
      'not_reachable': 'not_reachable',
      'مشغول': 'busy',
      'Busy': 'busy',
      'busy': 'busy',
    }
    
    CUSTOMER_CLASS_MAP = {
      'أ': 'A',
      'A': 'A',
      'ب': 'B',
      'B': 'B',
      'ج': 'C',
      'C': 'C',
      'د': 'D',
      'D': 'D',
      'هـ': 'E',
      'E': 'E',
    }
    
    @staticmethod
    def parse_date(date_str: str) -> Optional[str]:
        """Parse various date formats to ISO string"""
        if not date_str or date_str.strip() == '':
            return None
        
        date_str = date_str.strip()
        formats = [
          '%d/%m/%Y %H:%M:%S',
          '%d/%m/%Y %H:%M',
          '%d/%m/%Y',
          '%Y-%m-%d %H:%M:%S',
          '%Y-%m-%d %H:%M',
          '%Y-%m-%d',
          '%m/%d/%Y %H:%M:%S',
        ]
        
        for fmt in formats:
            try:
                dt = datetime.strptime(date_str, fmt)
                return dt.isoformat()
            except ValueError:
                continue
        
        print(f"Warning: Could not parse date '{date_str}'", file=sys.stderr)
        return None
    
    @staticmethod
    def parse_coordinates(coord_str: str) -> Optional[Dict[str, float]]:
        """Parse coordinates from string like '24.123,54.456'"""
        if not coord_str or coord_str.strip() == '':
            return None
        
        try:
            parts = coord_str.split(',')
            if len(parts) == 2:
                return {
                  'lat': float(parts[0].strip()),
                  'lng': float(parts[1].strip())
                }
        except (ValueError, IndexError):
            pass
        
        return None
    
    @staticmethod
    def convert_visits(csv_file: str) -> List[Dict[str, Any]]:
        """Convert Visits CSV to DhyafaTech Managementschema"""
        records = []
        
        with open(csv_file, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            
            for row in reader:
                # Skip empty rows
                if not any(row.values()):
                    continue
                
                # Parse coordinates
                customer_loc = CSVConverter.parse_coordinates(
                    row.get('Customer Location') or row.get('موقع العميل') or ''
                )
                location_stamp = CSVConverter.parse_coordinates(
                    row.get('Location Stamp') or row.get('موقع الجهاز') or ''
                )
                
                record = {
                  'timestamp': CSVConverter.parse_date(
                        row.get('Timestamp') or row.get('التاريخ') or ''
                    ),
                  'assignee': row.get('Assignee') or row.get('المندوب') or '',
                  'customer': row.get('Customer') or row.get('العميل') or '',
                  'phone_number': row.get('Phone Number') or row.get('الهاتف') or '',
                  'notes': row.get('Notes') or row.get('الملاحظات') or '',
                  'customer_lat': customer_loc['lat'] if customer_loc else None,
                  'customer_lng': customer_loc['lng'] if customer_loc else None,
                  'location_lat': location_stamp['lat'] if location_stamp else None,
                  'location_lng': location_stamp['lng'] if location_stamp else None,
                  'success_status': CSVConverter.VISIT_STATUS_MAP.get(
                        row.get('Success Status') or row.get('حالة النجاح') or '',
                        row.get('Success Status') or row.get('حالة النجاح') or 'pending'
                    ),
                  'result': row.get('Result') or row.get('النتيجة') or '',
                  'next_action': row.get('Next Action') or row.get('الإجراء التالي') or '',
                  'raw_timestamp': row.get('Timestamp') or row.get('التاريخ') or '',
                }
                
                # Only add if has required fields
                if record['timestamp'] and record['assignee']:
                    records.append(record)
        
        return records
    
    @staticmethod
    def convert_calls(csv_file: str) -> List[Dict[str, Any]]:
        """Convert Calls/CRM CSV to DhyafaTech Managementschema"""
        records = []
        
        with open(csv_file, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            
            for row in reader:
                # Skip empty rows
                if not any(row.values()):
                    continue
                
                # Try to parse duration
                duration = None
                try:
                    duration_str = row.get('Calculated Duration') or row.get('المدة المحسوبة') or ''
                    if duration_str:
                        duration = int(float(duration_str))
                except ValueError:
                    pass
                
                record = {
                  'timestamp': CSVConverter.parse_date(
                        row.get('Timestamp') or row.get('التاريخ') or ''
                    ),
                  'ticket_id': row.get('Ticket ID') or row.get('معرف التذكرة') or '',
                  'customer_id': row.get('Customer ID') or row.get('معرف العميل') or '',
                  'admin_user': row.get('Admin User') or row.get('المستخدم') or '',
                  'reason': row.get('Reason') or row.get('السبب') or '',
                  'response': row.get('Response') or row.get('الرد') or '',
                  'outcome': CSVConverter.CALL_OUTCOME_MAP.get(
                        row.get('Outcome') or row.get('النتيجة') or '',
                        row.get('Outcome') or row.get('النتيجة') or 'not_reachable'
                    ),
                  'next_action': row.get('Next Action') or row.get('الإجراء التالي') or '',
                  'comment': row.get('Comment') or row.get('تعليق') or '',
                  'raw_timestamp': row.get('Timestamp') or row.get('التاريخ') or '',
                  'calculated_duration': duration,
                }
                
                # Only add if has required fields
                if record['timestamp'] and record['admin_user']:
                    records.append(record)
        
        return records
    
    @staticmethod
    def convert_orders(csv_file: str) -> List[Dict[str, Any]]:
        """Convert Orders/Forms CSV to DhyafaTech Managementschema"""
        records = []
        
        with open(csv_file, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            
            for row in reader:
                # Skip empty rows
                if not any(row.values()):
                    continue
                
                # Parse total
                total = 0
                try:
                    total_str = row.get('Total') or row.get('الإجمالي') or '0'
                    total = float(total_str)
                except ValueError:
                    pass
                
                record = {
                  'order_id': row.get('Order ID') or row.get('معرف الطلب') or '',
                  'timestamp': CSVConverter.parse_date(
                        row.get('Timestamp') or row.get('التاريخ') or ''
                    ),
                  'customer_name': row.get('Customer Name') or row.get('اسم العميل') or '',
                  'email': row.get('Email') or row.get('البريد الإلكتروني') or '',
                  'total': total,
                  'status': row.get('Status') or row.get('الحالة') or 'pending',
                  'issuer': row.get('Issuer') or row.get('المصدر') or '',
                  'company': row.get('Company') or row.get('الشركة') or '',
                }
                
                # Only add if has required fields
                if record['order_id'] and record['timestamp']:
                    records.append(record)
        
        return records
    
    @staticmethod
    def convert_quotations(csv_file: str) -> List[Dict[str, Any]]:
        """Convert Quotations CSV to DhyafaTech Managementschema"""
        records = []
        
        with open(csv_file, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            
            for row in reader:
                # Skip empty rows
                if not any(row.values()):
                    continue
                
                # Parse amount
                amount = 0
                try:
                    amount_str = row.get('Amount') or row.get('المبلغ') or '0'
                    amount = float(amount_str)
                except ValueError:
                    pass
                
                record = {
                  'timestamp': CSVConverter.parse_date(
                        row.get('Timestamp') or row.get('التاريخ') or ''
                    ),
                  'user_email': row.get('User') or row.get('المستخدم') or '',
                  'customer_name': row.get('Customer') or row.get('العميل') or '',
                  'amount': amount,
                  'status': row.get('Status') or row.get('الحالة') or 'pending',
                }
                
                # Only add if has required fields
                if record['timestamp'] and record['user_email']:
                    records.append(record)
        
        return records
    
    @staticmethod
    def convert_targets(csv_file: str) -> List[Dict[str, Any]]:
        """Convert Targets CSV to DhyafaTech Managementschema"""
        records = []
        
        with open(csv_file, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            
            for row in reader:
                # Skip empty rows
                if not any(row.values()):
                    continue
                
                # Parse numeric fields
                def parse_int(s):
                    try:
                        return int(float(s)) if s else 0
                    except ValueError:
                        return 0
                
                def parse_float(s):
                    try:
                        return float(s) if s else 0.0
                    except ValueError:
                        return 0.0
                
                record = {
                  'email': row.get('Email') or row.get('البريد الإلكتروني') or '',
                  'user_role': row.get('User Role') or row.get('دور المستخدم') or '',
                  'target_visits': parse_int(row.get('Target Visits') or row.get('هدف الزيارات')),
                  'target_calls': parse_int(row.get('Target Calls') or row.get('هدف المكالمات')),
                  'target_reachability': parse_int(row.get('Target Reachability') or row.get('هدف الوصول')),
                  'target_gmv': parse_float(row.get('Target GMV') or row.get('هدف الإيرادات')),
                  'target_quotations': parse_int(row.get('Target Quotations') or row.get('هدف العروض')),
                  'user_name': row.get('User Name') or row.get('اسم المستخدم') or '',
                }
                
                # Only add if has email
                if record['email']:
                    records.append(record)
        
        return records


def main():
    if len(sys.argv) < 3:
        print("Usage: python converter.py <input_csv> <output_json>")
        print("\nSupported types:")
        print("  - visits.csv")
        print("  - calls.csv (or crm.csv)")
        print("  - orders.csv (or forms.csv)")
        print("  - quotations.csv")
        print("  - targets.csv")
        sys.exit(1)
    
    input_file = sys.argv[1]
    output_file = sys.argv[2]
    
    # Determine file type from input filename
    file_type = input_file.lower().split('.')[0]
    
    try:
        converter = CSVConverter()
        
        if 'visit' in file_type:
            records = converter.convert_visits(input_file)
        elif 'call' in file_type or 'crm' in file_type:
            records = converter.convert_calls(input_file)
        elif 'order' in file_type or 'form' in file_type:
            records = converter.convert_orders(input_file)
        elif 'quotation' in file_type:
            records = converter.convert_quotations(input_file)
        elif 'target' in file_type:
            records = converter.convert_targets(input_file)
        else:
            print(f"Error: Unknown file type '{file_type}'")
            sys.exit(1)
        
        # Write output
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(records, f, ensure_ascii=False, indent=2)
        
        print(f"✅ Converted {len(records)} records")
        print(f"📁 Output: {output_file}")
        
    except FileNotFoundError:
        print(f"❌ Error: File not found '{input_file}'")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        sys.exit(1)


if __name__ == '__main__':
    main()
