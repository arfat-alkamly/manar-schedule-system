import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from './config';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import ThemeSwitcher from './ThemeSwitcher';
import Logo from './Logo';
import DevSignature from './DevSignature';
import { staticData, staticLevels } from './staticData';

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
  const location = useLocation();

  // Wizard State
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(0);

  // Form State
  const [fullName, setFullName] = useState(location.state?.googleName || '');
  const [email, setEmail] = useState(location.state?.googleEmail || '');
  const [password, setPassword] = useState('');
  const [phoneSuffix, setPhoneSuffix] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [idPhotoUrl, setIdPhotoUrl] = useState('');

  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedMajorId, setSelectedMajorId] = useState(localStorage.getItem('preselectedMajorId') || '');
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('');

  // Google Login Auth State
  const [googleIdToken, setGoogleIdToken] = useState(location.state?.googleIdToken || '');
  const [googleEmail, setGoogleEmail] = useState(location.state?.googleEmail || '');
  const [isGoogleLinked, setIsGoogleLinked] = useState(!!location.state?.googleIdToken);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [usePasswordAuth, setUsePasswordAuth] = useState(false);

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
  const selectedUniversitySlug = localStorage.getItem('selectedUniversitySlug') || 'almanar-college';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load static data locally
  const uniConfig = staticData[selectedUniversitySlug] || staticData['almanar-college'];
  const activeCollege = uniConfig.colleges?.find(c => c.id === parseInt(selectedCollegeId)) || uniConfig.colleges?.[0];

  const departmentsList = activeCollege?.departments || [];
  const activeDept = departmentsList.find(d => d.id === parseInt(selectedDeptId));
  const majorsList = activeDept?.majors || [];
  const groupsList = activeCollege?.groups || [];
  const levelsList = staticLevels;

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
    fetchCaptcha();
  }, []);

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
      const res = await axios.post(`${API_URL}/api/auth/send-otp`, { phone: formattedPhone, email: email });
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

  const handleGoogleSelect = (mockEmail, mockName) => {
    setGoogleEmail(mockEmail);
    setEmail(mockEmail);
    if (!fullName) setFullName(mockName);
    const mockToken = `mock_token_for_${mockEmail}_${encodeURIComponent(mockName)}`;
    setGoogleIdToken(mockToken);
    setIsGoogleLinked(true);
    setIsGoogleModalOpen(false);
    toast.success(isAr ? `تم ربط الحساب: ${mockEmail}` : `Linked Google Account: ${mockEmail}`);
  };

  const nextStep = () => {
    if (step === 1) {
      if (!fullName || !phoneSuffix || !idNumber) {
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
    
    if (!isGoogleLinked && !usePasswordAuth) {
      toast.error(isAr ? 'الرجاء ربط حساب Google الخاص بك للمتابعة' : 'Please link your Google account to proceed');
      return;
    }

    if (usePasswordAuth) {
      if (!email || !password || !otpSent || !otpCode) {
        toast.error(isAr ? 'الرجاء إدخال البريد الإلكتروني وكلمة المرور ورمز التحقق (OTP)' : 'Please enter email, password, and OTP code');
        return;
      }
      if (!captchaAnswer) {
        toast.error(isAr ? 'الرجاء حل التحقق البشري' : 'Please complete captcha');
        return;
      }
    }

    setLoading(true);
    setError(null);
    try {
      const payload = {
        fullName,
        email: isGoogleLinked ? googleEmail : email,
        password: usePasswordAuth ? password : undefined,
        phone: `+967${phoneSuffix}`,
        idNumber,
        idPhotoUrl: idPhotoUrl || undefined,
        majorId: majorsList.find(m => m.id === parseInt(selectedMajorId))?.name || selectedMajorId,
        levelId: levelsList.find(l => l.id === parseInt(selectedLevelId))?.name || selectedLevelId,
        groupId: groupsList.find(g => g.id === parseInt(selectedGroupId))?.name || selectedGroupId,
        collegeId: activeCollege?.name || selectedCollegeId,
        googleIdToken: isGoogleLinked ? googleIdToken : undefined,
        captchaAnswer: usePasswordAuth ? captchaAnswer : undefined,
        captchaChallengeId: usePasswordAuth ? captchaChallengeId : undefined,
        otpCode: usePasswordAuth ? otpCode : undefined,
      };

      const res = await axios.post(`${API_URL}/api/auth/register`, payload);
      if (res.data?.success) {
        const { token, user } = res.data;
        localStorage.setItem('manar_token', token);
        localStorage.setItem('manar_user', JSON.stringify(user));
        localStorage.setItem('student_profile', JSON.stringify({
          name: user.name,
          email: user.email,
          phone: `+967${phoneSuffix}`,
          idPhotoUrl: idPhotoUrl || '',
          department: departmentsList.find(d => d.id === parseInt(selectedDeptId))?.name || '',
          level: levelsList.find(l => l.id === parseInt(selectedLevelId))?.name || '',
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
      {/* Background Ambient Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-20 bg-cyan-500/20 animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none opacity-10 bg-purple-500/20 animate-pulse" style={{ animationDelay: '2s' }} />

      {/* ── LEFT SHOWCASE PANEL (Desktop only) ─────────────────────────── */}
      <div className="hidden md:flex md:col-span-4 lg:col-span-4 bg-black/40 border-r border-white/5 relative flex-col justify-between p-10 overflow-hidden select-none" style={{ borderRightColor: isAr ? 'transparent' : 'rgba(255,255,255,0.05)', borderLeftColor: isAr ? 'rgba(255,255,255,0.05)' : 'transparent', borderLeftWidth: isAr ? '1px' : '0px', borderRightWidth: isAr ? '0px' : '1px' }}>
        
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
              {selectedUniversityName ? selectedUniversityName : (isAr ? 'بوابة الطالب' : 'STUDENT PORTAL')}
            </span>
            <span className="text-[9px] font-bold tracking-wider text-[var(--text-secondary)]">
              {selectedCollegeName ? selectedCollegeName : (isAr ? 'بوابة الطالب الجامعي' : 'University Student Portal')}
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
                  {step === 3 && (isAr ? 'تأكيد الحساب والأمان' : 'Account Security & Auth')}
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
                          <Field label={isAr ? 'الاسم الكامل للزائر' : 'Full Name'}>
                            <input 
                              type="text" 
                              required 
                              value={fullName}
                              onChange={e => setFullName(e.target.value)}
                              placeholder={isAr ? 'الاسم الرباعي المعتمد' : 'Four-part full name'}
                              className={inputClass} 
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

                          <Field label={isAr ? 'الرقم الجامعي / الأكاديمي' : 'Student ID Number'}>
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
                                {departmentsList.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                              </select>
                              <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-white/50 text-xs`}>
                                ▼
                              </div>
                            </div>
                          </Field>

                          <Field label={isAr ? 'التخصص الدراسي' : 'Specialization'}>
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
                                {majorsList.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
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
                                {levelsList.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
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
                                {groupsList.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                              </select>
                              <div className={`absolute inset-y-0 ${isAr ? 'left-4' : 'right-4'} flex items-center pointer-events-none text-white/50 text-xs`}>
                                ▼
                              </div>
                            </div>
                          </Field>
                        </div>
                      </div>
                    )}

                    {/* ─ STEP 3: Security & Auth ──────────────────────────── */}
                    {step === 3 && (
                      <div className="space-y-6">
                        {!usePasswordAuth ? (
                          <div className="space-y-6">
                            {/* Google Auth Integration platform */}
                            <div className="p-8 rounded-3xl border border-white/10 bg-black/40 flex flex-col items-center justify-center text-center space-y-6 shadow-inner">
                              <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-2xl shadow-lg relative">
                                <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-500 opacity-20 blur-sm animate-pulse" />
                                🌐
                              </div>
                              <div className="space-y-1">
                                <h4 className="font-extrabold text-sm text-white">
                                  {isAr ? 'المتابعة ببريد Google الالكتروني' : 'Continue with Google Account'}
                                </h4>
                                <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-xs mx-auto">
                                  {isAr 
                                    ? 'انقر لربط حساب Google المثبت في جهازك. لن تحتاج إلى كلمة مرور أو كود تفعيل.'
                                    : 'Link the active Google account on your device to log in automatically without OTP or password.'}
                                </p>
                              </div>

                              {isGoogleLinked ? (
                                <div className="px-5 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center gap-2">
                                  <span>✅</span>
                                  <span>{isAr ? `مرتبط بـ: ${googleEmail}` : `Connected: ${googleEmail}`}</span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setIsGoogleModalOpen(true)}
                                  className="w-full max-w-xs py-3 rounded-xl bg-white text-black font-black text-xs hover:bg-gray-100 transition-all shadow-[0_4px_15px_rgba(255,255,255,0.15)] flex items-center justify-center gap-2.5"
                                >
                                  {/* Custom Google G-Logo */}
                                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                  </svg>
                                  <span>{isAr ? 'المتابعة باستخدام Google' : 'Continue with Google'}</span>
                                </button>
                              )}
                            </div>

                            <div className="text-center">
                              <button
                                type="button"
                                onClick={() => setUsePasswordAuth(true)}
                                className="text-[10px] text-white/40 hover:text-white underline underline-offset-4 tracking-wider uppercase font-black"
                              >
                                {isAr ? 'أو سجل بالطريقة التقليدية (بريد وكلمة مرور)' : 'Or register with Email and password'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            </div>

                            {/* OTP Section */}
                            <div className="p-5 rounded-2xl border border-white/10 bg-black/20 flex flex-col items-center justify-center text-center space-y-4 shadow-inner">
                              <p className="text-[11px] font-bold text-white/70 uppercase tracking-widest">
                                {isAr ? 'تأكيد الحساب (OTP)' : 'Account Verification (OTP)'}
                              </p>
                              <p className="text-xs text-white/90">
                                {isAr ? `توليد رمز التحقق للبريد: ${email || '...'}` : `Generate verification code for: ${email || '...'}`}
                              </p>
                              <button
                                type="button"
                                onClick={handleSendOTP}
                                disabled={timer > 0 || otpLoading || !email}
                                className="bg-[#25D366] hover:bg-[#128C7E] disabled:bg-white/10 disabled:text-white/40 text-white font-bold py-2.5 px-5 rounded-xl transition-all duration-300 flex items-center gap-2 shadow-[0_0_15px_rgba(37,211,102,0.3)] disabled:shadow-none text-xs"
                              >
                                {otpLoading ? (
                                  <span className="h-4 w-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                                ) : (
                                  <>
                                    <span>📩</span>
                                    {timer > 0 ? (isAr ? `إعادة الإرسال بعد ${timer}ث` : `Resend in ${timer}s`) : (isAr ? 'إرسال الرمز' : 'Send Code')}
                                  </>
                                )}
                              </button>

                              {otpSent && (
                                <div className="w-full mt-2">
                                  <input
                                    type="text"
                                    maxLength="6"
                                    placeholder="• • • • • •"
                                    value={otpCode}
                                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                                    className="w-full bg-white/5 border border-white/20 text-center text-xl font-black tracking-[0.5em] text-[var(--accent)] py-3 rounded-xl focus:border-[var(--accent)] focus:outline-none transition-colors"
                                  />
                                </div>
                              )}
                            </div>

                            {/* Captcha Section */}
                            <div className="p-4 rounded-2xl border border-white/5 bg-white/2 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-inner">
                              <div style={{ textAlign: isAr ? 'right' : 'left' }}>
                                <p className="text-[9px] font-black uppercase mb-1 text-white/50">
                                  {isAr ? 'أجب على السؤال الحسابي:' : 'Solve math challenge:'}
                                </p>
                                <p className="text-lg font-black tracking-wide text-[var(--accent)]">
                                  {captchaQuestion || '…'}
                                </p>
                              </div>
                              <div className="flex gap-2 items-center w-full sm:w-auto shrink-0 justify-center">
                                <input
                                  type="number"
                                  required
                                  placeholder="?"
                                  value={captchaAnswer}
                                  onChange={e => setCaptchaAnswer(e.target.value)}
                                  className="w-20 bg-white/5 border border-white/20 text-center font-black text-md py-2.5 rounded-xl focus:border-[var(--accent)] focus:outline-none text-white"
                                />
                                <button 
                                  type="button" 
                                  onClick={fetchCaptcha}
                                  className="bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl flex items-center justify-center transition-colors"
                                  style={{ width: '40px', height: '40px' }}
                                  title={isAr ? 'تحديث' : 'Reload'}
                                >
                                  ↺
                                </button>
                              </div>
                            </div>

                            <div className="text-center pt-2">
                              <button
                                type="button"
                                onClick={() => setUsePasswordAuth(false)}
                                className="text-[10px] text-white/40 hover:text-white underline underline-offset-4 tracking-wider uppercase font-black"
                              >
                                {isAr ? 'العودة لربط حساب Google' : 'Back to Google link'}
                              </button>
                            </div>
                          </div>
                        )}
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
                  <div />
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
                    id="customGoogleEmail"
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500 mb-3"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const emailInput = document.getElementById('customGoogleEmail');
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
