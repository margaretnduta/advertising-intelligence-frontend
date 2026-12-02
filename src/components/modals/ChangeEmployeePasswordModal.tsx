import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, Loader2, ShieldAlert, X } from 'lucide-react';
import { ApiError, toUserFriendlyErrorMessage } from '../../api/client';
import { updateEmployeePassword } from '../../api/employees.api';
import type { Employee } from '../../types';

interface ChangeEmployeePasswordModalProps {
  employee: Employee | null;
  onClose: () => void;
  onSuccess: (employee: Employee) => void;
}

const MIN_PASSWORD_LENGTH = 12;

export function ChangeEmployeePasswordModal({
  employee,
  onClose,
  onSuccess,
}: ChangeEmployeePasswordModalProps) {
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPendingEndpoint, setIsPendingEndpoint] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (!employee) return null;

  const clearState = () => {
    setPassword('');
    setPasswordConfirmation('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setAwaitingConfirmation(false);
    setErrorMessage(null);
    setIsPendingEndpoint(false);
    setFieldErrors({});
  };

  const handleClose = () => {
    if (submitting) return;
    clearState();
    onClose();
  };

  const validateFields = (): boolean => {
    setErrorMessage(null);
    setIsPendingEndpoint(false);
    setFieldErrors({});

    if (!password || !passwordConfirmation) {
      setErrorMessage('New password and confirmation are required.');
      return false;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setFieldErrors({
        password: [`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`],
      });
      setErrorMessage('Please review the password requirements.');
      return false;
    }

    if (password !== passwordConfirmation) {
      setFieldErrors({
        password_confirmation: ['Password confirmation does not match.'],
      });
      setErrorMessage('Please review the password requirements.');
      return false;
    }

    return true;
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;
    setAwaitingConfirmation(true);
  };

  const handleConfirmedSubmit = async () => {
    if (submitting || !validateFields()) return;

    setSubmitting(true);
    try {
      await updateEmployeePassword(employee.id, {
        password,
        password_confirmation: passwordConfirmation,
      });
      const updatedEmployee = employee;
      clearState();
      onSuccess(updatedEmployee);
    } catch (err) {
      setAwaitingConfirmation(false);
      if (err instanceof ApiError) {
        setIsPendingEndpoint(err.isIntegrationPending);
        setErrorMessage(
          err.isIntegrationPending
            ? 'Password updates are currently unavailable. Please try again later.'
            : toUserFriendlyErrorMessage(
                err,
                'Unable to update employee password. Please try again.'
              )
        );
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else {
        setErrorMessage(
          toUserFriendlyErrorMessage(
            err,
            'Unable to update employee password. Please try again.'
          )
        );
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
      aria-labelledby="change-password-title"
    >
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_20px_50px_rgba(23,36,58,0.16)] max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAF2]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F4F7FF] text-[#3979EF] flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <h2
              id="change-password-title"
              className="font-display text-[16px] font-semibold text-[#17243A]"
            >
              Change Employee Password
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleReviewSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5 text-[13px]">
            <p className="font-medium text-[#17243A] truncate">{employee.name}</p>
            <p className="font-mono text-[12px] text-[#718096] mt-0.5 truncate">
              Username: {employee.username || employee.email || `#${employee.id}`}
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className={`rounded-xl border px-4 py-3 flex items-start gap-2.5 text-[13px] ${
                isPendingEndpoint
                  ? 'border-[#E5A43B]/35 bg-[#FFFBEB] text-[#92400E]'
                  : 'border-[#DC5656]/25 bg-[#FEF2F2] text-[#DC5656]'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!awaitingConfirmation ? (
            <>
              <div>
                <label
                  htmlFor="new-employee-password"
                  className="block text-[13px] font-medium text-[#17243A] mb-1.5"
                >
                  New password
                </label>
                <div className="relative">
                  <input
                    id="new-employee-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMessage(null);
                      setIsPendingEndpoint(false);
                      setFieldErrors((prev) => ({
                        ...prev,
                        password: [],
                        password_confirmation: [],
                      }));
                    }}
                    placeholder={`Minimum ${MIN_PASSWORD_LENGTH} characters`}
                    className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-[#E5EAF2] bg-white text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide new password' : 'Show new password'}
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
                  htmlFor="confirm-new-employee-password"
                  className="block text-[13px] font-medium text-[#17243A] mb-1.5"
                >
                  Confirm new password
                </label>
                <div className="relative">
                  <input
                    id="confirm-new-employee-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    value={passwordConfirmation}
                    onChange={(e) => {
                      setPasswordConfirmation(e.target.value);
                      setErrorMessage(null);
                      setIsPendingEndpoint(false);
                      setFieldErrors((prev) => ({
                        ...prev,
                        password_confirmation: [],
                      }));
                    }}
                    placeholder="Re-enter new password"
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

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-medium hover:bg-[#2C67D6] transition-colors cursor-pointer"
                >
                  <span>Continue</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/70 p-4 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-[#3979EF] shrink-0 mt-0.5" />
                <div className="text-[13px] text-[#526075] leading-relaxed">
                  <p className="font-semibold text-[#17243A]">
                    Confirm password replacement
                  </p>
                  <p className="mt-1">
                    Submitting will immediately replace the password for{' '}
                    <span className="font-semibold text-[#17243A]">{employee.name}</span>{' '}
                    and record an audit event. The new password will not be displayed again after submission.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setAwaitingConfirmation(false)}
                  className="px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmedSubmit}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {submitting ? 'Updating Password...' : 'Confirm Password Change'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
