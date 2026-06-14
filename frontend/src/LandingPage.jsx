import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { API_URL } from './config';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import Logo from './Logo';
import ThemeSwitcher from './ThemeSwitcher';
import { staticData } from './staticData';

export default function LandingPage() {
  const [universities, setUniversities] = useState([]);
  const [activeUniId, setActiveUniId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';

  useEffect(() => {
    const fetchTenants = async () => {
      setLoading(true);
      setError(null);
      try {
        let backendUrl = import.meta.env.VITE_API_URL;
        if (!backendUrl) {
          backendUrl = import.meta.env.PROD
            ? `${window.location.origin}/api`
            : `${window.location.protocol}//${window.location.hostname}:5000/api`;
        } else if (!backendUrl.endsWith('/api') && !backendUrl.endsWith('/api/')) {
          backendUrl = backendUrl.endsWith('/') ? `${backendUrl}api` : `${backendUrl}/api`;
        }
        const response = await axios.get(`${backendUrl}/tenants`);
        const rawResponse = response.data;
        console.log("🔍 SaaS Gateway Debug - Received Payload:", rawResponse);

        let extractedUniversities = [];
        if (Array.isArray(rawResponse)) {
          extractedUniversities = rawResponse;
        } else if (rawResponse && Array.isArray(rawResponse.data)) {
          extractedUniversities = rawResponse.data;
        } else if (rawResponse && rawResponse.success && Array.isArray(rawResponse.universities)) {
          extractedUniversities = rawResponse.universities;
        }

        setUniversities(extractedUniversities);
      } catch (err) {
        console.error('Failed to fetch tenants:', err);
        setError(isAr ? 'فشل الاتصال بالخادم. يرجى التأكد من اتصال الشبكة' : 'Connection error. Please check the network connection.');
        toast.error(isAr ? 'فشل تحميل البيانات' : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchTenants();
  }, [isAr]);

  const getSubItems = (uni) => {
    if (!uni) return [];
    if (uni.slug === 'almanar-college' || (uni.colleges && uni.colleges.length === 1)) {
      const staticUni = staticData[uni.slug];
      if (staticUni && staticUni.colleges && staticUni.colleges.length > 0) {
        const staticCollege = staticUni.colleges[0];
        const majors = [];
        if (staticCollege.departments) {
          staticCollege.departments.forEach(d => {
            if (d.majors) {
              d.majors.forEach(m => majors.push({ ...m, _type: 'major', _parentCollege: uni.colleges[0] }));
            }
          });
        }
        if (majors.length > 0) return majors;
      }
      return uni.colleges && uni.colleges.length > 0 ? [{ ...uni.colleges[0], _type: 'college' }] : [];
    } else if (uni.colleges && uni.colleges.length > 0) {
      return uni.colleges.map(c => ({ ...c, _type: 'college' }));
    }
    return [];
  };

  const handleUniClick = (uni) => {
    if (!uni) return;
    // Dynamically apply theme color
    if (uni.themeColor) {
      document.documentElement.style.setProperty('--accent', uni.themeColor);
      document.documentElement.style.setProperty('--accent-glow', `${uni.themeColor}33`);
      document.documentElement.style.setProperty('--accent-dim', `${uni.themeColor}1a`);
    } else {
      document.documentElement.style.setProperty('--accent', '#3b82f6');
      document.documentElement.style.setProperty('--accent-glow', 'rgba(59,130,246,0.2)');
      document.documentElement.style.setProperty('--accent-dim', 'rgba(59,130,246,0.1)');
    }

    const subItems = getSubItems(uni);
    if (subItems.length > 0) {
      setActiveUniId(activeUniId === uni.id ? null : uni.id);
    } else {
      handleCollegeSelect(uni, null);
    }
  };

  const handleSubItemSelect = (uni, item) => {
    if (item._type === 'major') {
      localStorage.setItem('preselectedMajorId', item.id);
      localStorage.setItem('preselectedMajorName', item.name);
      handleCollegeSelect(uni, item._parentCollege, '/register');
    } else {
      localStorage.removeItem('preselectedMajorId');
      localStorage.removeItem('preselectedMajorName');
      handleCollegeSelect(uni, item);
    }
  };

  const handleCollegeSelect = (uni, college, destination = '/login') => {
    if (!uni) return;
    localStorage.setItem('selectedUniversityId', uni.id);
    localStorage.setItem('selectedUniversityName', uni.name || '');
    localStorage.setItem('selectedUniversitySlug', uni.slug || '');
    localStorage.setItem('selectedUniversityThemeColor', uni.themeColor || '');
    
    if (uni.logoUrl) {
      localStorage.setItem('selectedUniversityLogo', uni.logoUrl);
    } else {
      localStorage.removeItem('selectedUniversityLogo');
    }
    
    if (college) {
      localStorage.setItem('selectedCollegeId', college.id);
      localStorage.setItem('selectedCollegeName', college.name || '');
    } else {
      localStorage.removeItem('selectedCollegeId');
      localStorage.setItem('selectedCollegeName', uni.name || '');
    }
    
    navigate(destination);
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#050505] text-[var(--text-primary)] flex flex-col items-center justify-center relative overflow-hidden font-urbanist selection:bg-[var(--accent)] selection:text-white transition-colors duration-700">
      
      {/* Background Ambient Effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px] mix-blend-screen pointer-events-none transition-colors duration-700 opacity-20" style={{ backgroundColor: 'var(--accent)' }} />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] rounded-full blur-[150px] mix-blend-screen pointer-events-none transition-colors duration-700 opacity-10" style={{ backgroundColor: 'var(--accent)' }} />
      
      {/* Top Utilities */}
      <div className="absolute top-6 right-6 z-50 flex items-center gap-4">
        <ThemeSwitcher />
        <button
          onClick={() => i18n.changeLanguage(isAr ? 'en' : 'ar')}
          className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs tracking-widest uppercase hover:bg-white/10 transition-all font-bold"
        >
          {isAr ? 'EN' : 'عربي'}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-4xl px-6 py-12 flex flex-col items-center">
        
        {/* Main Title */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-3">
            {isAr ? 'اختر بوابتك' : 'Select Your Portal'}
          </h1>
          <p className="text-[var(--text-secondary)] text-sm md:text-base">
            {isAr ? 'مرحباً بك في النظام المركزي الأكاديمي.' : 'Welcome to the Central Academic System.'}
          </p>
        </motion.div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 px-8 frosted-panel rounded-3xl border border-white/5 bg-white/2 max-w-md w-full text-center">
             <div className="w-12 h-12 rounded-full border-4 border-[var(--accent)] border-t-transparent animate-spin mb-6 mx-auto" />
             <p className="text-sm font-bold tracking-wide text-[var(--text-secondary)]">
               {isAr ? 'جاري الاتصال بالخادم الأكاديمي...' : 'Connecting to the central academic server...'}
             </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 px-8 frosted-panel rounded-3xl border border-red-500/20 bg-red-950/10 max-w-md w-full text-center">
             <div className="text-4xl mb-4">⚠️</div>
             <h3 className="text-lg font-black text-red-400 mb-2">
               {isAr ? 'فشل الاتصال' : 'Connection Failed'}
             </h3>
             <p className="text-sm text-red-300/85 mb-6 leading-relaxed">
               {error}
             </p>
             <button
               onClick={() => window.location.reload()}
               className="btn-ghost px-5 py-2.5 text-xs font-bold uppercase border border-red-500/30 text-red-300 hover:bg-red-500/20 rounded-full transition-all"
             >
               {isAr ? 'إعادة المحاولة' : 'Retry'}
             </button>
          </div>
        ) : universities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-8 frosted-panel rounded-3xl border border-white/5 bg-white/2 max-w-md w-full text-center">
             <div className="text-4xl mb-4">🗂️</div>
             <p className="text-sm font-bold text-[var(--text-secondary)] leading-relaxed">
               {isAr ? 'لا توجد جامعات مسجلة حالياً. يرجى إضافتها من لوحة الإدارة.' : 'No institutions registered currently. Please add them from the admin panel.'}
             </p>
          </div>
        ) : (
          <motion.div 
            initial="hidden"
            animate="show"
            variants={{
              hidden: { opacity: 0 },
              show: { opacity: 1, transition: { staggerChildren: 0.1 } }
            }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 w-full"
          >
            {(universities || []).map((uni) => (
              <motion.div 
                key={uni.id}
                variants={{
                  hidden: { opacity: 0, scale: 0.9 },
                  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 200, damping: 20 } }
                }}
                className="flex flex-col gap-3"
              >
                {/* Institution Card */}
                <button
                  onClick={() => handleUniClick(uni)}
                  className={`relative overflow-hidden flex flex-col items-center justify-center p-8 rounded-3xl border transition-all duration-300 group
                    ${activeUniId === uni.id 
                      ? 'bg-white/10 border-white/20 shadow-[0_0_40px_var(--accent-glow)] scale-[1.02]' 
                      : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/20 hover:shadow-[0_0_30px_var(--accent-glow)] hover:-translate-y-1'
                    }`}
                  style={{ minHeight: '220px' }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--accent-dim)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <div className="relative z-10 w-24 h-24 mb-4 flex items-center justify-center transition-transform duration-500 group-hover:scale-110">
                    {(() => {
                      const displayLogoUrl = uni.logoUrl || (staticData[uni.slug] && staticData[uni.slug].universityLogo);
                      return displayLogoUrl ? (
                        <motion.div 
                          className="relative w-full h-full rounded-[2rem] overflow-hidden bg-gradient-to-br from-white/10 to-black/40 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.6)] p-1.5 flex items-center justify-center"
                          whileHover={{ 
                            scale: 1.05, 
                            boxShadow: "0 10px 40px var(--accent-glow), inset 0 0 20px var(--accent-dim)",
                            borderColor: "var(--accent)"
                          }}
                          transition={{ duration: 0.6, type: "spring", stiffness: 100 }}
                        >
                          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--accent-dim)_0%,transparent_70%)] opacity-60 mix-blend-screen" />
                          <div className="relative w-full h-full rounded-[1.5rem] overflow-hidden bg-black/50 border border-white/5 shadow-inner flex items-center justify-center">
                            <motion.img 
                              src={displayLogoUrl} 
                              alt={uni.name} 
                              className="max-w-[85%] max-h-[85%] object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] z-10" 
                              whileHover={{ scale: 1.1 }}
                              transition={{ duration: 0.4 }}
                            />
                            <motion.div
                              className="absolute inset-0 pointer-events-none bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 z-20"
                              initial={{ left: '-150%' }}
                              animate={{ left: '150%' }}
                              transition={{
                                duration: 2.5,
                                ease: "easeInOut",
                                repeat: Infinity,
                                repeatDelay: 5
                              }}
                            />
                          </div>
                        </motion.div>
                      ) : (
                        <Logo size="lg" />
                      );
                    })()}
                  </div>
                  
                  <h2 className="relative z-10 text-lg font-black text-white/90 text-center tracking-wide group-hover:text-white">
                    {uni.name}
                  </h2>
                </button>

                {/* Sub-menu (Colleges or Majors) */}
                <AnimatePresence>
                  {activeUniId === uni.id && getSubItems(uni).length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, y: -10 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="flex flex-col gap-2 overflow-hidden"
                    >
                      {getSubItems(uni).map((item, idx) => (
                        <motion.button
                          key={`${item._type}-${item.id}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          onClick={() => handleSubItemSelect(uni, item)}
                          className="w-full text-left bg-black/40 border border-white/5 hover:border-[var(--accent)] hover:bg-[var(--accent-dim)] rounded-xl px-4 py-3 text-[13px] font-bold text-white/80 hover:text-white transition-all flex items-center justify-between group/item"
                        >
                          <span className="truncate pr-4">{item.name}</span>
                          <span className="text-[var(--accent)] opacity-0 -translate-x-2 transition-all duration-300 group-hover/item:opacity-100 group-hover/item:translate-x-0">
                            {isAr ? '←' : '→'}
                          </span>
                        </motion.button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Admin Portal Entry */}
        {!loading && !error && universities.length > 0 && (
          <motion.div
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ duration: 0.6, delay: 0.5 }}
             className="mt-16 text-center"
          >
             <button
                onClick={() => {
                  // Fallback to first uni if none selected
                  if (!localStorage.getItem('selectedUniversitySlug')) {
                    const firstUni = universities[0];
                    localStorage.setItem('selectedUniversityId', firstUni.id);
                    localStorage.setItem('selectedUniversitySlug', firstUni.slug || '');
                    localStorage.setItem('selectedUniversityName', firstUni.name || '');
                  }
                  navigate('/login?tab=FACULTY');
                }}
                className="px-8 py-3 rounded-full bg-white/5 border border-white/10 hover:bg-[var(--accent-dim)] hover:border-[var(--accent)] transition-all font-bold text-sm tracking-wider text-[var(--text-secondary)] hover:text-white shadow-[0_0_15px_transparent] hover:shadow-[0_0_20px_var(--accent-glow)]"
             >
                {isAr ? 'دخول الإدارة / الحسابات' : 'Admin & Staff Portal'}
             </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
