import React, { useState } from 'react';
import axios from 'axios';
import { API_URL } from './config';
import { useNavigate } from 'react-router-dom';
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

export default function Login() {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const selectedCollegeId = localStorage.getItem('selectedCollegeId');
  const selectedCollegeName = localStorage.getItem('selectedCollegeName');
  const selectedUniversityName = localStorage.getItem('selectedUniversityName');
  const selectedUniversityLogo = localStorage.getItem('selectedUniversityLogo');

  const [activeTab, setActiveTab] = useState('STUDENT'); // 'STUDENT' or 'FACULTY'

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setIdentifier('');
    setPassword('');
    setError(null);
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

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#030303] text-[var(--text-primary)] flex flex-col md:grid md:grid-cols-12 relative overflow-hidden font-urbanist"
    >
      {/* Background Ambient Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-20" style={{ backgroundColor: 'var(--accent)' }} />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-10" style={{ backgroundColor: 'var(--accent)' }} />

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
              {selectedUniversityName ? selectedUniversityName : 'MANAR'}
            </span>
            <span className="text-[10px] font-bold tracking-wider text-[var(--text-secondary)]">
              {selectedCollegeName ? selectedCollegeName : (isAr ? 'كلية المنار الجامعية' : 'Al-Manar College')}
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
              className="frosted-panel rounded-3xl p-8 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-3xl relative overflow-hidden"
            >
              {/* Top ambient color strip in the card header */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)] opacity-40" />

              {/* Title Section */}
              <div className="text-center mb-8">
                <p className="text-[10px] font-black tracking-[0.25em] uppercase mb-2" style={{ color: 'var(--accent)' }}>
                  {activeTab === 'STUDENT' ? (isAr ? 'بوابة الطلاب' : 'STUDENT PORTAL') : (isAr ? 'الكادر التعليمي والموظفين' : 'FACULTY & STAFF')}
                </p>
                <h1 className="text-2xl font-black text-white tracking-tight">
                  {isAr ? 'تسجيل الدخول' : 'Access Your Portal'}
                </h1>
              </div>

              {/* Tab Selector Buttons */}
              <div className="flex p-1 rounded-xl bg-white/5 border border-white/10 mb-8 max-w-sm mx-auto shadow-inner">
                <button
                  type="button"
                  onClick={() => handleTabChange('STUDENT')}
                  className={`flex-1 py-2 rounded-lg text-[10px] font-black tracking-wider uppercase transition-all duration-300 ${
                    activeTab === 'STUDENT'
                      ? 'bg-white text-black shadow-md font-extrabold'
                      : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  {isAr ? 'بوابة الطلاب' : 'Student'}
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('FACULTY')}
                  className={`flex-1 py-2 rounded-lg text-[10px] font-black tracking-wider uppercase transition-all duration-300 ${
                    activeTab === 'FACULTY'
                      ? 'bg-white text-black shadow-md font-extrabold'
                      : 'text-[var(--text-secondary)] hover:text-white'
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
                      className="px-5 py-3 rounded-xl border text-xs font-bold flex items-center gap-2"
                      style={{
                        background: 'rgba(239,68,68,0.08)',
                        borderColor: 'rgba(239,68,68,0.2)',
                        color: '#fca5a5',
                      }}
                    >
                      <span>⚠️</span>
                      <span>{error}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-5">
                
                {/* Identifier Input */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-black tracking-wider uppercase text-[var(--text-secondary)]">
                    {activeTab === 'STUDENT'
                      ? (isAr ? 'الاسم · البريد الإلكتروني · الرقم الجامعي' : 'Name / Email / Student ID')
                      : (isAr ? 'البريد الإلكتروني · اسم المستخدم' : 'Email / Username')}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={identifier}
                      onChange={e => setIdentifier(e.target.value)}
                      placeholder={activeTab === 'STUDENT'
                        ? (isAr ? 'مثال: 2026-0001' : 'e.g. 2026-0001')
                        : (isAr ? 'اسم المستخدم أو البريد الالكتروني' : 'Username or email')}
                      className="cmd-input w-full px-5 focus:border-[var(--accent)]"
                      style={{ height: '54px', fontSize: '0.95rem' }}
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="block text-[10px] font-black tracking-wider uppercase text-[var(--text-secondary)]">
                      {isAr ? 'كلمة المرور' : 'Password'}
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="cmd-input w-full px-5 font-mono focus:border-[var(--accent)]"
                      style={{ height: '54px', fontSize: '1rem', letterSpacing: password ? '0.15em' : '0em' }}
                    />
                  </div>
                </div>

                {/* Submit Action Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-neon w-full flex items-center justify-center gap-2 hover:shadow-[0_0_20px_var(--accent-glow)] transition-all duration-300"
                    style={{ height: '54px', fontSize: '0.9rem', borderRadius: '12px' }}
                  >
                    {loading ? (
                      <span className="h-5 w-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span className="font-extrabold">{isAr ? 'دخول' : 'Sign In'}</span>
                        <span className="text-sm">{isAr ? '←' : '→'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Bottom links inside card */}
              <div className="mt-8 pt-6 border-t border-white/5 text-center">
                {activeTab === 'STUDENT' ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    {isAr ? 'لا تملك حساباً؟ ' : "Don't have an account? "}
                    <button
                      type="button"
                      onClick={() => navigate('/register')}
                      className="font-black underline underline-offset-4 hover:opacity-75 transition-opacity"
                      style={{ color: 'var(--accent)' }}
                    >
                      {isAr ? 'سجّل حساباً جديداً' : 'Register now'}
                    </button>
                  </p>
                ) : (
                  <p className="text-[11px] italic text-[var(--text-secondary)] leading-relaxed">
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
                className="text-[11px] font-black text-[var(--text-secondary)] hover:text-white transition-colors duration-200 inline-flex items-center gap-1.5 uppercase tracking-wider"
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
    </div>
  );
}
