/**
 * Email Templates for User Authentication
 * These templates are used for Firebase email communications
 * Use %PLACEHOLDER% format for dynamic content
 */

/**
 * Email Verification Template (for new account signup)
 * Used when user creates a new account
 * Placeholders: %APP_NAME%, %EMAIL%, %VERIFICATION_LINK%
 */
export const emailVerificationTemplate = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
      direction: rtl;
      text-align: right;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 30px;
      text-align: center;
      color: white;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
      margin-bottom: 10px;
    }
    .header-text {
      font-size: 18px;
      opacity: 0.9;
    }
    .content {
      padding: 40px 30px;
      line-height: 1.8;
      color: #333;
    }
    .content p {
      margin-bottom: 20px;
      font-size: 15px;
    }
    .button-container {
      text-align: center;
      margin: 40px 0;
    }
    .button {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 16px 40px;
      border-radius: 8px;
      text-decoration: none;
      display: inline-block;
      font-weight: bold;
      font-size: 16px;
      transition: transform 0.3s, box-shadow 0.3s;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
    }
    .button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
    }
    .link-text {
      color: #667eea;
      word-break: break-all;
      font-size: 12px;
      margin-top: 15px;
      padding: 10px;
      background-color: #f8f9fa;
      border-radius: 6px;
      border-right: 3px solid #667eea;
    }
    .info-box {
      background-color: #f0f4ff;
      border-right: 4px solid #667eea;
      padding: 15px;
      border-radius: 6px;
      margin: 20px 0;
      font-size: 14px;
      color: #333;
    }
    .footer {
      background-color: #f8f9fa;
      border-top: 1px solid #e0e0e0;
      padding: 30px;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
    .footer-text {
      margin-bottom: 10px;
    }
    .copyright {
      color: #999;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">%APP_NAME%</div>
      <div class="header-text">تفعيل حسابك</div>
    </div>
    
    <div class="content">
      <p>مرحبًا،</p>
      <p>شكرًا لإنشاء حساب جديد لديك في <strong>%APP_NAME%</strong>.</p>
      <p>يُرجى التحقق من عنوان بريدك الإلكتروني بالنقر على الزر أدناه لتفعيل حسابك.</p>
      
      <div class="button-container">
        <a href="%VERIFICATION_LINK%" class="button">✓ تحقق من بريدك الإلكتروني</a>
        <div class="link-text">أو انسخ واللصق الرابط:<br/>%VERIFICATION_LINK%</div>
      </div>

      <div class="info-box">
        <p><strong>ملاحظة:</strong> رابط التحقق ساري المفعول لمدة 24 ساعة.</p>
      </div>

      <p>إذا لم تقم بإنشاء هذا الحساب، يمكنك تجاهُل هذه الرسالة الإلكترونية.</p>
    </div>

    <div class="footer">
      <div class="footer-text">شكرًا،<br><strong>فريق %APP_NAME%</strong></div>
      <div class="copyright">© ${new Date().getFullYear()} جميع الحقوق محفوظة</div>
    </div>
  </div>
</body>
</html>
`;

/**
 * Password Reset Template
 * Used when user requests password reset
 * Placeholders: %APP_NAME%, %EMAIL%, %RESET_LINK%
 */
export const passwordResetTemplate = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
      direction: rtl;
      text-align: right;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
    }
    .header {
      background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
      padding: 40px 30px;
      text-align: center;
      color: white;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
      margin-bottom: 10px;
    }
    .header-text {
      font-size: 18px;
      opacity: 0.9;
    }
    .content {
      padding: 40px 30px;
      line-height: 1.8;
      color: #333;
    }
    .content p {
      margin-bottom: 20px;
      font-size: 15px;
    }
    .button-container {
      text-align: center;
      margin: 40px 0;
    }
    .button {
      background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
      color: white;
      padding: 16px 40px;
      border-radius: 8px;
      text-decoration: none;
      display: inline-block;
      font-weight: bold;
      font-size: 16px;
      transition: transform 0.3s, box-shadow 0.3s;
      box-shadow: 0 4px 15px rgba(220, 53, 69, 0.4);
    }
    .button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(220, 53, 69, 0.6);
    }
    .link-text {
      color: #dc3545;
      word-break: break-all;
      font-size: 12px;
      margin-top: 15px;
      padding: 10px;
      background-color: #fff5f5;
      border-radius: 6px;
      border-right: 3px solid #dc3545;
    }
    .warning {
      background-color: #fff3cd;
      border-right: 4px solid #ffc107;
      padding: 15px;
      border-radius: 6px;
      margin: 20px 0;
      color: #856404;
      font-size: 14px;
    }
    .info-box {
      background-color: #f0f4ff;
      border-right: 4px solid #667eea;
      padding: 15px;
      border-radius: 6px;
      margin: 20px 0;
      font-size: 14px;
      color: #333;
    }
    .footer {
      background-color: #f8f9fa;
      border-top: 1px solid #e0e0e0;
      padding: 30px;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
    .footer-text {
      margin-bottom: 10px;
    }
    .copyright {
      color: #999;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">%APP_NAME%</div>
      <div class="header-text">إعادة تعيين كلمة المرور</div>
    </div>
    
    <div class="content">
      <p>مرحبًا،</p>
      <p>يُرجى اتّباع الرابط التالي لإعادة ضبط كلمة مرور حسابك في <strong>%APP_NAME%</strong>.</p>
      
      <div class="button-container">
        <a href="%RESET_LINK%" class="button">🔐 إعادة تعيين كلمة المرور</a>
        <div class="link-text">أو انسخ واللصق الرابط:<br/>%RESET_LINK%</div>
      </div>

      <div class="warning">
        <p><strong>⚠️ تنبيه أمان:</strong> إذا لم تطلب إعادة تعيين كلمة المرور، يُرجى تجاهُل هذه الرسالة الإلكترونية أو تغيير كلمة المرور الخاصة بك على الفور.</p>
      </div>

      <div class="info-box">
        <p><strong>ملاحظة:</strong> رابط إعادة التعيين ساري المفعول لمدة ساعة واحدة (1 ساعة) فقط.</p>
      </div>
    </div>

    <div class="footer">
      <div class="footer-text">شكرًا،<br><strong>فريق %APP_NAME%</strong></div>
      <div class="copyright">© ${new Date().getFullYear()} جميع الحقوق محفوظة</div>
    </div>
  </div>
</body>
</html>
`;

/**
 * Welcome Email Template
 * Sent after successful account creation and email verification
 * Placeholders: %APP_NAME%, %USER_NAME%, %LOGIN_URL%
 */
export const welcomeTemplate = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
      direction: rtl;
      text-align: right;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
    }
    .header {
      background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
      padding: 40px 30px;
      text-align: center;
      color: white;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
      margin-bottom: 10px;
    }
    .header-text {
      font-size: 18px;
      opacity: 0.9;
    }
    .content {
      padding: 40px 30px;
      line-height: 1.8;
      color: #333;
    }
    .content p {
      margin-bottom: 20px;
      font-size: 15px;
    }
    .button-container {
      text-align: center;
      margin: 40px 0;
    }
    .button {
      background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
      color: white;
      padding: 16px 40px;
      border-radius: 8px;
      text-decoration: none;
      display: inline-block;
      font-weight: bold;
      font-size: 16px;
      transition: transform 0.3s, box-shadow 0.3s;
      box-shadow: 0 4px 15px rgba(40, 167, 69, 0.4);
    }
    .button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(40, 167, 69, 0.6);
    }
    .features {
      background-color: #f8f9fa;
      border-right: 4px solid #28a745;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
    }
    .features h4 {
      color: #28a745;
      margin-bottom: 15px;
      font-size: 15px;
    }
    .features ul {
      list-style: none;
      padding: 0;
    }
    .features li {
      padding: 8px 0;
      padding-right: 25px;
      position: relative;
      font-size: 14px;
      color: #333;
    }
    .features li:before {
      content: "✓";
      position: absolute;
      right: 0;
      color: #28a745;
      font-weight: bold;
    }
    .footer {
      background-color: #f8f9fa;
      border-top: 1px solid #e0e0e0;
      padding: 30px;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
    .footer-text {
      margin-bottom: 10px;
    }
    .copyright {
      color: #999;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">%APP_NAME%</div>
      <div class="header-text">أهلاً وسهلاً بك!</div>
    </div>
    
    <div class="content">
      <p>مرحبًا <strong>%USER_NAME%</strong>،</p>
      <p>شكرًا لانضمامك إلى <strong>%APP_NAME%</strong>. حسابك قد تم تفعيله بنجاح! ✓</p>
      <p>أنت الآن جاهز للبدء في استخدام جميع الميزات المتاحة.</p>

      <div class="features">
        <h4>ما يمكنك القيام به الآن:</h4>
        <ul>
          <li>إدارة بيانات العملاء والفرص البيعية</li>
          <li>تتبع الأداء والتحليلات</li>
          <li>التعاون مع فريقك</li>
          <li>الوصول إلى التقارير والبيانات</li>
          <li>استخدام أدوات المبيعات المتقدمة</li>
        </ul>
      </div>

      <div class="button-container">
        <a href="%LOGIN_URL%" class="button">🚀 الدخول إلى حسابك</a>
      </div>

      <p>إذا كان لديك أي استفسارات أو احتجت إلى مساعدة، لا تتردد في التواصل معنا.</p>
    </div>

    <div class="footer">
      <div class="footer-text">شكرًا،<br><strong>فريق %APP_NAME%</strong></div>
      <div class="copyright">© ${new Date().getFullYear()} جميع الحقوق محفوظة</div>
    </div>
  </div>
</body>
</html>
`;

export default {
  emailVerificationTemplate,
  passwordResetTemplate,
  welcomeTemplate,
};
