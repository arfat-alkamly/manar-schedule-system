import React, { useState, useEffect } from 'react';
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
  show: { transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

const SectionLabel = ({ children }) => (
  <p className="text-[10px] font-black tracking-[0.25em] uppercase mb-4"
     style={{ color: 'var(--accent)' }}>
    {children}
  </p>
);

const Field = ({ label, children }) => (
  <div className="space-y-2">
    <label className="block text-[10px] font-black tracking-wider uppercase text-[var(--text-secondary)]">
      {label}
    </label>
    {children}
  </div>
);

export default function Register() {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneSuffix, setPhoneSuffix] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [idPhotoUrl, setIdPhotoUrl] = useState('');

  const [departments, setDepartments] = useState([]);
  const [majors, setMajors] = useState([]);
  const [levels, setLevels] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedMajorId, setSelectedMajorId] = useState('');
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('');

  const [captchaQuestion, setCaptchaQuestion] = useState('');
  const [captchaChallengeId, setCaptchaChallengeId] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  const selectedCollegeId = localStorage.getItem('selectedCollegeId');
  const selectedCollegeName = localStorage.getItem('selectedCollegeName');
  const selectedUniversityName = localStorage.getItem('selectedUniversityName');
  const selectedUniversityLogo = localStorage.getItem('selectedUniversityLogo');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCaptcha = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/auth/captcha`);
      if (res.data?.success) {
        setCaptchaQuestion(res.data.question);
        setCaptchaChallengeId(res.data.challengeId);
        setCaptchaAnswer('');
      }
    } catch { /* silent */ }
  };

  useEffect(() => {
    const load = async () => {
      try {
        const [deptRes, lvlRes, grpRes] = await Promise.all([
          axios.get(`${API_URL}/api/departments?collegeId=${selectedCollegeId || ''}`),
          axios.get(`${API_URL}/api/levels`),
          axios.get(`${API_URL}/api/groups?collegeId=${selectedCollegeId || ''}`),
        ]);
        if (deptRes.data.success) setDepartments(deptRes.data.data);
        if (lvlRes.data.success) setLevels(lvlRes.data.data);
        if (grpRes.data.success) setGroups(grpRes.data.data);
      } catch (err) {
        toast.error(isAr ? 'فشل في تحميل البيانات' : 'Failed to load form data');
      }
    };
    load();
    fetchCaptcha();
  }, []);

  useEffect(() => {
    const fetchMajors = async () => {
      if (!selectedDeptId) {
        setMajors([]);
        setSelectedMajorId('');
        return;
      }
      try {
        const res = await axios.get(`${API_URL}/api/majors?departmentId=${selectedDeptId}&collegeId=${selectedCollegeId || ''}`);
        if (res.data.success) setMajors(res.data.data);
      } catch { /* silent */ }
    };
    fetchMajors();
  }, [selectedDeptId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/api/auth/register`, {
        fullName,
        email,
        password,
        phone: `+967${phoneSuffix}`,
        idNumber,
        idPhotoUrl: idPhotoUrl || undefined,
        majorId: selectedMajorId,
        levelId: selectedLevelId,
        groupId: selectedGroupId,
        collegeId: selectedCollegeId,
        captchaAnswer,
        captchaChallengeId,
      });
      if (res.data?.success) {
        const { token, user } = res.data;
        localStorage.setItem('manar_token', token);
        localStorage.setItem('manar_user', JSON.stringify(user));
        localStorage.setItem('student_profile', JSON.stringify({
          name: user.name,
          email: user.email,
          phone: `+967${phoneSuffix}`,
          idPhotoUrl: idPhotoUrl || '',
          department: departments.find(d => d.id === parseInt(selectedDeptId))?.name || '',
          level: levels.find(l => l.id === parseInt(selectedLevelId))?.name || '',
          groupId: user.groupId,
        }));
        toast.success(isAr ? 'تم إنشاء الحساب بنجاح!' : 'Account created successfully!');
        navigate('/student/home');
      }
    } catch (err) {
      const msg = err.response?.data?.error ||
        (isAr ? 'فشل التسجيل. حاول مجدداً.' : 'Registration failed. Please try again.');
      setError(msg);
      toast.error(msg);
      fetchCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'cmd-input w-full px-5 py-3 focus:border-[var(--accent)] transition-all duration-200 text-sm';
  const selectClass = `${inputClass} appearance-none cursor-pointer bg-[#0c0c0c] pr-10 pl-5`;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#030303] text-[var(--text-primary)] flex flex-col md:grid md:grid-cols-12 relative overflow-hidden font-urbanist"
    >
      {/* Background Ambient Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-20" style={{ backgroundColor: 'var(--accent)' }} />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-10" style={{ backgroundColor: 'var(--accent)' }} />

      {/* ── LEFT SHOWCASE PANEL (Desktop only) ─────────────────────────── */}
      <div className="hidden md:flex md:col-span-4 lg:col-span-4 bg-black/40 border-r border-white/5 relative flex-col justify-between p-10 overflow-hidden select-none" style={{ borderRightColor: isAr ? 'transparent' : 'rgba(255,255,255,0.05)', borderLeftColor: isAr ? 'rgba(255,255,255,0.05)' : 'transparent', borderLeftWidth: isAr ? '1px' : '0px', borderRightWidth: isAr ? '0px' : '1px' }}>
        
        {/* Soft background ambient gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--accent-dim)]/5 to-transparent pointer-events-none" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
          {selectedUniversityLogo ? (
            <img src={selectedUniversityLogo} alt="Logo" className="w-8 h-8 object-contain drop-shadow-[0_2px_8px_rgba(255,255,255,0.1)]" />
          ) : (
            <Logo size="sm" />
          )}
          <div className="flex flex-col">
            <span className="text-xs font-black tracking-widest uppercase text-white">
              {selectedUniversityName ? selectedUniversityName : 'MANAR'}
            </span>
            <span className="text-[9px] font-bold tracking-wider text-[var(--text-secondary)]">
              {selectedCollegeName ? selectedCollegeName : (isAr ? 'كلية المنار الجامعية' : 'Al-Manar College')}
            </span>
          </div>
        </div>

        {/* Dynamic Glowing Logo and Slogan */}
        <div className="relative z-10 my-auto py-6 space-y-8">
          <div className="relative w-28 h-28 mx-auto flex items-center justify-center rounded-3xl bg-white/5 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-md">
            <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)] opacity-20 blur-md animate-pulse" />
            {selectedUniversityLogo ? (
              <img src={selectedUniversityLogo} alt="Logo" className="w-16 h-16 object-contain relative z-10" />
            ) : (
              <Logo size="lg" />
            )}
          </div>

          <div className="text-center space-y-2">
            <h2 className="text-lg font-black text-white leading-tight tracking-wide">
              {isAr ? 'إنشاء حساب طالب جديد' : 'Student Registration'}
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)] max-w-xs mx-auto leading-relaxed">
              {isAr 
                ? 'يرجى ملء النموذج بالبيانات الصحيحة للالتحاق بجدول شعبتك ومسح التحضير الرقمي.' 
                : 'Please fill out the form with correct academic details to join your group schedule.'}
            </p>
          </div>

          {/* Quick Checklist */}
          <div className="space-y-3 max-w-xs mx-auto text-[11px]">
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/2 border border-white/5">
              <span>👤</span>
              <span className="font-bold text-white/90">{isAr ? 'سجل ببياناتك وهويتك الجامعية' : 'Register with your student ID'}</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/2 border border-white/5">
              <span>📚</span>
              <span className="font-bold text-white/90">{isAr ? 'اختر قسمك وتخصصك الدراسي' : 'Select your department & major'}</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/2 border border-white/5">
              <span>🤖</span>
              <span className="font-bold text-white/90">{isAr ? 'أجب على التحقق البشري للتأكيد' : 'Complete verification challenge'}</span>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="relative z-10 text-center">
          <p className="text-[8px] font-bold tracking-widest text-[var(--text-muted)] uppercase">
            © {new Date().getFullYear()} {selectedUniversityName || 'MANAR'}
          </p>
        </div>
      </div>

      {/* ── RIGHT FORM PANEL ─────────────────────────────────────────── */}
      <div className="col-span-12 md:col-span-8 flex flex-col min-h-screen relative z-10">
        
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
        <div className="flex-1 flex items-center justify-center p-6 md:p-10 overflow-y-auto">
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="w-full max-w-2xl"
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
                  {isAr ? 'تسجيل طالب جديد' : 'STUDENT ENROLLMENT'}
                </p>
                <h1 className="text-2xl font-black text-white tracking-tight">
                  {isAr ? 'إنشاء حساب جديد' : 'Create Student Account'}
                </h1>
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

              {/* Registration Form */}
              <form onSubmit={handleSubmit} className="space-y-8">
                
                {/* ─ Section 1: Account ──────────────────────────── */}
                <div className="space-y-4">
                  <SectionLabel>{isAr ? '01 — معلومات الحساب' : '01 — Account Info'}</SectionLabel>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label={isAr ? 'الاسم الكامل' : 'Full Name'}>
                      <input 
                        type="text" 
                        required 
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        placeholder={isAr ? 'الاسم الرباعي المعتمد' : 'Four-part full name'}
                        className={inputClass} 
                      />
                    </Field>

                    <Field label={isAr ? 'البريد الإلكتروني' : 'Email Address'}>
                      <input 
                        type="email" 
                        required 
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="name@student.com"
                        className={inputClass} 
                      />
                    </Field>

                    <Field label={isAr ? 'كلمة المرور' : 'Password'}>
                      <input 
                        type="password" 
                        required 
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className={`${inputClass} font-mono`} 
                      />
                    </Field>

                    <Field label={isAr ? 'رقم الهاتف' : 'Phone Number'}>
                      <div className="cmd-input flex overflow-hidden p-0 relative" style={{ height: '54px' }}>
                        <span className="px-4 flex items-center text-xs font-black border-r"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--accent)', background: 'var(--accent-dim)', letterSpacing: '0.05em' }}
                              dir="ltr">
                          +967
                        </span>
                        <input 
                          type="tel" 
                          required 
                          value={phoneSuffix}
                          onChange={e => { const v = e.target.value.replace(/\D/g,''); if (v.length <= 9) setPhoneSuffix(v); }}
                          placeholder="7XXXXXXXX"
                          className="flex-1 bg-transparent px-4 py-2 focus:outline-none font-mono text-sm"
                          dir="ltr" 
                        />
                      </div>
                    </Field>

                    <Field label={isAr ? 'الرقم الجامعي' : 'Student ID Number'}>
                      <input 
                        type="text" 
                        required 
                        value={idNumber}
                        onChange={e => setIdNumber(e.target.value)}
                        placeholder="2026-XXXXX"
                        className={`${inputClass} font-mono`} 
                      />
                    </Field>

                    <Field label={isAr ? 'صورة الهوية الجامعية (اختياري)' : 'ID Photo (optional)'}>
                      <div className="relative">
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setIdPhotoUrl(reader.result);
                                toast.success(isAr ? 'تم تحميل الصورة!' : 'Image loaded!');
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden" 
                          id="idPhotoUpload"
                        />
                        <label 
                          htmlFor="idPhotoUpload"
                          className="cmd-input w-full flex items-center justify-between px-5 cursor-pointer hover:border-[var(--accent)] transition-colors duration-200"
                          style={{ height: '54px' }}
                        >
                          <span className="text-[var(--text-secondary)] text-xs font-semibold truncate max-w-[75%]">
                            {idPhotoUrl 
                              ? (isAr ? '✅ تم اختيار صورة' : '✅ Image Selected') 
                              : (isAr ? 'اختر ملف صورة...' : 'Choose image file...')}
                          </span>
                          <span className="bg-white/5 border border-white/10 hover:bg-white/10 text-[9px] font-black tracking-wider uppercase px-2.5 py-1.5 rounded-lg text-gray-300">
                            {isAr ? 'رفع ملف' : 'Browse'}
                          </span>
                        </label>
                      </div>
                    </Field>
                  </div>
                </div>

                {/* ─ Section 2: Academic ─────────────────────────── */}
                <div className="space-y-4">
                  <SectionLabel>{isAr ? '02 — البرنامج الأكاديمي' : '02 — Academic Program'}</SectionLabel>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    <Field label={isAr ? 'الكلية / القسم' : 'Department'}>
                      <div className="relative">
                        <select 
                          required 
                          value={selectedDeptId}
                          onChange={e => setSelectedDeptId(e.target.value)}
                          className={selectClass}
                          style={{ height: '54px' }}
                        >
                          <option value="">{isAr ? 'اختر القسم' : 'Select department'}</option>
                          {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                        <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-[var(--text-secondary)] text-xs`}>
                          ▼
                        </div>
                      </div>
                    </Field>

                    <Field label={isAr ? 'التخصص' : 'Major'}>
                      <div className="relative">
                        <select 
                          required 
                          disabled={!selectedDeptId} 
                          value={selectedMajorId}
                          onChange={e => setSelectedMajorId(e.target.value)}
                          className={`${selectClass} disabled:opacity-30 disabled:cursor-not-allowed`}
                          style={{ height: '54px' }}
                        >
                          <option value="">{isAr ? 'اختر التخصص' : 'Select major'}</option>
                          {majors.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                        <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-[var(--text-secondary)] text-xs`}>
                          ▼
                        </div>
                      </div>
                    </Field>

                    <Field label={isAr ? 'المستوى الدراسي' : 'Academic Level'}>
                      <div className="relative">
                        <select 
                          required 
                          value={selectedLevelId}
                          onChange={e => setSelectedLevelId(e.target.value)}
                          className={selectClass}
                          style={{ height: '54px' }}
                        >
                          <option value="">{isAr ? 'اختر المستوى' : 'Select level'}</option>
                          {levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                        <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-[var(--text-secondary)] text-xs`}>
                          ▼
                        </div>
                      </div>
                    </Field>

                    <Field label={isAr ? 'الشعبة / المجموعة' : 'Schedule Group'}>
                      <div className="relative">
                        <select 
                          required 
                          value={selectedGroupId}
                          onChange={e => setSelectedGroupId(e.target.value)}
                          className={selectClass}
                          style={{ height: '54px' }}
                        >
                          <option value="">{isAr ? 'اختر الشعبة' : 'Select group'}</option>
                          {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                        </select>
                        <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-[var(--text-secondary)] text-xs`}>
                          ▼
                        </div>
                      </div>
                    </Field>
                  </div>
                </div>

                {/* ─ Section 3: CAPTCHA ──────────────────────────── */}
                <div className="space-y-4">
                  <SectionLabel>{isAr ? '03 — التحقق البشري' : '03 — Human Verification'}</SectionLabel>
                  <div className="frosted-panel rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-5 border border-white/5 bg-white/2 shadow-inner">
                    <div className="text-center sm:text-left" style={{ textAlign: isAr ? 'right' : 'left' }}>
                      <p className="text-[10px] font-black uppercase mb-1 text-[var(--text-secondary)]">
                        {isAr ? 'أجب على السؤال الحسابي:' : 'Solve this simple challenge:'}
                      </p>
                      <p className="text-xl font-black tracking-wide" style={{ color: 'var(--accent)' }}>
                        {captchaQuestion || '…'}
                      </p>
                    </div>
                    <div className="flex gap-2.5 items-center w-full sm:w-auto shrink-0 justify-center">
                      <input
                        type="number"
                        required
                        placeholder="?"
                        value={captchaAnswer}
                        onChange={e => setCaptchaAnswer(e.target.value)}
                        className="cmd-input w-24 text-center font-black text-lg focus:border-[var(--accent)]"
                        style={{ height: '48px' }}
                      />
                      <button 
                        type="button" 
                        onClick={fetchCaptcha}
                        className="btn-ghost flex items-center justify-center text-sm"
                        style={{ width: '48px', height: '48px', minHeight: '48px' }}
                        title={isAr ? 'تحديث السؤال' : 'Reload captcha'}
                      >
                        ↺
                      </button>
                    </div>
                  </div>
                </div>

                {/* ─ Submit & Actions ────────────────────────────── */}
                <div className="pt-4 space-y-4">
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
                        <span className="font-extrabold">{isAr ? 'إنشاء الحساب والالتحاق' : 'Create Account & Sign In'}</span>
                        <span className="text-sm">{isAr ? '←' : '→'}</span>
                      </>
                    )}
                  </button>

                  <p className="text-center text-xs text-[var(--text-secondary)]">
                    {isAr ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
                    <button 
                      type="button" 
                      onClick={() => navigate('/login')}
                      className="font-black underline underline-offset-4 hover:opacity-75 transition-opacity"
                      style={{ color: 'var(--accent)' }}
                    >
                      {isAr ? 'تسجيل الدخول' : 'Sign in'}
                    </button>
                  </p>
                </div>

              </form>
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
