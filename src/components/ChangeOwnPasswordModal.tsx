'use client';

import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import { FiX, FiEye, FiEyeOff } from 'react-icons/fi';

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1px solid var(--ms-neutral-30)',
  borderRadius: 4, fontSize: 13, color: 'var(--ms-neutral-160)',
  outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
};

const msBtn = (variant: 'primary' | 'ghost'): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px',
  border: variant === 'ghost' ? '1px solid var(--ms-neutral-30)' : 'none',
  borderRadius: 4, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', fontWeight: 500,
  background: variant === 'primary' ? 'var(--ms-blue)' : '#fff',
  color: variant === 'ghost' ? 'var(--ms-neutral-110)' : '#fff',
});

export default function ChangeOwnPasswordModal({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const field = (label: string, value: string, onChange: (v: string) => void, show: boolean, toggleShow: () => void, placeholder: string) => (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ms-neutral-90)', marginBottom: 6 }}>{label}</label>
      <div style={{ position: 'relative' }}>
        <input
          style={{ ...inputStyle, paddingRight: 36 }}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          onFocus={e => (e.target.style.borderColor = 'var(--ms-blue)')}
          onBlur={e => (e.target.style.borderColor = 'var(--ms-neutral-30)')}
        />
        <button type="button" onClick={toggleShow} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ms-neutral-60)', display: 'flex', alignItems: 'center' }}>
          {show ? <FiEyeOff size={14} /> : <FiEye size={14} />}
        </button>
      </div>
    </div>
  );

  const handleSubmit = async () => {
    if (!user?.email) return;

    if (!currentPassword) {
      toast.error('Enter your current password');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      // Re-authenticate with the current password to confirm identity before changing it
      await signInWithEmailAndPassword(getFirebaseAuth(), user.email, currentPassword);

      const response = await fetch('/api/users/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid, newPassword }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to change password');
      }

      toast.success('Password updated successfully');
      onClose();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '';
      if (message.includes('invalid-credential') || message.includes('wrong-password') || message.includes('invalid-login-credentials')) {
        toast.error('Current password is incorrect');
      } else {
        toast.error(message || 'Failed to change password');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
      <div style={{ background: '#fff', borderRadius: 6, boxShadow: 'var(--shadow-lg)', width: 'calc(100% - 32px)', maxWidth: 440, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--ms-neutral-20)' }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--ms-neutral-160)' }}>Change Your Password</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ms-neutral-60)', padding: 4, display: 'flex', borderRadius: 4 }}>
            <FiX size={18} />
          </button>
        </div>
        <div style={{ padding: 20 }}>
          {field('Current password', currentPassword, setCurrentPassword, showCurrent, () => setShowCurrent(s => !s), 'Your current password')}
          {field('New password', newPassword, setNewPassword, showNew, () => setShowNew(s => !s), 'Minimum 6 characters')}
          {field('Confirm new password', confirmPassword, setConfirmPassword, showNew, () => setShowNew(s => !s), 'Re-enter new password')}
          <p style={{ margin: '0 0 20px', fontSize: 12, color: 'var(--ms-neutral-60)' }}>Password must be at least 6 characters.</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button style={msBtn('ghost')} onClick={onClose} disabled={submitting}>Cancel</button>
            <button style={{ ...msBtn('primary'), opacity: submitting ? 0.6 : 1 }} onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
