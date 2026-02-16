import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { Loader2, Lock, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import marketplaceLogo from '../assets/marketplace.png';

type ResetMode = 'VERIFY' | 'RESET' | 'SUCCESS' | 'ERROR';

const PasswordResetPage: React.FC = () => {
  const [mode, setMode] = useState<ResetMode>('VERIFY');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');

  // Extract reset code from URL
  const urlParams = new URLSearchParams(window.location.search);
  const resetCode = urlParams.get('oobCode');
  const actionMode = urlParams.get('mode'); // Should be 'resetPassword'

  useEffect(() => {
    // Supabase handles password reset through the recovery token in session
    // Check if we have a recovery session from the email reset link
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        // If session exists, we can proceed with password reset
        if (session) {
          setMode('RESET');
        } else {
          // No valid session for password reset
          setMode('ERROR');
          setError('رابط إعادة تعيين كلمة المرور غير صحيح أو انتهت صلاحيته');
        }
        setLoading(false);
      } catch (err: any) {
        console.error('Error checking session:', err);
        setMode('ERROR');
        setError('خطأ في التحقق من جلسة إعادة التعيين');
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!newPassword || !confirmPassword) {
        throw new Error('يُرجى ملء جميع الحقول');
      }

      if (newPassword !== confirmPassword) {
        throw new Error('كلمة المرور غير متطابقة');
      }

      if (newPassword.length < 6) {
        throw new Error('يجب أن تكون كلمة المرور 6 أحرف على الأقل');
      }

      // Update password using Supabase auth
      const { error } = await supabase.auth.updateUser({ password: newPassword });

      if (error) {
        throw error;
      }

      setMode('SUCCESS');
      setSuccessMessage('تم إعادة تعيين كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.');
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        window.location.href = '/';
      }, 3000);
    } catch (err: any) {
      console.error('Error resetting password:', err);
      let msg = 'حدث خطأ غير متوقع';
      
      if (err.message && !err.code) {
        msg = err.message;
      }
      
      setError(msg);
      setMode('ERROR');
      setLoading(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-125 h-125 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-150 h-150 rounded-full blur-[120px]" />
        
        <div className="glass-panel w-full max-w-112.5 p-8 rounded-3xl border border-white/50 shadow-2xl relative z-10 flex items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  // Error state - Invalid or expired link
  if (mode === 'ERROR') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-125 h-125 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-150 h-150 rounded-full blur-[120px]" />

        <div className="glass-panel w-full max-w-112.5 p-8 rounded-3xl border border-white/50 shadow-2xl relative z-10 animate-fadeIn">
          <div className="w-62 h-16 mx-auto mb-4">
            <img 
              src={marketplaceLogo}
              alt="ضيافتك logo" 
              className="w-full h-full object-contain"
            />
          </div>
          <div className="text-center mb-6">
            <p className="text-sm mt-1">خطأ في إعادة تعيين كلمة المرور</p>
          </div>

          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2 text-red-600 text-sm">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex flex-col items-center gap-3 text-sm">
            <p className="text-gray-600">يُرجى محاولة طلب رابط إعادة تعيين جديد</p>
            <a href="/" className="flex items-center gap-2 font-bold text-primary hover:text-primary/80 transition-colors">
              العودة إلى الصفحة الرئيسية
              <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  if (mode === 'SUCCESS') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-125 h-125 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-150 h-150 rounded-full blur-[120px]" />

        <div className="glass-panel w-full max-w-112.5 p-8 rounded-3xl border border-white/50 shadow-2xl relative z-10 animate-fadeIn">
          <div className="w-62 h-16 mx-auto mb-4">
            <img 
              src={marketplaceLogo}
              alt="ضيافتك logo" 
              className="w-full h-full object-contain"
            />
          </div>

          {successMessage && (
            <div className="mb-6 p-3 bg-green-50 border border-green-100 rounded-xl flex items-center gap-2 text-green-600 text-sm">
              <CheckCircle size={18} />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="text-center">
            <p className="text-gray-600 text-sm">جاري إعادة التوجيه إلى صفحة تسجيل الدخول...</p>
          </div>
        </div>
      </div>
    );
  }

  // Reset form state
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-125 h-125 rounded-full blur-[100px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-150 h-150 rounded-full blur-[120px]" />

      <div className="glass-panel w-full max-w-112.5 p-8 rounded-3xl border border-white/50 shadow-2xl relative z-10 animate-fadeIn">
        <div className="w-62 h-16 mx-auto mb-4">
          <img 
            src={marketplaceLogo}
            alt="ضيافتك logo" 
            className="w-full h-full object-contain"
          />
        </div>
        <div className="text-center mb-6">
          <p className="text-sm mt-1">إعادة تعيين كلمة المرور</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleReset} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold mr-1">البريد الإلكتروني</label>
            <div className="relative">
              <Lock className="absolute right-3 top-3.5 w-5 h-5 text-gray-400" />
              <input 
                type="email" 
                disabled
                value={userEmail}
                className="w-full bg-gray-100 border border-gray-200 rounded-xl py-3 pr-10 pl-4 text-gray-500 focus:outline-none text-left"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold mr-1">كلمة المرور الجديدة</label>
            <div className="relative">
              <Lock className="absolute right-3 top-3.5 w-5 h-5" />
              <input 
                type="password" 
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewPassword(e.target.value)}
                className="w-full  border border-gray-200 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-gray-400 text-left"
                placeholder="••••••••"
                dir="ltr"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold mr-1">تأكيد كلمة المرور</label>
            <div className="relative">
              <CheckCircle className="absolute right-3 top-3.5 text-gray-400 w-5 h-5" />
              <input 
                type="password" 
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                className="w-full  border border-gray-200 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-gray-400 text-left"
                placeholder="••••••••"
                dir="ltr"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full hover:shadow-lg font-bold py-3 rounded-xl shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2 mt-4"
          >
            {loading ? <Loader2 className="animate-spin w-5 h-5" /> : 'إعادة تعيين كلمة المرور'}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-3 text-sm">
          <a href="/" className="flex items-center gap-2 font-bold hover:text-primary transition-colors">
            <ArrowRight size={16} />
            العودة إلى تسجيل الدخول
          </a>
        </div>
      </div>
    </div>
  );
};

export default PasswordResetPage;
