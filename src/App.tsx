/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, db, isConfigured } from './lib/firebase';
import { collection, addDoc, serverTimestamp, doc, onSnapshot } from 'firebase/firestore';
import { Login } from './components/Login';
import { AdminPanel } from './components/AdminPanel';
import { 
  Database, Search, ShieldCheck, Zap, RefreshCcw, Car, 
  WifiOff, LogOut, User as UserIcon, AlertTriangle, Settings, 
  Shield, Clock, Ban 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileUploader } from './components/FileUploader';
import { ColumnConfirmation } from './components/ColumnConfirmation';
import { SearchInterface } from './components/SearchInterface';
import { ResultsDisplay } from './components/ResultsDisplay';
import { detectPlateColumn } from './utils/columnDetection';
import { normalizePlate } from './utils/plateNormalization';
import { type MasterData, type SearchResult, type UserProfile } from './types';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { updateDoc } from 'firebase/firestore';

export default function App() {
  const [user, setUser] = React.useState<User | null>(null);
  const [userProfile, setUserProfile] = React.useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = React.useState(true);
  const [isAdminView, setIsAdminView] = React.useState(false);
  const [masterData, setMasterData] = React.useState<MasterData | null>(null);
  const [tempData, setTempData] = React.useState<{ data: any[], headers: string[] } | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [results, setResults] = React.useState<SearchResult[] | null>(null);
  const [isSearching, setIsSearching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isOffline, setIsOffline] = React.useState(!navigator.onLine);

  React.useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setUser(user);
      
      if (user) {
        const isAdminEmail = user.email?.toLowerCase().trim() === 'ahmedschoolp@gmail.com';
        
        // Optimistic setup for everyone to ensure immediate response
        // Non-admins will see the blocked/subscription screen instantly
        setUserProfile({
          uid: user.uid,
          role: isAdminEmail ? 'admin' : 'user',
          status: isAdminEmail ? 'approved' : 'blocked',
          lastSessionId: sessionStorage.getItem('plate_matcher_session') || ''
        });

        // Listen to user profile for real-time updates (approval, blocking, session)
        const userDocRef = doc(db, 'users', user.uid);
        unsubscribeProfile = onSnapshot(userDocRef, async (docSnap) => {
          const isAdminEmail = user.email?.toLowerCase().trim() === 'ahmedschoolp@gmail.com';
          
          if (docSnap.exists()) {
            const profile = docSnap.data() as UserProfile;
            
            // Check for subscription expiration (30 days)
            if (profile.accountStatus === 'active' && profile.lastRenewalDate && !isAdminEmail) {
              const lastRenewal = profile.lastRenewalDate.toMillis ? profile.lastRenewalDate.toMillis() : (profile.lastRenewalDate.seconds * 1000);
              const now = Date.now();
              const daysDiff = (now - lastRenewal) / (1000 * 60 * 60 * 24);
              
              if (daysDiff >= 30) {
                // Auto-ban if expired
                await updateDoc(userDocRef, {
                  accountStatus: 'banned',
                  updatedAt: serverTimestamp()
                });
                return; // Let the next snapshot handle it
              }
            }

            const effectiveRole = isAdminEmail ? 'admin' : (profile.role || 'user');
            
            // Determine status based on accountStatus
            let effectiveStatus: 'approved' | 'blocked' | 'pending' = 'blocked';
            
            if (isAdminEmail || profile.accountStatus === 'active') {
              effectiveStatus = 'approved';
            } else if (profile.accountStatus === 'banned' || profile.accountStatus === 'pending_payment') {
              effectiveStatus = 'blocked';
            } else {
              // Fallback to legacy status if accountStatus is not set yet
              effectiveStatus = profile.status === 'approved' ? 'approved' : 'blocked';
            }

            setUserProfile({
              ...profile,
              role: effectiveRole,
              status: effectiveStatus
            });
            
            // Session tracking
            const localSessionId = sessionStorage.getItem('plate_matcher_session');
            if (profile.lastSessionId && localSessionId && profile.lastSessionId !== localSessionId && !isAdminEmail) {
              signOut(auth);
              alert('تم تسجيل الدخول من جهاز آخر. سيتم تسجيل خروجك.');
            }
          } else {
            // Document doesn't exist yet - default to blocked for non-admins
            setUserProfile({
              uid: user.uid,
              role: isAdminEmail ? 'admin' : 'user',
              status: isAdminEmail ? 'approved' : 'blocked',
              lastSessionId: sessionStorage.getItem('plate_matcher_session') || ''
            });
          }
        }, (error) => {
          console.error("Profile listener error:", error);
          // If offline and no cached profile, show blocked/loading state
          const isAdminEmail = user.email?.toLowerCase().trim() === 'ahmedschoolp@gmail.com';
          if (!userProfile) {
            setUserProfile({
              uid: user.uid,
              role: isAdminEmail ? 'admin' : 'user',
              status: isAdminEmail ? 'approved' : 'blocked',
              lastSessionId: sessionStorage.getItem('plate_matcher_session') || ''
            });
          }
        });
      } else {
        setUserProfile(null);
        if (unsubscribeProfile) {
          unsubscribeProfile();
          unsubscribeProfile = null;
        }
      }
      
      setAuthLoading(false);
    });

    // Pre-load worker to ensure it's cached for offline use
    const worker = new Worker(new URL('./workers/excelWorker.ts', import.meta.url), { type: 'module' });
    worker.terminate();

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleLogout = () => signOut(auth);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
          <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4">إعداد Firebase مطلوب</h2>
          <p className="text-slate-500 mb-8 leading-relaxed">
            يرجى إضافة مفاتيح Firebase في قائمة الإعدادات (Settings) لتتمكن من استخدام ميزات تسجيل الدخول وقاعدة البيانات.
          </p>
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl text-right text-sm">
            <div className="flex items-center gap-2 text-slate-600">
              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
              <span>افتح قائمة Settings في الأعلى</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
              <span>انتقل إلى قسم Secrets</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
              <span>أضف المفاتيح الموجودة في ملف .env.example</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  // Prevent accessing the app if profile is not loaded yet
  if (!userProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium">جاري التحقق من صلاحيات الحساب...</p>
        </div>
      </div>
    );
  }

  const isAdmin = userProfile.role === 'admin' || user.email?.toLowerCase().trim() === 'ahmedschoolp@gmail.com';

  if (userProfile.status === 'blocked' && !isAdmin) {
    const isExpired = userProfile.accountStatus === 'banned';
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-8 text-center border border-slate-100 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-2 bg-rose-500" />
          
          <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-8 animate-pulse">
            <Ban className="w-10 h-10" />
          </div>
          
          <h2 className="text-3xl font-black text-slate-900 mb-6">
            {isExpired ? 'انتهت مدة الاشتراك' : 'تفعيل الحساب مطلوب'}
          </h2>
          
          <div className="space-y-6 mb-8 text-lg leading-relaxed text-slate-700">
            <p className="font-bold text-rose-600 bg-rose-50 py-3 rounded-xl px-4">
              {isExpired ? 'عذراً، انتهت صلاحية اشتراكك. يرجى التجديد للمتابعة.' : 'حسابك لسه مش مفعّل، ادفع الاشتراك للدخول للموقع'}
            </p>
            <p className="text-slate-500 font-medium">
              للاشتراك أو التجديد والتواصل مع الإدارة عبر الواتساب:
            </p>
            <a 
              href="https://wa.me/201019260891" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 text-2xl font-black text-emerald-600 hover:text-emerald-700 transition-colors bg-emerald-50 px-6 py-4 rounded-2xl border-2 border-emerald-100"
            >
              <span>01019260891</span>
              <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping" />
            </a>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleLogout}
              className="w-full py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black rounded-2xl transition-all flex items-center justify-center gap-2"
            >
              <LogOut className="w-5 h-5" />
              تسجيل الخروج
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (userProfile.status === 'pending' && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
          <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Clock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4">الحساب بانتظار الموافقة</h2>
          <p className="text-slate-500 mb-8 leading-relaxed">
            مرحباً {user.displayName}، تم إنشاء حسابك بنجاح. يرجى الانتظار حتى يتم تفعيل حسابك من قبل الإدارة لتتمكن من استخدام المنصة.
          </p>
          <button
            onClick={handleLogout}
            className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    );
  }

  if (isAdminView && userProfile?.role === 'admin') {
    return <AdminPanel onBack={() => setIsAdminView(false)} />;
  }

  const handleMasterFileSelect = (file: File) => {
    setIsProcessing(true);
    setProgress(0);
    setError(null);

    const worker = new Worker(new URL('./workers/excelWorker.ts', import.meta.url), { type: 'module' });
    
    worker.postMessage({ 
      file, 
      type: file.name.split('.').pop()?.toLowerCase() 
    });

    worker.onmessage = (e) => {
      const { type, payload } = e.data;
      if (type === 'PROGRESS') {
        setProgress(payload || 10); // Show at least something started
      } else if (type === 'SUCCESS') {
        setProgress(100);
        setTempData(payload);
        setIsProcessing(false);
        worker.terminate();
      } else if (type === 'ERROR') {
        setError(payload);
        setIsProcessing(false);
        worker.terminate();
      }
    };
  };

  const finalizeMasterData = (column: string) => {
    if (!tempData) return;
    setIsProcessing(true);
    setProgress(0);

    // Build Index
    const plateIndexMap = new Map<string, number[]>();
    const normalizedRows = tempData.data.map((row, idx) => {
      const plate = row[column];
      const normalized = normalizePlate(plate);
      if (normalized) {
        const existing = plateIndexMap.get(normalized) || [];
        existing.push(idx);
        plateIndexMap.set(normalized, existing);
      }
      return { ...row, normalized_plate: normalized };
    });

    setMasterData({
      headers: tempData.headers,
      rows: normalizedRows,
      plateIndexMap,
      plateColumn: column
    });

    setTempData(null);
    setIsProcessing(false);
  };

  const handleManualSearch = (plates: string[]) => {
    if (!masterData || !user) return;
    setIsSearching(true);
    
    setTimeout(async () => {
      const searchResults: SearchResult[] = [];
      plates.forEach(plate => {
        const normalized = normalizePlate(plate);
        const indices = masterData.plateIndexMap.get(normalized);
        if (indices) {
          indices.forEach(idx => {
            searchResults.push({
              plate,
              found: true,
              data: masterData.rows[idx]
            });
          });
        }
      });
      
      // Save search summary to history
      try {
        await addDoc(collection(db, 'search_history'), {
          userId: user.uid,
          timestamp: serverTimestamp(),
          plateCount: plates.length,
          matchesFound: searchResults.length
        });
      } catch (err) {
        console.error('Error saving history:', err);
      }

      setResults(searchResults);
      setIsSearching(false);
    }, 100);
  };

  const handleFileSearch = async (file: File) => {
    if (!masterData) return;
    setIsSearching(true);

    try {
      let platesToSearch: string[] = [];
      const extension = file.name.split('.').pop()?.toLowerCase();

      if (extension === 'xlsx' || extension === 'xls') {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer);
        const data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]) as any[];
        // Find first column or specific plate column
        const headers = Object.keys(data[0] || {});
        const plateCol = detectPlateColumn(headers) || headers[0];
        platesToSearch = data.map(r => String(r[plateCol]));
      } else if (extension === 'csv') {
        const text = await file.text();
        const parsed = Papa.parse(text, { header: true });
        const headers = parsed.meta.fields || [];
        const plateCol = detectPlateColumn(headers) || headers[0];
        platesToSearch = (parsed.data as any[]).map(r => String(r[plateCol]));
      }

      handleManualSearch(platesToSearch);
    } catch (err) {
      setError("فشل في قراءة ملف البحث");
      setIsSearching(false);
    }
  };

  const resetAll = () => {
    setMasterData(null);
    setTempData(null);
    setResults(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900" dir="rtl">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-200">
              <Car className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">محترف مطابقة اللوحات</h1>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold -mt-0.5">تدقيق بيانات آمن</p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-6">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">
              <ShieldCheck className="w-3 h-3" />
              جاهز للعمل بدون إنترنت
            </div>
            {isOffline && (
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">
                <WifiOff className="w-3 h-3" />
                وضع غير متصل
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              معالجة داخل المتصفح 100%
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Zap className="w-4 h-4 text-amber-500" />
              معالجة فورية
            </div>
          </div>

          {masterData && (
            <button
              onClick={resetAll}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
              title="إعادة تعيين قاعدة البيانات"
            >
              <RefreshCcw className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-4">
            {userProfile?.role === 'admin' && (
              <button
                onClick={() => setIsAdminView(true)}
                className="p-2 hover:bg-blue-50 rounded-lg transition-colors text-blue-600 group"
                title="لوحة الإدارة"
              >
                <Shield className="w-5 h-5 transition-transform group-hover:scale-110" />
              </button>
            )}
            <div className="hidden md:flex flex-col items-end">
              <span className="text-xs font-bold text-slate-900">{user.displayName || 'مستخدم'}</span>
              <span className="text-[10px] text-slate-500">{user.email}</span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 hover:bg-rose-50 rounded-lg transition-colors text-slate-400 hover:text-rose-600 group"
              title="تسجيل الخروج"
            >
              <LogOut className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 md:py-12">
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl mb-8 text-sm font-medium flex items-center gap-3"
            >
              <Database className="w-4 h-4" />
              {error}
            </motion.div>
          )}

          {!masterData && !tempData && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto"
            >
              <div className="text-center mb-12">
                <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
                  طابق بيانات اللوحات في ثوانٍ.
                </h2>
                <p className="text-lg text-slate-500">
                  قم برفع قاعدة البيانات الرئيسية للبدء. كل شيء يبقى في متصفحك، مما يحافظ على خصوصية وأمان بياناتك.
                </p>
              </div>
              
              <FileUploader
                onFileSelect={handleMasterFileSelect}
                isLoading={isProcessing}
                progress={progress}
                label="الخطوة 1: رفع قاعدة البيانات الرئيسية"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-16 text-right">
                <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                  <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4">
                    <Database className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold mb-1 text-slate-900">حجم بيانات ضخم</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">تتيح الفهرسة الذكية سرعة بحث فائقة حتى مع ملايين الصفوف.</p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                  <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold mb-1 text-slate-900">الخصوصية أولاً</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">لا تغادر البيانات جهاز الكمبيوتر الخاص بك أبداً. لا نستخدم خوادم لمعالجة ملفاتك.</p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                  <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mb-4">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold mb-1 text-slate-900">منطق ذكي</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">توحيد تلقائي للأرقام والحروف العربية والتنسيقات الإقليمية.</p>
                </div>
              </div>
            </motion.div>
          )}

          {tempData && (
            <motion.div
              key="step-confirm"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="max-w-3xl mx-auto"
            >
              <ColumnConfirmation
                headers={tempData.headers}
                detectedColumn={detectPlateColumn(tempData.headers)}
                onConfirm={finalizeMasterData}
              />
            </motion.div>
          )}

          {masterData && !results && (
            <motion.div
              key="step-search"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="text-right">
                  <h2 className="text-2xl font-bold text-slate-900">قاعدة البيانات جاهزة</h2>
                  <p className="text-slate-500">
                    تمت فهرسة <span className="font-bold text-blue-600">{masterData.rows.length.toLocaleString()}</span> سجل من عمود <span className="font-semibold text-slate-700">{masterData.plateColumn}</span>
                  </p>
                </div>
                <div className="px-4 py-2 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-200">
                  النظام جاهز
                </div>
              </div>

              <SearchInterface
                onManualSearch={handleManualSearch}
                onFileSearch={handleFileSearch}
                isSearching={isSearching}
              />
            </motion.div>
          )}

          {results && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-slate-900">نتائج المطابقة</h2>
                <div className="text-sm font-medium text-slate-500">
                  تم البحث في {new Date().toLocaleTimeString('ar-EG')}
                </div>
              </div>
              <ResultsDisplay
                results={results}
                onReset={() => setResults(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-auto py-8 border-t border-slate-200 text-center text-sm text-slate-400 font-medium">
        &copy; {new Date().getFullYear()} محترف مطابقة اللوحات. جميع المعالجات تتم محلياً.
      </footer>
    </div>
  );
}
