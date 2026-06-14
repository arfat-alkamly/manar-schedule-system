import React, { useState } from 'react';
import axios from 'axios';
import { API_URL } from './config';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import ThemeSwitcher from './ThemeSwitcher';
import Logo from './Logo';
import DevSignature from './DevSignature';

/* ── Animation variants ───────────────────────────────────────── */
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

const Field = ({ label, children }) => (
  <div className="space-y-2">
    <label className="block text-[10px] font-black tracking-wider uppercase text-white/50">
      {label}
    </label>
    {children}
  </div>
);

export default function Login() {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const selectedCollegeId = localStorage.getItem('selectedCollegeId');
  const selectedCollegeName = localStorage.getItem('selectedCollegeName');
  const selectedUniversityName = localStorage.getItem('selectedUniversityName');
  const selectedUniversityLogo = localStorage.getItem('selectedUniversityLogo');
  const selectedUniversitySlug = localStorage.getItem('selectedUniversitySlug') || 'almanar-college';

  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialTab = queryParams.get('tab') === 'FACULTY' ? 'FACULTY' : 'STUDENT';
  const [activeTab, setActiveTab] = useState(initialTab); // 'STUDENT' or 'FACULTY'
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setIdentifier('');
    setPassword('');
    setError(null);
  };

  const handleGoogleSelect = async (mockEmail, mockName) => {
    setIsGoogleModalOpen(false);
    setLoading(true);
    setError(null);
    try {
      const mockToken = `mock_token_for_${mockEmail}_${encodeURIComponent(mockName)}`;
      const res = await axios.post(`${API_URL}/api/auth/google-login`, {
        idToken: mockToken,
        collegeId: selectedCollegeId || undefined
      });
      if (res.data?.success) {
        if (res.data.isNewUser) {
          toast(isAr ? 'حسابك غير مسجل، يرجى إكمال التسجيل.' : 'Account not registered. Please complete registration.', { icon: 'ℹ️' });
          navigate('/register', {
            state: {
              googleEmail: res.data.email,
              googleName: res.data.name,
              googleIdToken: mockToken
            }
          });
        } else {
          const { token, user } = res.data;
          localStorage.setItem('manar_token', token);
          localStorage.setItem('manar_user', JSON.stringify(user));
          toast.success(isAr ? 'تم تسجيل الدخول بنجاح' : 'Welcome back');
          localStorage.setItem('student_profile', JSON.stringify({
            name: user.name,
            email: user.email,
            department: '',
            level: '',
            groupId: user.groupId || 1,
          }));
          navigate('/student/home');
        }
      }
    } catch (err) {
      const msg = err.response?.data?.error ||
        (isAr ? 'فشل تسجيل الدخول بواسطة Google' : 'Google sign-in failed');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/api/auth/login`, {
        identifier,
        password,
        collegeId: selectedCollegeId || undefined
      });
      if (res.data?.success) {
        const { token, user } = res.data;
        localStorage.setItem('manar_token', token);
        localStorage.setItem('manar_user', JSON.stringify(user));
        toast.success(isAr ? 'تم تسجيل الدخول بنجاح' : 'Welcome back');
        if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
          navigate('/admin/overview');
        } else if (user.role === 'LECTURER') {
          navigate('/lecturer/home');
        } else {
          localStorage.setItem('student_profile', JSON.stringify({
            name: user.name,
            email: user.email,
            department: '',
            level: '',
            groupId: user.groupId || 1,
          }));
          navigate('/student/home');
        }
      }
    } catch (err) {
      const msg = err.response?.data?.error ||
        (isAr ? 'بيانات الدخول غير صحيحة' : 'Invalid credentials');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'w-full px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] transition-all duration-200 text-sm backdrop-blur-md';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#030303] text-[var(--text-primary)] flex flex-col md:grid md:grid-cols-12 relative overflow-hidden font-urbanist"
    >
      {/* Background Ambient Orbs (Tailwind Animations) */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-20 bg-cyan-500/20 animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-10 bg-purple-500/20 animate-pulse" style={{ animationDelay: '2s' }} />

      {/* ── LEFT SHOWCASE PANEL (Desktop only) ─────────────────────────── */}
      <div className="hidden md:flex md:col-span-5 lg:col-span-5 bg-black/40 border-r border-white/5 relative flex-col justify-between p-12 overflow-hidden select-none" style={{ borderRightColor: isAr ? 'transparent' : 'rgba(255,255,255,0.05)', borderLeftColor: isAr ? 'rgba(255,255,255,0.05)' : 'transparent', borderLeftWidth: isAr ? '1px' : '0px', borderRightWidth: isAr ? '0px' : '1px' }}>
        
        {/* Soft background ambient gradient for visual depth */}
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--accent-dim)]/5 to-transparent pointer-events-none" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
          {selectedUniversityLogo ? (
            <img src={selectedUniversityLogo} alt="Logo" className="w-9 h-9 object-contain drop-shadow-[0_2px_8px_rgba(255,255,255,0.1)]" />
          ) : (
            <Logo size="sm" />
          )}
          <div className="flex flex-col">
            <span className="text-sm font-black tracking-widest uppercase text-white">
              {selectedUniversityName ? selectedUniversityName : (isAr ? 'بوابة الطالب' : 'STUDENT PORTAL')}
            </span>
            <span className="text-[10px] font-bold tracking-wider text-[var(--text-secondary)]">
              {selectedCollegeName ? selectedCollegeName : (isAr ? 'بوابة الطالب الجامعي' : 'University Student Portal')}
            </span>
          </div>
        </div>

        {/* Large Glowing Logo and Slogan */}
        <div className="relative z-10 my-auto py-10 space-y-12">
          {/* Glass floating platform for the university logo */}
          <div className="relative w-36 h-36 mx-auto flex items-center justify-center rounded-3xl bg-white/5 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-md">
            <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)] opacity-20 blur-md animate-pulse" />
            {selectedUniversityLogo ? (
              <img src={selectedUniversityLogo} alt="Logo" className="w-24 h-24 object-contain relative z-10" />
            ) : (
              <Logo size="xl" />
            )}
          </div>

          {/* Slogan */}
          <div className="text-center space-y-3">
            <h2 className="text-xl lg:text-2xl font-black text-white leading-tight tracking-wide">
              {isAr ? 'نظام الجدولة والتحكم المركزي' : 'Central Scheduling & Control'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
              {isAr 
                ? 'منصة متكاملة لتتبع المحاضرات، تنبيهات التعديل الفورية، وإدارة حضور الطلاب بشكل لحظي وذكي.' 
                : 'A unified platform for lecture schedules, instant updates, and intelligent real-time student check-ins.'}
            </p>
          </div>

          {/* Features Checklist */}
          <div className="space-y-4 max-w-xs mx-auto text-xs">
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/2 border border-white/5 backdrop-blur-sm">
              <span className="text-base leading-none">📅</span>
              <div className="space-y-0.5">
                <h4 className="font-black text-white">{isAr ? 'جداول دراسية فورية' : 'Real-time Schedules'}</h4>
                <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
                  {isAr ? 'متابعة أحدث مواعيد القاعات الدراسية والمحاضرات.' : 'Instant access to current lecture halls and timings.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/2 border border-white/5 backdrop-blur-sm">
              <span className="text-base leading-none">🔔</span>
              <div className="space-y-0.5">
                <h4 className="font-black text-white">{isAr ? 'تنبيهات وإشعارات لحظية' : 'Instant Push Notifications'}</h4>
                <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
                  {isAr ? 'إشعارات فورية عند تعديل أي محاضرة أو قاعة.' : 'Receive prompt alerts for rescheduled or canceled lectures.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/2 border border-white/5 backdrop-blur-sm">
              <span className="text-base leading-none">⚡</span>
              <div className="space-y-0.5">
                <h4 className="font-black text-white">{isAr ? 'حضور رقمي بالـ QR' : 'Instant QR Check-in'}</h4>
                <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
                  {isAr ? 'تسجيل الحضور في ثوانٍ عبر مسح رمز التحضير.' : 'Mark attendance quickly by scanning the QR code.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="relative z-10 text-center">
          <p className="text-[9px] font-bold tracking-widest text-[var(--text-muted)] uppercase">
            © {new Date().getFullYear()} {selectedUniversityName || 'MANAR'}
          </p>
        </div>
      </div>

      {/* ── RIGHT FORM PANEL ─────────────────────────────────────────── */}
      <div className="col-span-12 md:col-span-7 flex flex-col min-h-screen relative z-10">
        
        {/* Mobile Header utilities */}
        <header className="flex items-center justify-between px-6 py-4 md:px-10 md:py-6 border-b border-white/5 md:border-b-0 bg-[#030303]/60 md:bg-transparent backdrop-blur-md md:backdrop-blur-none relative z-20 shrink-0">
          <div className="flex items-center gap-2 md:hidden cursor-pointer" onClick={() => navigate('/')}>
            {selectedUniversityLogo ? (
              <img src={selectedUniversityLogo} alt="Logo" className="w-7 h-7 object-contain" />
            ) : (
              <Logo size="sm" />
            )}
            <span className="text-xs font-black tracking-widest uppercase text-white truncate max-w-[150px]">
              {selectedUniversityName ? selectedUniversityName : 'MANAR'}
            </span>
          </div>

          <div className="flex items-center gap-3 ms-auto">
            <ThemeSwitcher />
            <button
              onClick={() => i18n.changeLanguage(isAr ? 'en' : 'ar')}
              className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-black tracking-widest uppercase hover:bg-white/10 transition-all text-white"
            >
              {isAr ? 'EN' : 'عربي'}
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 flex items-center justify-center p-6 md:p-12 overflow-y-auto">
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="w-full max-w-md"
          >
            {/* Form Glassmorphism Wrapper */}
            <motion.div 
              variants={item}
              className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden"
            >
              {/* Top ambient color strip in the card header */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)] opacity-40" />

              {/* Title Section */}
              <div className="text-center mb-8 mt-2">
                <p className="text-[10px] font-black tracking-[0.25em] uppercase mb-2" style={{ color: 'var(--accent)' }}>
                  {activeTab === 'STUDENT' ? (isAr ? 'بوابة الطلاب' : 'STUDENT PORTAL') : (isAr ? 'الكادر التعليمي والموظفين' : 'FACULTY & STAFF')}
                </p>
                <h1 className="text-2xl font-black text-white tracking-tight">
                  {isAr ? 'تسجيل الدخول' : 'Access Your Portal'}
                </h1>
              </div>

              {/* Tab Selector Buttons */}
              <div className="flex p-1 rounded-xl bg-white/5 border border-white/10 mb-8 max-w-sm mx-auto shadow-inner relative z-10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleTabChange('STUDENT')}
                  className={`flex-1 py-2.5 rounded-lg text-[10px] font-black tracking-wider uppercase transition-all duration-300 relative z-10 ${
                    activeTab === 'STUDENT'
                      ? 'text-white shadow-md font-extrabold bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)]'
                      : 'text-white/50 hover:text-white'
                  }`}
                >
                  {isAr ? 'بوابة الطلاب' : 'Student'}
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('FACULTY')}
                  className={`flex-1 py-2.5 rounded-lg text-[10px] font-black tracking-wider uppercase transition-all duration-300 relative z-10 ${
                    activeTab === 'FACULTY'
                      ? 'text-white shadow-md font-extrabold bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)]'
                      : 'text-white/50 hover:text-white'
                  }`}
                >
                  {isAr ? 'أعضاء هيئة التدريس' : 'Faculty'}
                </button>
              </div>

              {/* Error Alert Panel */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-6 overflow-hidden"
                  >
                    <div
                      className="px-5 py-3 rounded-xl border text-xs font-bold flex items-center gap-2 bg-red-500/10 border-red-500/20 text-red-400"
                    >
                      <span>⚠️</span>
                      <span>{error}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {activeTab === 'STUDENT' && (
                <div className="mb-6 space-y-4">
                  <button
                    type="button"
                    onClick={() => setIsGoogleModalOpen(true)}
                    className="w-full py-3 rounded-xl bg-white text-black font-black text-xs hover:bg-gray-100 transition-all shadow-[0_4px_15px_rgba(255,255,255,0.15)] flex items-center justify-center gap-2.5"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>{isAr ? 'المتابعة باستخدام Google' : 'Continue with Google'}</span>
                  </button>
                  <div className="flex items-center gap-3 my-4">
                    <div className="flex-1 h-[1px] bg-white/10" />
                    <span className="text-[10px] text-white/30 font-black uppercase tracking-wider">{isAr ? 'أو' : 'OR'}</span>
                    <div className="flex-1 h-[1px] bg-white/10" />
                  </div>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-5">
                
                {/* Identifier Input */}
                <Field label={activeTab === 'STUDENT'
                      ? (isAr ? 'الاسم · البريد الإلكتروني · الرقم الجامعي' : 'Name / Email / Student ID')
                      : (isAr ? 'البريد الإلكتروني · اسم المستخدم' : 'Email / Username')}>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    placeholder={activeTab === 'STUDENT'
                      ? (isAr ? 'مثال: 2026-0001' : 'e.g. 2026-0001')
                      : (isAr ? 'اسم المستخدم أو البريد الالكتروني' : 'Username or email')}
                    className={inputClass}
                  />
                </Field>

                {/* Password Input */}
                <Field label={isAr ? 'كلمة المرور' : 'Password'}>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className={`${inputClass} font-mono`}
                    style={{ letterSpacing: password ? '0.15em' : '0em' }}
                  />
                </Field>

                {/* Submit Action Button */}
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)] text-white font-black shadow-[0_0_20px_rgba(0,0,0,0.5)] hover:shadow-[0_0_25px_var(--accent-glow)] transition-all text-sm disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>{isAr ? 'تسجيل الدخول' : 'Sign In'}</span>
                        <span>{isAr ? '←' : '→'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Bottom links inside card */}
              <div className="mt-8 pt-6 border-t border-white/10 text-center">
                {activeTab === 'STUDENT' ? (
                  <p className="text-xs text-white/50">
                    {isAr ? 'لا تملك حساباً؟ ' : "Don't have an account? "}
                    <button
                      type="button"
                      onClick={() => navigate('/register')}
                      className="font-black underline underline-offset-4 hover:text-white transition-colors"
                      style={{ color: 'var(--accent)' }}
                    >
                      {isAr ? 'سجّل حساباً جديداً' : 'Register now'}
                    </button>
                  </p>
                ) : (
                  <p className="text-[11px] italic text-white/40 leading-relaxed">
                    {isAr ? '💡 حسابات الكادر يتم تهيئتها وإدارتها عبر شؤون الطلاب.' : '💡 Faculty profiles are managed by the academic administration.'}
                  </p>
                )}
              </div>

            </motion.div>

            {/* Back to gateway button */}
            <motion.div variants={item} className="text-center mt-6">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="text-[11px] font-black text-white/50 hover:text-white transition-colors duration-200 inline-flex items-center gap-1.5 uppercase tracking-wider"
              >
                <span>{isAr ? '←' : '→'}</span>
                <span>{isAr ? 'العودة لاختيار الجامعة' : 'Back to gateway'}</span>
              </button>
            </motion.div>

          </motion.div>
        </div>

        {/* Cinematic Footer signature */}
        <footer className="py-6 shrink-0 relative z-20">
          <DevSignature centered={true} />
        </footer>
      </div>

      {/* ── Premium Google Account Chooser Modal (Sandbox simulated for WebView/Mobile/Dev origin) ────────────────────────── */}
      <AnimatePresence>
        {isGoogleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm frosted-panel border border-white/10 rounded-2xl bg-[#0c0c0c] p-6 space-y-6"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm">🌐</span>
                  <span className="text-xs font-black uppercase tracking-wider text-white">Google Sign-In</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGoogleModalOpen(false)}
                  className="text-white/40 hover:text-white font-bold text-xs"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <p className="text-[10px] text-white/50 font-bold uppercase tracking-wider">
                  {isAr ? 'اختر حساباً للمتابعة إلى Manar Schedule:' : 'Choose an account to continue to Manar Schedule:'}
                </p>

                <div className="space-y-2.5">
                  {[
                    { email: `${selectedUniversitySlug}.student@gmail.com`, name: isAr ? 'حساب الطالب التجريبي' : 'Demo Student Account' },
                    { email: 'm.gh.alaosimi@gmail.com', name: 'Manar Al-Osimi' }
                  ].map((acc, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleGoogleSelect(acc.email, acc.name)}
                      className="w-full text-right p-3 rounded-xl bg-white/5 border border-white/5 hover:border-blue-500/40 hover:bg-blue-500/5 transition-all flex items-center gap-3 group"
                    >
                      <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center font-bold text-xs text-white group-hover:bg-blue-500 group-hover:text-black transition-colors">
                        {acc.name.charAt(0)}
                      </div>
                      <div className="flex flex-col text-right">
                        <span className="text-xs font-bold text-white group-hover:text-blue-400 transition-colors">{acc.name}</span>
                        <span className="text-[9px] text-white/40">{acc.email}</span>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="border-t border-white/5 pt-4">
                  <p className="text-[10px] text-white/40 leading-relaxed mb-3">
                    {isAr ? 'أو استخدم حساباً مخصصاً:' : 'Or use a custom mock email:'}
                  </p>
                  <input
                    type="email"
                    placeholder="student.name@gmail.com"
                    id="customGoogleEmailLogin"
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500 mb-3"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const emailInput = document.getElementById('customGoogleEmailLogin');
                      if (emailInput && emailInput.value) {
                        const customMail = emailInput.value;
                        const customName = customMail.split('@')[0].split('.').map(n => n.charAt(0).toUpperCase() + n.slice(1)).join(' ');
                        handleGoogleSelect(customMail, customName);
                      } else {
                        toast.error('Please enter a valid email');
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-black text-xs hover:bg-blue-700 transition-colors"
                  >
                    {isAr ? 'ربط الحساب المخصص' : 'Link Custom Account'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
