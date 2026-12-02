import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { formatNairobiDate, getInitials } from '../../utils/formatters';

export function AdminAccountPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const active = user?.is_active ?? user?.status !== 'inactive';

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
          Administrator Account
        </h2>
        <p className="text-[13.5px] text-[#718096] mt-0.5">
          Authenticated management profile and active session details.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5EAF2] p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#3979EF] text-white font-display text-[18px] font-semibold flex items-center justify-center shrink-0">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-[18px] font-semibold text-[#17243A] truncate">
              {user?.name || 'Administrator'}
            </h3>
            <p className="text-[13.5px] text-[#718096] truncate">
              {user?.username || user?.email || '—'}
            </p>
          </div>
        </div>

        <dl className="divide-y divide-[#E5EAF2]">
          {user?.username && (
            <div className="py-3.5 flex items-center justify-between gap-4">
              <dt className="text-[13px] font-medium text-[#718096]">Username</dt>
              <dd className="font-mono text-[13.5px] font-medium text-[#17243A]">
                {user.username}
              </dd>
            </div>
          )}
          {user?.email && (
            <div className="py-3.5 flex items-center justify-between gap-4">
              <dt className="text-[13px] font-medium text-[#718096]">Email</dt>
              <dd className="text-[13.5px] text-[#17243A]">{user.email}</dd>
            </div>
          )}
          <div className="py-3.5 flex items-center justify-between gap-4">
            <dt className="text-[13px] font-medium text-[#718096]">Role</dt>
            <dd className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#17243A] capitalize">
              <ShieldCheck className="w-4 h-4 text-[#3979EF]" />
              <span>{user?.role || 'Administrator'}</span>
            </dd>
          </div>
          <div className="py-3.5 flex items-center justify-between gap-4">
            <dt className="text-[13px] font-medium text-[#718096]">Account Status</dt>
            <dd>
              <StatusBadge status={active ? 'active' : 'inactive'} />
            </dd>
          </div>
          <div className="py-3.5 flex items-center justify-between gap-4">
            <dt className="text-[13px] font-medium text-[#718096]">Business Timezone</dt>
            <dd className="text-[13.5px] text-[#17243A]">Africa/Nairobi (UTC+3)</dd>
          </div>
          {user?.created_at && (
            <div className="py-3.5 flex items-center justify-between gap-4">
              <dt className="text-[13px] font-medium text-[#718096]">Account Created</dt>
              <dd className="text-[13.5px] text-[#17243A] tabular-nums">
                {formatNairobiDate(user.created_at)}
              </dd>
            </div>
          )}
        </dl>

        <div className="pt-2 border-t border-[#E5EAF2] flex justify-end">
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#DC5656]/25 bg-white text-[13px] font-medium text-[#DC5656] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
