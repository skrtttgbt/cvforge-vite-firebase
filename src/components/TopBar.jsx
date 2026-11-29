import { useEffect, useState } from 'react';
import { subscribeViewNotifications, markViewNotificationRead } from '../services/firestoreService';
import { Bell } from "lucide-react";
import { useAuth } from '../contexts/AuthContext';
import ProfileAvatar from './ProfileAvatar';
import { profilePhoto } from '../utils/profilePhoto';

export default function TopBar({ title, subtitle, badge, employer = false }) {
  const { firebaseUser, userProfile, loading } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState('');
  useEffect(() => {
    setNotifications([]);
    setNotificationError('');
    if (employer || !firebaseUser?.uid) return;
    return subscribeViewNotifications(firebaseUser.uid, setNotifications, () => setNotificationError('Unable to load view notifications.'));
  }, [employer, firebaseUser?.uid]);
  const profileLoading = !employer && loading;
  const profile = employer ? { fullName:'Employer Viewer', targetRole:'HR / Recruiter Access' } : {
    fullName: userProfile?.fullName || firebaseUser?.displayName || 'User',
    targetRole: userProfile?.targetRole || 'ICT Job Seeker',
    imgUrl: profilePhoto(userProfile, firebaseUser),
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-7">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-ink">{title}</h1>

            {(badge || employer) && (
              <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-forge">
                {badge || "Employer View"}
              </span>
            )}
          </div>

          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-4">
          {!employer && <details className="relative">
            <summary className="flex cursor-pointer items-center gap-1" aria-label="Profile view notifications"><Bell size={20} /><span>{notifications.filter(item => !item.read).length}</span></summary>
            <div className="absolute right-0 z-30 mt-3 max-h-96 w-80 overflow-y-auto rounded-lg border bg-white p-4 shadow-lg">
              <h2 className="font-bold">Profile view notifications</h2>
              {notificationError && <p role="alert">{notificationError}</p>}
              {!notifications.length && !notificationError && <p className="mt-2 text-sm">No profile views yet.</p>}
              {notifications.slice(0,50).map(item => <div key={item.id} className="border-b py-3 text-sm">
                <p><b>{item.personnelName || 'Anonymous HR viewer'}</b>{item.companyName ? ' at '+item.companyName : ''} viewed your {item.accessType === 'Resume Only' ? 'resume' : item.accessType === 'Portfolio Only' ? 'profile / portfolio' : 'profile / resume'}.</p>
                <p className="text-xs text-slate-500">{item.createdAt?.toDate?.().toLocaleString() || 'Just now'} · Viewer details are self-reported</p>
                {!item.read && <button className="mt-1 text-forge" onClick={() => markViewNotificationRead(item.id).catch(() => setNotificationError('Unable to mark notification read.'))}>Mark read</button>}
              </div>)}
            </div>
          </details>}
          <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
            { !employer ? (
              <ProfileAvatar
                src={profile.imgUrl}
                alt={profile.fullName || "Profile"}
                className="h-10 w-10 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="grid h-10 w-10 place-items-center rounded-full bg-blue-100 text-xl">
                {employer ? "🏢" : "👨‍💻"}
              </div>
            )}

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-ink">
                {profileLoading
                  ? "Loading..."
                  : profile?.fullName || (employer ? "Employer Viewer" : "User")}
              </p>

              <p className="text-xs text-slate-500">
                {profileLoading
                  ? "Please wait..."
                  : profile?.targetRole ||
                    (employer ? "HR / Recruiter Access" : "ICT Job Seeker")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
