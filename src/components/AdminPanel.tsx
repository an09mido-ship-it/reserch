/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { db } from '../lib/firebase';
import { collection, query, onSnapshot, doc, updateDoc, orderBy, serverTimestamp } from 'firebase/firestore';
import { UserCheck, UserX, Clock, Search, Shield, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UserData {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  status: 'pending' | 'approved' | 'blocked';
  accountStatus: 'pending_payment' | 'active' | 'banned';
  subscriptionStartDate?: any;
  lastRenewalDate?: any;
  updatedAt: any;
}

interface AdminPanelProps {
  onBack: () => void;
}

export function AdminPanel({ onBack }: AdminPanelProps) {
  const [users, setUsers] = React.useState<UserData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filter, setFilter] = React.useState<'all' | 'pending' | 'approved' | 'blocked' | 'needs_renewal'>('all');

  React.useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userData: UserData[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        userData.push({ ...data, uid: doc.id } as UserData);
      });
      // Sort manually in memory if needed
      setUsers(userData.sort((a, b) => {
        const dateA = a.updatedAt?.toMillis?.() || a.updatedAt?.seconds * 1000 || Date.now();
        const dateB = b.updatedAt?.toMillis?.() || b.updatedAt?.seconds * 1000 || Date.now();
        return dateB - dateA;
      }));
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleActivateSubscription = async (user: UserData) => {
    const isFirstTime = !user.subscriptionStartDate;
    try {
      const updates: any = {
        accountStatus: 'active',
        status: 'approved',
        lastRenewalDate: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (isFirstTime) {
        updates.subscriptionStartDate = serverTimestamp();
      }
      await updateDoc(doc(db, 'users', user.uid), updates);
    } catch (err) {
      console.error('Error activating subscription:', err);
      alert('فشل في تفعيل الاشتراك');
    }
  };

  const handleManualBan = async (uid: string) => {
    try {
      await updateDoc(doc(db, 'users', uid), { 
        accountStatus: 'banned',
        status: 'blocked',
        updatedAt: serverTimestamp() 
      });
    } catch (err) {
      console.error('Error banning user:', err);
      alert('فشل في حظر المستخدم');
    }
  };

  const getSubscriptionInfo = (user: UserData) => {
    if (!user.lastRenewalDate || user.accountStatus !== 'active') {
      return { daysUsed: 0, daysRemaining: 0, isExpired: user.accountStatus === 'banned' || user.accountStatus === 'pending_payment' };
    }
    const lastRenewal = user.lastRenewalDate.toMillis ? user.lastRenewalDate.toMillis() : (user.lastRenewalDate.seconds * 1000);
    const daysUsed = Math.floor((Date.now() - lastRenewal) / (1000 * 60 * 60 * 24));
    const daysRemaining = Math.max(0, 30 - daysUsed);
    return { daysUsed, daysRemaining, isExpired: daysUsed >= 30 };
  };

  const filteredUsers = users.filter(user => {
    const email = user.email || '';
    const displayName = user.displayName || '';
    const matchesSearch = email.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         displayName.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesFilter = filter === 'all' || user.status === filter;
    
    if (filter === 'needs_renewal') {
      const { daysRemaining, isExpired } = getSubscriptionInfo(user);
      matchesFilter = isExpired || daysRemaining <= 5 || user.accountStatus === 'pending_payment';
    }

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8" dir="rtl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <ArrowRight className="w-6 h-6 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-7 h-7 text-blue-600" />
              لوحة التحكم - إدارة المستخدمين
              <span className="text-sm font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full mr-2">
                {users.length} مستخدم
              </span>
            </h1>
            <p className="text-slate-500 text-sm mt-1">إدارة صلاحيات الوصول والموافقة على الحسابات الجديدة</p>
          </div>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl">
          {(['all', 'pending', 'approved', 'blocked', 'needs_renewal'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                filter === f ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'
              }`}
            >
              {f === 'all' ? 'الكل' : 
               f === 'pending' ? 'بانتظار الموافقة' : 
               f === 'approved' ? 'نشط' : 
               f === 'blocked' ? 'محظور' : 
               'محتاج تجديد'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="p-6 border-b border-slate-50 bg-slate-50/50">
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="البحث عن طريق البريد الإلكتروني أو الاسم..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-12 pl-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="border-b border-slate-50 text-slate-400 text-sm font-bold">
                <th className="px-6 py-4">المستخدم</th>
                <th className="px-6 py-4">البريد الإلكتروني</th>
                <th className="px-6 py-4">الحالة</th>
                <th className="px-6 py-4">الاشتراك المتبقي</th>
                <th className="px-6 py-4">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="w-8 h-8 border-3 border-blue-600/30 border-t-blue-600 rounded-full animate-spin mx-auto" />
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-medium">
                    لا يوجد مستخدمين يطابقون البحث
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.uid} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 font-bold">
                          {user.displayName?.charAt(0) || user.email?.charAt(0) || '?'}
                        </div>
                        <span className="font-bold text-slate-700">{user.displayName || 'بدون اسم'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-medium">{user.email}</td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        user.accountStatus === 'active' ? 'bg-emerald-50 text-emerald-600' :
                        user.accountStatus === 'banned' ? 'bg-rose-50 text-rose-600' :
                        'bg-amber-50 text-amber-600'
                      }`}>
                        {user.accountStatus === 'pending_payment' && <Clock className="w-3 h-3" />}
                        {user.accountStatus === 'active' && <UserCheck className="w-3 h-3" />}
                        {user.accountStatus === 'banned' && <UserX className="w-3 h-3" />}
                        {user.accountStatus === 'active' ? 'نشط' : user.accountStatus === 'banned' ? 'محظور' : 'بانتظار الدفع'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm">
                      {user.accountStatus === 'active' ? (
                        <div className="flex flex-col">
                          <span className={`font-bold ${getSubscriptionInfo(user).daysRemaining <= 5 ? 'text-rose-500' : 'text-blue-600'}`}>
                            {getSubscriptionInfo(user).daysRemaining} يوم متبقي
                          </span>
                          <span className="text-[10px] opacity-70">
                            منذ: {new Date(user.lastRenewalDate?.toMillis?.() || user.lastRenewalDate?.seconds * 1000).toLocaleDateString('ar-EG')}
                          </span>
                        </div>
                      ) : (
                        <span className="text-rose-400 font-medium">غير مفعل</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleActivateSubscription(user)}
                          className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-lg transition-all flex items-center gap-2 text-xs font-bold"
                          title="تفعيل / تجديد"
                        >
                          <UserCheck className="w-4 h-4" />
                          <span>تفعيل</span>
                        </button>
                        {user.accountStatus !== 'banned' && (
                          <button
                            onClick={() => handleManualBan(user.uid)}
                            className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg transition-all"
                            title="حظر"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
