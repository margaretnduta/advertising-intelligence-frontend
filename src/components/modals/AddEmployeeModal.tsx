import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, UserPlus, X } from 'lucide-react';
import { ApiError, toUserFriendlyErrorMessage } from '../../api/client';
import { createEmployee } from '../../api/employees.api';
import type { Employee } from '../../types';

interface AddEmployeeModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (employee: Employee) => void;
}

const MIN_PASSWORD_LENGTH = 12;

export function AddEmployeeModal({ open, onClose, onCreated }: AddEmployeeModalProps) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [email, setEmail] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (!open) return null;

  const resetForm = () => {
    setName('');
    setUsername('');
    setPassword('');
    setPasswordConfirmation('');
    setEmail('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrorMessage(null);
    setFieldErrors({});
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const trimmedName = name.trim();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedUsername || !password || !passwordConfirmation) {
      setErrorMessage(
        'Full name, username, initial password, and password confirmation are required.'
      );
      return;
    }

    if (/\s/.test(trimmedUsername)) {
      setFieldErrors({
        username: ['Username cannot contain spaces.'],
      });
      setErrorMessage('Please fix the highlighted fields.');
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setFieldErrors({
        password: [`Initial password must be at least ${MIN_PASSWORD_LENGTH} characters.`],
      });
      setErrorMessage('Please fix the highlighted fields.');
      return;
    }

    if (password !== passwordConfirmation) {
      setFieldErrors({
        password_confirmation: ['Password confirmation does not match.'],
      });
      setErrorMessage('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createEmployee({
        name: trimmedName,
        username: trimmedUsername,
        password,
        password_confirmation: passwordConfirmation,
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
      });
      resetForm();
      onCreated(created);
    } catch (err) {
      setErrorMessage(
        toUserFriendlyErrorMessage(
          err,
          'Unable to create employee account. Please try again.'
        )
      );
      if (err instanceof ApiError && err.errors) {
        setFieldErrors(err.errors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17243A]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-employee-title"
    >
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_20px_50px_rgba(23,36,58,0.16)] max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAF2]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F4F7FF] text-[#3979EF] flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <h2
              id="create-employee-title"
              className="font-display text-[16px] font-semibold text-[#17243A]"
            >
              Create Employee Account
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC5656]"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="employee-name"
              className="block text-[13px] font-medium text-[#17243A] mb-1.5"
            >
              Full name
            </label>
            <input
              id="employee-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMessage(null);
                setFieldErrors((prev) => ({ ...prev, name: [] }));
              }}
              placeholder="e.g. Grace Wanjiku"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E5EAF2] bg-white text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15"
            />
            {fieldErrors.name?.[0] && (
              <p className="text-[12px] text-[#DC5656] mt-1">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="employee-username"
              className="block text-[13px] font-medium text-[#17243A] mb-1.5"
            >
              Username
            </label>
            <input
              id="employee-username"
              type="text"
              required
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrorMessage(null);
                setFieldErrors((prev) => ({ ...prev, username: [] }));
              }}
              placeholder="e.g. grace.wanjiku"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E5EAF2] bg-white font-mono text-[13.5px] text-[#17243A] placeholder:font-sans placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15"
            />
            <p className="text-[11.5px] text-[#718096] mt-1">
              Must be unique and easy for the employee to remember.
            </p>
            {fieldErrors.username?.[0] && (
              <p className="text-[12px] text-[#DC5656] mt-1">{fieldErrors.username[0]}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="employee-password"
              className="block text-[13px] font-medium text-[#17243A] mb-1.5"
            >
              Initial password
            </label>
            <div className="relative">
              <input
                id="employee-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrorMessage(null);
                  setFieldErrors((prev) => ({ ...prev, password: [], password_confirmation: [] }));
                }}
                placeholder={`Minimum ${MIN_PASSWORD_LENGTH} characters`}
                className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-[#E5EAF2] bg-white text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide initial password' : 'Show initial password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#718096] hover:text-[#17243A] p-1 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {fieldErrors.password?.[0] && (
              <p className="text-[12px] text-[#DC5656] mt-1">
                {fieldErrors.password[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="employee-password-confirmation"
              className="block text-[13px] font-medium text-[#17243A] mb-1.5"
            >
              Confirm password
            </label>
            <div className="relative">
              <input
                id="employee-password-confirmation"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={passwordConfirmation}
                onChange={(e) => {
                  setPasswordConfirmation(e.target.value);
                  setErrorMessage(null);
                  setFieldErrors((prev) => ({ ...prev, password_confirmation: [] }));
                }}
                placeholder="Re-enter initial password"
                className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-[#E5EAF2] bg-white text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? 'Hide password confirmation'
                    : 'Show password confirmation'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#718096] hover:text-[#17243A] p-1 cursor-pointer"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {fieldErrors.password_confirmation?.[0] && (
              <p className="text-[12px] text-[#DC5656] mt-1">
                {fieldErrors.password_confirmation[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="employee-email"
              className="block text-[13px] font-medium text-[#17243A] mb-1.5"
            >
              Email address <span className="font-normal text-[#718096]">(optional)</span>
            </label>
            <input
              id="employee-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrorMessage(null);
                setFieldErrors((prev) => ({ ...prev, email: [] }));
              }}
              placeholder="grace@company.com"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E5EAF2] bg-white text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15"
            />
            {fieldErrors.email?.[0] && (
              <p className="text-[12px] text-[#DC5656] mt-1">{fieldErrors.email[0]}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-medium hover:bg-[#2C67D6] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Creating...' : 'Create Employee Account'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
