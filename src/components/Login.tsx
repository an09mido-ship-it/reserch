/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { auth, db, googleProvider } from '../lib/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { LogIn, UserPlus, Mail, Lock, User as UserIcon, AlertCircle, Car, Chrome, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function isRunningInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch (e) {
    return true;
  }
}

export function Login() {
  const [isLogin, setIsLogin] = React.useState(true);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  const ADMIN_EMAIL = 'ahmedschoolp@gmail.com';

  const handleUserSetup = async (user: any) => {
    try {
      const userRef = doc(db, 'users', user.uid);
      const sessionId = crypto.randomUUID();
      sessionStorage.setItem('plate_matcher_session', sessionId);

      const userEmail = user.email?.toLowerCase().trim();
      const isAdmin = userEmail === ADMIN_EMAIL.toLowerCase().trim();

      // Attempt to get existing data
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (e: any) {
        console.error('Firestore getDoc error:', e.code, e.message);
        throw e;
      }

      if (!userSnap.exists()) {
        const userData: any = {
          uid: user.uid,
          email: user.email?.toLowerCase().trim() || '',
          displayName: user.displayName || name || 'مستخدم',
          lastSessionId: sessionId,
          updatedAt: serverTimestamp(),
          role: isAdmin ? 'admin' : 'user',
          status: isAdmin ? 'approved' : 'blocked',
          accountStatus: isAdmin ? 'active' : 'pending_payment'
        };
        try {
          await setDoc(userRef, userData);
          console.log('User profile created successfully.');
        } catch (e: any) {
          console.error('Firestore setDoc (create) error:', e.code, e.message);
          throw e;
        }
      } else {
        const existingData = userSnap.data();
        const updateData: any = {
          lastSessionId: sessionId,
          updatedAt: serverTimestamp(),
          displayName: user.displayName || name || existingData.displayName || 'مستخدم',
        };
        try {
          await updateDoc(userRef, updateData);
          console.log('User profile updated successfully.');
        } catch (e: any) {
          console.error('Firestore updateDoc error:', e.code, e.message);
          throw e;
        }
      }
    } catch (err: any) {
      console.error('User setup error:', err.code, err.message);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isRunningInIframe()) {
      setError('لدواعي أمنية، يرجى فتح التطبيق في نافذة جديدة (Open in New Tab) لتسجيل الدخول بواسطة جوجل.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await handleUserSetup(result.user);
    } catch (err: any) {
      console.error("Google SignIn Error:", err);
      if (err.code === 'auth/operation-not-allowed') {
        setError('تسجيل الدخول بواسطة جوجل غير مفعل. يرجى تفعيله من إعدادات Firebase Authentication.');
      } else if (err.code === 'auth/unauthorized-domain') {
        setError('هذا النطاق غير مصرح به في إعدادات Firebase. يرجى إضافة النطاق الحالي إلى "Authorized domains" في وحدة تحكم Firebase.');
      } else if (err.message && err.message.includes('اتصال')) {
        setError(err.message);
      } else {
        setError(`فشل تسجيل الدخول بواسطة جوجل: ${err.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (isLogin) {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        await handleUserSetup(credential.user);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        await handleUserSetup(userCredential.user);
      }
    } catch (err: any) {
      if (err.message && err.message.includes('اتصال')) {
        setError(err.message);
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('تسجيل الدخول بالبريد الإلكتروني غير مفعل. يرجى تفعيله من إعدادات Firebase Authentication.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('البريد الإلكتروني مستخدم بالفعل');
      } else if (err.code === 'auth/weak-password') {
        setError('كلمة المرور ضعيفة جداً');
      } else {
        setError('حدث خطأ أثناء تسجيل الدخول');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden"
      >
        <div className="p-8 bg-blue-600 text-white text-center">
          <div className="inline-flex p-3 bg-white/20 rounded-2xl mb-4 backdrop-blur-sm">
            <Car className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">محترف مطابقة اللوحات</h1>
          <p className="text-blue-100 text-sm mt-1">نظام تدقيق البيانات الذكي</p>
        </div>

        <div className="p-8">
          <div className="flex bg-slate-100 p-1 rounded-xl mb-8">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                isLogin ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                !isLogin ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              إنشاء حساب
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-1.5"
                >
                  <label className="text-sm font-bold text-slate-700 block mr-1">الاسم الكامل</label>
                  <div className="relative">
                    <UserIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      required={!isLogin}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="أدخل اسمك هنا"
                      className="w-full pr-11 pl-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 block mr-1">البريد الإلكتروني</label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@mail.com"
                  className="w-full pr-11 pl-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-left"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 block mr-1">كلمة المرور</label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pr-11 pl-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-left"
                  dir="ltr"
                />
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col gap-3 p-3 bg-rose-50 text-rose-600 rounded-xl text-sm font-medium"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                {error.includes('نافذة جديدة') && (
                  <button
                    type="button"
                    onClick={() => window.open(window.location.href, '_blank')}
                    className="flex items-center justify-center gap-2 w-full py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-lg text-xs font-bold transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    فتح التطبيق في نافذة جديدة
                  </button>
                )}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 mt-4"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? <LogIn className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                  {isLogin ? 'تسجيل الدخول' : 'إنشاء الحساب'}
                </>
              )}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-slate-500 font-bold">أو</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-xl transition-all flex items-center justify-center gap-3"
            >
              <Chrome className="w-5 h-5 text-blue-500" />
              الدخول بواسطة جوجل
            </button>
          </form>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-400 font-medium leading-relaxed">
            من خلال الاستمرار، فإنك توافق على شروط الخدمة وسياسة الخصوصية الخاصة بنا. جميع البيانات يتم معالجتها بأمان.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
