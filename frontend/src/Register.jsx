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
const wizardVariants = {
  enter: (direction) => ({
    x: direction > 0 ? 50 : -50,
    opacity: 0
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1
  },
  exit: (direction) => ({
    zIndex: 0,
    x: direction < 0 ? 50 : -50,
    opacity: 0
  })
};

const Field = ({ label, children }) => (
  <div className="space-y-2">
    <label className="block text-[10px] font-black tracking-wider uppercase text-white/50">
      {label}
    </label>
    {children}
  </div>
);

export default function Register() {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();

  // Wizard State
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(0);

  // Form State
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

  // Captcha & OTP State
  const [captchaQuestion, setCaptchaQuestion] = useState('');
  const [captchaChallengeId, setCaptchaChallengeId] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [timer, setTimer] = useState(0);
  const [otpLoading, setOtpLoading] = useState(false);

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

  // Timer logic for OTP
  useEffect(() => {
    let interval = null;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleSendOTP = async () => {
    if (phoneSuffix.length < 9) {
      toast.error(isAr ? 'الرجاء إدخال رقم هاتف صحيح' : 'Please enter a valid phone number');
      return;
    }
    setOtpLoading(true);
    try {
      const formattedPhone = `+967${phoneSuffix}`;
      const res = await axios.post(`${API_URL}/api/auth/send-otp`, { phone: formattedPhone });
      if (res.data?.success) {
        setOtpSent(true);
        setTimer(60);
        toast.success(isAr ? 'تم إرسال رمز التحقق بنجاح!' : 'Verification OTP sent successfully!');
      }
    } catch (err) {
      const msg = err.response?.data?.error || (isAr ? 'فشل في إرسال الرمز' : 'Failed to send OTP');
      toast.error(msg);
    } finally {
      setOtpLoading(false);
    }
  };

  const nextStep = () => {
    if (step === 1) {
      if (!fullName || !email || !password || !phoneSuffix || !idNumber) {
        toast.error(isAr ? 'يرجى ملء الحقول الإلزامية' : 'Please fill all required fields');
        return;
      }
    }
    if (step === 2) {
      if (!selectedDeptId || !selectedMajorId || !selectedLevelId || !selectedGroupId) {
        toast.error(isAr ? 'يرجى إكمال البيانات الأكاديمية' : 'Please complete academic details');
        return;
      }
    }
    setDirection(1);
    setStep((prev) => prev + 1);
  };

  const prevStep = () => {
    setDirection(-1);
    setStep((prev) => prev - 1);
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!otpSent || !otpCode) {
      toast.error(isAr ? 'الرجاء إرسال وإدخال رمز التحقق (OTP)' : 'Please request and enter OTP');
      return;
    }
    if (!captchaAnswer) {
      toast.error(isAr ? 'الرجاء حل التحقق البشري' : 'Please complete captcha');
      return;
    }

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
        otpCode,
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

  const inputClass = 'w-full px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] transition-all duration-200 text-sm backdrop-blur-md';
  const selectClass = `${inputClass} appearance-none cursor-pointer bg-[#0c0c0c]/80 pr-10 pl-5`;

  const progressPercentage = step === 1 ? 33 : step === 2 ? 66 : 100;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#030303] text-[var(--text-primary)] flex flex-col md:grid md:grid-cols-12 relative overflow-hidden font-urbanist"
    >
      {/* Background Ambient Orbs (Tailwind Animations) */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-20 bg-cyan-500/20 animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-10 bg-purple-500/20 animate-pulse" style={{ animationDelay: '2s' }} />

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
            <div className={`flex items-center gap-3 p-3 rounded-2xl border transition-all duration-300 ${step >= 1 ? 'bg-white/10 border-white/20' : 'bg-white/2 border-white/5'}`}>
              <span className={step >= 1 ? 'opacity-100' : 'opacity-50'}>👤</span>
              <span className={`font-bold transition-opacity ${step >= 1 ? 'text-white' : 'text-white/50'}`}>{isAr ? 'المعلومات الشخصية' : 'Personal Info'}</span>
            </div>
            <div className={`flex items-center gap-3 p-3 rounded-2xl border transition-all duration-300 ${step >= 2 ? 'bg-white/10 border-white/20' : 'bg-white/2 border-white/5'}`}>
              <span className={step >= 2 ? 'opacity-100' : 'opacity-50'}>📚</span>
              <span className={`font-bold transition-opacity ${step >= 2 ? 'text-white' : 'text-white/50'}`}>{isAr ? 'البيانات الأكاديمية' : 'Academic Info'}</span>
            </div>
            <div className={`flex items-center gap-3 p-3 rounded-2xl border transition-all duration-300 ${step >= 3 ? 'bg-white/10 border-white/20' : 'bg-white/2 border-white/5'}`}>
              <span className={step >= 3 ? 'opacity-100' : 'opacity-50'}>🛡️</span>
              <span className={`font-bold transition-opacity ${step >= 3 ? 'text-white' : 'text-white/50'}`}>{isAr ? 'التحقق والأمان' : 'Verification & Security'}</span>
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
        <div className="flex-1 flex items-center justify-center p-6 md:p-10 overflow-y-auto w-full">
          <div className="w-full max-w-2xl relative">
            
            {/* Form Glassmorphism Wrapper */}
            <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
              
              {/* Progress Bar */}
              <div className="absolute top-0 left-0 w-full h-1.5 bg-white/5">
                <motion.div 
                  className="h-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercentage}%` }}
                  transition={{ duration: 0.5, ease: "easeInOut" }}
                />
              </div>

              {/* Title Section */}
              <div className="text-center mb-8 mt-4">
                <p className="text-[10px] font-black tracking-[0.25em] uppercase mb-2" style={{ color: 'var(--accent)' }}>
                  {isAr ? `الخطوة ${step} من 3` : `STEP ${step} OF 3`}
                </p>
                <h1 className="text-2xl font-black text-white tracking-tight">
                  {step === 1 && (isAr ? 'المعلومات الشخصية' : 'Personal Information')}
                  {step === 2 && (isAr ? 'البرنامج الأكاديمي' : 'Academic Program')}
                  {step === 3 && (isAr ? 'تأكيد الحساب والأمان' : 'Account Security & OTP')}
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
                      className="px-5 py-3 rounded-xl border text-xs font-bold flex items-center gap-2 bg-red-500/10 border-red-500/20 text-red-400"
                    >
                      <span>⚠️</span>
                      <span>{error}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Registration Form Wrapper with Slider */}
              <div className="relative overflow-hidden min-h-[350px]">
                <AnimatePresence custom={direction} mode="wait">
                  <motion.div
                    key={step}
                    custom={direction}
                    variants={wizardVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{
                      x: { type: "spring", stiffness: 300, damping: 30 },
                      opacity: { duration: 0.2 }
                    }}
                    className="w-full absolute inset-0 pb-4 overflow-y-auto hide-scrollbar"
                  >
                    {/* ─ STEP 1: Personal Info ──────────────────────────── */}
                    {step === 1 && (
                      <div className="space-y-4">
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
                            <div className="flex overflow-hidden relative rounded-xl border border-white/10 bg-white/5 backdrop-blur-md focus-within:border-[var(--accent)] transition-all duration-200" style={{ height: '54px' }}>
                              <span className="px-4 flex items-center text-sm font-black border-r border-white/10 text-white/70 bg-black/20"
                                    dir="ltr">
                                +967
                              </span>
                              <input 
                                type="tel" 
                                required 
                                value={phoneSuffix}
                                onChange={e => { const v = e.target.value.replace(/\D/g,''); if (v.length <= 9) setPhoneSuffix(v); }}
                                placeholder="7XXXXXXXX"
                                className="flex-1 bg-transparent px-4 py-2 focus:outline-none font-mono text-sm text-white placeholder-white/30"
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
                                className={`${inputClass} flex items-center justify-between px-5 cursor-pointer hover:border-[var(--accent)] m-0`}
                                style={{ height: '54px' }}
                              >
                                <span className="text-white/70 text-xs font-semibold truncate max-w-[75%]">
                                  {idPhotoUrl 
                                    ? (isAr ? '✅ تم اختيار صورة' : '✅ Image Selected') 
                                    : (isAr ? 'اختر ملف صورة...' : 'Choose image file...')}
                                </span>
                                <span className="bg-white/10 border border-white/20 hover:bg-white/20 text-[9px] font-black tracking-wider uppercase px-2.5 py-1.5 rounded-lg text-white transition-colors">
                                  {isAr ? 'رفع ملف' : 'Browse'}
                                </span>
                              </label>
                            </div>
                          </Field>
                        </div>
                      </div>
                    )}

                    {/* ─ STEP 2: Academic Info ─────────────────────────── */}
                    {step === 2 && (
                      <div className="space-y-4">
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
                              <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-white/50 text-xs`}>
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
                              <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-white/50 text-xs`}>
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
                              <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-white/50 text-xs`}>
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
                              <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-white/50 text-xs`}>
                                ▼
                              </div>
                            </div>
                          </Field>
                        </div>
                      </div>
                    )}

                    {/* ─ STEP 3: Security & OTP ──────────────────────────── */}
                    {step === 3 && (
                      <div className="space-y-6">
                        {/* OTP Section */}
                        <div className="p-6 rounded-2xl border border-white/10 bg-black/20 flex flex-col items-center justify-center text-center space-y-4 shadow-inner">
                          <p className="text-[11px] font-bold text-white/70 uppercase tracking-widest">
                            {isAr ? 'تأكيد الحساب (OTP)' : 'Account Verification (OTP)'}
                          </p>
                          <p className="text-sm text-white/90">
                            {isAr ? `قم بتوليد رمز التفعيل لرقمك: +967 ${phoneSuffix || 'XXXXXXXXX'}` : `Generate verification code for: +967 ${phoneSuffix || 'XXXXXXXXX'}`}
                          </p>
                          <button
                            type="button"
                            onClick={handleSendOTP}
                            disabled={timer > 0 || otpLoading}
                            className="bg-[#25D366] hover:bg-[#128C7E] disabled:bg-white/10 disabled:text-white/40 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 flex items-center gap-2 shadow-[0_0_15px_rgba(37,211,102,0.3)] disabled:shadow-none"
                          >
                            {otpLoading ? (
                              <span className="h-5 w-5 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                            ) : (
                              <>
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                                  <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/>
                                </svg>
                                {timer > 0 ? (isAr ? `إعادة الإرسال بعد ${timer}ث` : `Resend in ${timer}s`) : (isAr ? 'توليد الرمز' : 'Generate OTP')}
                              </>
                            )}
                          </button>

                          {otpSent && (
                            <div className="w-full mt-4">
                              <input
                                type="text"
                                maxLength="6"
                                placeholder="• • • • • •"
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                                className="w-full bg-white/5 border border-white/20 text-center text-2xl font-black tracking-[0.5em] text-[var(--accent)] py-4 rounded-xl focus:border-[var(--accent)] focus:outline-none transition-colors shadow-[0_0_20px_rgba(var(--accent-rgb),0.1)] focus:shadow-[0_0_30px_rgba(var(--accent-rgb),0.3)]"
                              />
                            </div>
                          )}
                        </div>

                        {/* Captcha Section */}
                        <div className="p-5 rounded-2xl border border-white/5 bg-white/2 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-inner">
                          <div className="text-center sm:text-left" style={{ textAlign: isAr ? 'right' : 'left' }}>
                            <p className="text-[10px] font-black uppercase mb-1 text-white/50">
                              {isAr ? 'أجب على السؤال الحسابي للتأكيد:' : 'Solve math challenge to confirm:'}
                            </p>
                            <p className="text-xl font-black tracking-wide text-[var(--accent)]">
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
                              className="w-24 bg-white/5 border border-white/20 text-center font-black text-lg py-3 rounded-xl focus:border-[var(--accent)] focus:outline-none text-white"
                            />
                            <button 
                              type="button" 
                              onClick={fetchCaptcha}
                              className="bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl flex items-center justify-center transition-colors"
                              style={{ width: '48px', height: '48px' }}
                              title={isAr ? 'تحديث السؤال' : 'Reload captcha'}
                            >
                              ↺
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Navigation Actions */}
              <div className="pt-6 mt-4 border-t border-white/10 flex items-center justify-between">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={prevStep}
                    className="px-6 py-3 rounded-xl border border-white/10 bg-white/5 text-white font-bold hover:bg-white/10 transition-colors text-sm"
                  >
                    {isAr ? 'السابق' : 'Back'}
                  </button>
                ) : (
                  <div /> // Placeholder to maintain flex layout
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)] text-white font-black shadow-[0_0_20px_rgba(0,0,0,0.5)] hover:shadow-[0_0_25px_var(--accent-glow)] transition-all text-sm flex items-center gap-2"
                  >
                    <span>{isAr ? 'التالي' : 'Next Step'}</span>
                    <span>{isAr ? '←' : '→'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-[var(--accent)] to-[var(--accent-dim)] text-white font-black shadow-[0_0_20px_rgba(0,0,0,0.5)] hover:shadow-[0_0_25px_var(--accent-glow)] transition-all text-sm flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>{isAr ? 'إنشاء الحساب' : 'Create Account'}</span>
                        <span>🚀</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Login Link */}
              <p className="text-center text-xs text-white/50 mt-6">
                {isAr ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
                <button 
                  type="button" 
                  onClick={() => navigate('/login')}
                  className="font-black underline underline-offset-4 hover:text-white transition-colors"
                  style={{ color: 'var(--accent)' }}
                >
                  {isAr ? 'تسجيل الدخول' : 'Sign in'}
                </button>
              </p>

            </div>

            {/* Back to gateway button */}
            <div className="text-center mt-6">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="text-[11px] font-black text-white/50 hover:text-white transition-colors duration-200 inline-flex items-center gap-1.5 uppercase tracking-wider"
              >
                <span>{isAr ? '←' : '→'}</span>
                <span>{isAr ? 'العودة لاختيار الجامعة' : 'Back to gateway'}</span>
              </button>
            </div>

          </div>
        </div>

        {/* Cinematic Footer signature */}
        <footer className="py-6 shrink-0 relative z-20">
          <DevSignature centered={true} />
        </footer>
      </div>
    </div>
  );
}
