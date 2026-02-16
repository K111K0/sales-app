# Audio Files for Sales Journey Tour

## Overview
هذا المجلد يحتوي على ملفات صوتية MP3 مسجلة مسبقاً للجولة التعريفية في التطبيق. لا يحتاج المشروع إلى Gemini AI API - التطبيق سيشغل الملفات الصوتية المحلية مباشرة.

## Required Audio Files

قم بإضافة ملفات MP3 بالأسماء التالية في هذا المجلد:

### Group 1: Visits (الزيارات)
- `g1-customers-page.mp3` - مقدمة صفحة العملاء
- `g1-customer-card.mp3` - شرح بطاقة العميل
- `g1-checkin-button.mp3` - شرح زر تسجيل الزيارة
- `g1-start-visit.mp3` - شرح بدء الزيارة والعداد
- `g1-checkout.mp3` - شرح تسجيل الخروج من الزيارة
- `g1-selections.mp3` - شرح اختيار نتائج الزيارة
- `g1-photo-capture.mp3` - شرح التقاط الصورة
- `g1-saved-to-visits.mp3` - شرح حفظ الزيارة

### Group 2: Calls (المكالمات)
- `g2-call-button.mp3` - مقدمة المكالمات
- `g2-call-alert-modal.mp3` - شرح تنبيه المكالمة النشطة
- `g2-start-call.mp3` - شرح بدء المكالمة
- `g2-call-selections.mp3` - شرح نتائج المكالمة
- `g2-save-call.mp3` - شرح حفظ المكالمة
- `g2-saved-to-visits.mp3` - شرح ظهور المكالمة في النشاط

### Group 3: Routes (المسارات)
- `g3-create-routes.mp3` - شرح إنشاء المسارات
- `g3-route-description.mp3` - شرح وصف المسار

### Group 4: Filters (الفلترة)
- `g4-targeted-customers.mp3` - شرح العملاء المستهدفين
- `g4-nearby-customers.mp3` - شرح العملاء القريبين

### Final
- `journey-finish.mp3` - رسالة الختام

## Specifications

✅ **الصيغة:** MP3  
✅ **جودة الصوت:** 64kbps - 128kbps كافية للصوت البشري  
✅ **Sample Rate:** 48kHz أو 44.1kHz  
✅ **القنوات:** Mono أو Stereo  
✅ **حجم الملف:** يفضل 300KB - 500KB لكل ملف  

## Tools for Recording & Compression

### Windows
- **Audacity** (مجاني) - https://www.audacityweb.org/download/
- **FFmpeg** (مجاني لسطر الأوامر) - لتحويل وضغط الملفات

### Mac/Linux
```bash
# تحويل WAV إلى MP3 مع ضغط
ffmpeg -i input.wav -b:a 96k output.mp3

# قص الصوت وإزالة الصمت
ffmpeg -i input.mp3 -af "silenceremove=1:0.1:0.1" output.mp3
```

### Online Tools
- **Kapwing** - الضغط والتحويل عبر الإنترنت
- **Online Audio Converter** - تحويل صيغ صوتية

## Testing

بعد إضافة الملفات الصوتية:

1. افتح التطبيق وانتقل لأي صفحة
2. اضغط زر **"ابدأ جولة رحلة المستخدم بالصوت"**
3. تحقق من أن الصوت يشغل للخطوات دون تأخير
4. إذا لم يسمع الصوت:
   - تحقق من أن الملف موجود (اسم الملف يطابق تماماً)
   - تحقق من أن المتصفح يسمح بتشغيل الصوت
   - افتح Developer Tools (F12) وتحقق من الأخطاء في Console

## Console Debug Info

إذا أردت متابعة الملفات المحملة:

```javascript
// في Browser Console
// سيظهر رسالة عند محاولة تحميل كل ملف صوتي
[Tour] Failed to load audio: /audio/g1-customers-page.mp3
```

## Tips

🎙️ **جودة التسجيل:**
- استخدم ميكروفون جيد
- سجل في مكان هادئ
- تجنب الضوئيات (plosives) بالقرب من الميكروفون

🔊 **التوازن:**
- جميع الملفات يجب أن تكون بنفس مستوى الصوت تقريباً (Normalize)
- استخدم Compressor لجعل الصوت متساوياً

⏱️ **المدة:**
- الملفات القصيرة (3-10 ثوانٍ) تعمل بشكل أفضل
- التطبيق سينتقل للخطوة التالية بعد انتهاء الصوت + 600 ميلي ثانية

## Fallback Behavior

إذا لم يتم العثور على ملف صوتي:
- سيظهر عنوان البرنامج الخطوة وشرحها فقط
- بعد 4 ثوانٍ، سينتقل التطبيق تلقائياً للخطوة التالية
- لن تتوقف الجولة بسبب ملف صوت ناقص

## Support

للمزيد من التفاصيل حول الجولة، راجع:
- `components/SalesJourneyTour.tsx` - كود الجولة الرئيسي
- الملف استخدم `playLocalAudio()` لتشغيل الملفات من المجلد `public/audio/`
