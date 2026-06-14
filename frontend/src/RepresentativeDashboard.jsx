import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { API_URL } from './config';
import { useNavigate } from 'react-router-dom';

export default function RepresentativeDashboard() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [targetGroupId, setTargetGroupId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('manar_token');
      const headers = { Authorization: `Bearer ${token}` };

      const [studentsRes, groupsRes] = await Promise.all([
        axios.get(`${API_URL}/api/representative/students`, { headers }),
        axios.get(`${API_URL}/api/groups`, { headers })
      ]);

      if (studentsRes.data?.success) {
        setStudents(studentsRes.data.data);
      }
      
      if (groupsRes.data?.success) {
        // Only show groups that make sense or all groups for the college.
        // We'll show all groups returned by the endpoint (which are filtered by college if we pass it, but standard groups endpoint returns all for the tenant)
        setGroups(groupsRes.data.data);
      }
    } catch (err) {
      console.error('Error fetching rep data:', err);
      toast.error(isAr ? 'فشل تحميل البيانات' : 'Failed to load data');
      if (err.response?.status === 403) {
        navigate('/student/home'); // Not a rep
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const toggleStudentSelection = (studentId) => {
    if (selectedStudents.includes(studentId)) {
      setSelectedStudents(selectedStudents.filter(id => id !== studentId));
    } else {
      setSelectedStudents([...selectedStudents, studentId]);
    }
  };

  const toggleAll = () => {
    if (selectedStudents.length === students.length && students.length > 0) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(students.map(s => s.id));
    }
  };

  const handleAssign = async () => {
    if (selectedStudents.length === 0) {
      toast.error(isAr ? 'يرجى تحديد طالب واحد على الأقل' : 'Please select at least one student');
      return;
    }

    try {
      setAssigning(true);
      const token = localStorage.getItem('manar_token');
      const payload = {
        studentIds: selectedStudents,
        groupId: targetGroupId ? parseInt(targetGroupId) : null
      };

      const res = await axios.post(`${API_URL}/api/representative/assign`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data?.success) {
        toast.success(isAr ? `تم توزيع ${res.data.updatedCount} طالب بنجاح` : `Successfully assigned ${res.data.updatedCount} students`);
        setSelectedStudents([]);
        setTargetGroupId('');
        fetchDashboardData(); // Refresh list
      }
    } catch (err) {
      console.error('Assign error:', err);
      toast.error(isAr ? 'فشل توزيع الطلاب' : 'Failed to assign students');
    } finally {
      setAssigning(false);
    }
  };

  const unassignedCount = students.filter(s => !s.groupId).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      dir={isAr ? 'rtl' : 'ltr'}
      className="flex-1 w-full p-4 md:p-8 space-y-6 max-w-6xl mx-auto"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(to right, var(--accent), var(--accent-2, var(--accent)))' }}>
            {isAr ? 'لوحة المندوب - توزيع الطلاب' : 'Representative Dashboard - Student Distribution'}
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            {isAr ? 'قم بتوزيع طلاب تخصصك ومستواك على الشعب الدراسية' : 'Assign students in your major and level to groups'}
          </p>
        </div>
        
        <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-4 py-2 rounded-xl">
          <span className="text-2xl font-black text-amber-400">{unassignedCount}</span>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest leading-tight">
            {isAr ? 'طالب غير موزع' : 'Unassigned Students'}
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Left Col: Actions */}
        <div className="lg:col-span-1 space-y-4">
          <div className="frosted-panel rounded-2xl p-5 space-y-4 shadow-xl border border-[var(--border-color)]">
            <h3 className="text-sm font-black uppercase tracking-wider text-[var(--accent)]">
              {isAr ? 'إجراءات التوزيع' : 'Assignment Actions'}
            </h3>
            
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 block">
                {isAr ? 'اختر الشعبة الهدف:' : 'Select Target Group:'}
              </label>
              <select
                value={targetGroupId}
                onChange={e => setTargetGroupId(e.target.value)}
                className="w-full cmd-input p-3 text-sm font-bold cursor-pointer"
              >
                <option value="">{isAr ? '-- إلغاء التوزيع (إزالة الشعبة) --' : '-- Unassign (Remove Group) --'}</option>
                {groups.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>

            <div className="pt-2 border-t border-white/5">
              <p className="text-[10px] text-gray-400 mb-3 font-semibold">
                {isAr ? `الطلاب المحددين: ${selectedStudents.length}` : `Selected Students: ${selectedStudents.length}`}
              </p>
              <button
                onClick={handleAssign}
                disabled={assigning || selectedStudents.length === 0}
                className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all duration-200 ${
                  assigning || selectedStudents.length === 0
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                    : 'btn-neon shadow-[0_0_15px_var(--accent-glow)]'
                }`}
              >
                {assigning 
                  ? (isAr ? 'جاري التوزيع...' : 'Assigning...') 
                  : (isAr ? 'تأكيد التوزيع' : 'Confirm Assignment')}
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Student List */}
        <div className="lg:col-span-2">
          <div className="frosted-panel rounded-2xl overflow-hidden border border-[var(--border-color)] flex flex-col h-[600px]">
            <div className="p-4 border-b border-white/5 bg-white/2 flex justify-between items-center">
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                {isAr ? 'قائمة طلاب دفعتك' : 'Your Cohort Students'}
              </h3>
              <button
                onClick={toggleAll}
                className="text-xs font-bold text-[var(--accent)] hover:text-white transition-colors"
              >
                {isAr ? 'تحديد الكل' : 'Select All'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {loading ? (
                <div className="flex justify-center items-center h-full">
                  <div className="h-8 w-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : students.length === 0 ? (
                <div className="flex justify-center items-center h-full text-gray-500 font-bold text-sm">
                  {isAr ? 'لا يوجد طلاب في دفعتك بعد' : 'No students in your cohort yet'}
                </div>
              ) : (
                <div className="space-y-1">
                  {students.map(student => {
                    const isSelected = selectedStudents.includes(student.id);
                    const isUnassigned = !student.groupId;
                    return (
                      <div
                        key={student.id}
                        onClick={() => toggleStudentSelection(student.id)}
                        className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all duration-200 border ${
                          isSelected 
                            ? 'bg-[var(--accent-dim)] border-[var(--accent)]' 
                            : 'bg-white/5 border-transparent hover:bg-white/10'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                          isSelected ? 'bg-[var(--accent)] border-[var(--accent)] text-black' : 'border-gray-500 bg-transparent'
                        }`}>
                          {isSelected && <span className="text-xs font-black">✓</span>}
                        </div>
                        
                        <div className="flex-1 min-w-0 flex items-center justify-between">
                          <div>
                            <p className={`text-sm font-bold truncate ${isSelected ? 'text-white' : 'text-gray-200'}`}>
                              {student.name}
                            </p>
                            <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                              {student.idNumber}
                            </p>
                          </div>
                          
                          <div className="shrink-0 text-right">
                            {isUnassigned ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2 py-1 rounded-md">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                                {isAr ? 'غير موزع' : 'Unassigned'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2 py-1 rounded-md">
                                {student.group?.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </motion.div>
  );
}
