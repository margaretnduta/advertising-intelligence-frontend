import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileCheck2,
  Inbox,
  Loader2,
  MinusCircle,
  PhoneCall,
  PhoneMissed,
  PhoneOff,
  XCircle,
} from 'lucide-react';

interface StatusBadgeProps {
  status?: string | null;
}

const STATUS_MAP: Record<
  string,
  {
    label: string;
    classes: string;
    Icon: React.ComponentType<{ className?: string }>;
    spin?: boolean;
  }
> = {
  active: {
    label: 'Active',
    classes: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/20',
    Icon: CheckCircle2,
  },
  inactive: {
    label: 'Inactive',
    classes: 'bg-[#F8FAFC] text-[#718096] border-[#E5EAF2]',
    Icon: MinusCircle,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/20',
    Icon: CheckCircle2,
  },
  marketed: {
    label: 'Marketed',
    classes: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/20',
    Icon: CheckCircle2,
  },
  processing: {
    label: 'Processing',
    classes: 'bg-[#F4F7FF] text-[#3979EF] border-[#3979EF]/20',
    Icon: Loader2,
    spin: true,
  },
  assigned: {
    label: 'Assigned',
    classes: 'bg-[#F4F7FF] text-[#3979EF] border-[#3979EF]/20',
    Icon: Clock,
  },
  pending: {
    label: 'Pending',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: Clock,
  },
  received: {
    label: 'Received',
    classes: 'bg-[#F4F7FF] text-[#3979EF] border-[#3979EF]/20',
    Icon: Inbox,
  },
  unassigned: {
    label: 'Unassigned',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: Clock,
  },
  failed: {
    label: 'Failed',
    classes: 'bg-[#FEF2F2] text-[#DC5656] border-[#DC5656]/25',
    Icon: AlertCircle,
  },
  imported: {
    label: 'Imported',
    classes: 'bg-[#F4F7FF] text-[#3979EF] border-[#3979EF]/20',
    Icon: Inbox,
  },
  ready: {
    label: 'Ready',
    classes: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/20',
    Icon: FileCheck2,
  },
  scheduled: {
    label: 'Scheduled',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: CalendarClock,
  },
  completed_with_errors: {
    label: 'Completed with Errors',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: AlertTriangle,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-[#F8FAFC] text-[#718096] border-[#E5EAF2]',
    Icon: XCircle,
  },
  not_called: {
    label: 'Not Called Yet',
    classes: 'bg-[#F8FAFC] text-[#526075] border-[#E5EAF2]',
    Icon: Clock,
  },
  callback: {
    label: 'Callback Scheduled',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: CalendarClock,
  },
  callback_required: {
    label: 'Callback Scheduled',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: CalendarClock,
  },
  callback_requested: {
    label: 'Callback Scheduled',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: CalendarClock,
  },
  callback_scheduled: {
    label: 'Callback Scheduled',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: CalendarClock,
  },
  reached: {
    label: 'Reached',
    classes: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/20',
    Icon: PhoneCall,
  },
  answered: {
    label: 'Answered',
    classes: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/20',
    Icon: PhoneCall,
  },
  interested: {
    label: 'Interested',
    classes: 'bg-[#ECFDF5] text-[#16A36A] border-[#16A36A]/20',
    Icon: CheckCircle2,
  },
  no_answer: {
    label: 'No Answer',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: PhoneMissed,
  },
  busy: {
    label: 'Busy',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#E5A43B]/30',
    Icon: PhoneMissed,
  },
  voicemail: {
    label: 'Voicemail',
    classes: 'bg-[#F4F7FF] text-[#3979EF] border-[#3979EF]/20',
    Icon: PhoneMissed,
  },
  unreachable: {
    label: 'Unreachable',
    classes: 'bg-[#FEF2F2] text-[#DC5656] border-[#DC5656]/25',
    Icon: PhoneOff,
  },
  wrong_number: {
    label: 'Wrong Number',
    classes: 'bg-[#FEF2F2] text-[#DC5656] border-[#DC5656]/25',
    Icon: PhoneOff,
  },
  not_interested: {
    label: 'Not Interested',
    classes: 'bg-[#F8FAFC] text-[#718096] border-[#E5EAF2]',
    Icon: MinusCircle,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  if (!status) {
    return <span className="text-xs text-[#718096]">—</span>;
  }

  const normalized = status.toLowerCase().trim();
  const config = STATUS_MAP[normalized];

  if (!config) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border border-[#E5EAF2] bg-[#F8FAFC] text-xs font-medium text-[#17243A] whitespace-nowrap">
        {status}
      </span>
    );
  }

  const { label, classes, Icon, spin } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${classes}`}
    >
      <Icon className={`w-3.5 h-3.5 shrink-0 ${spin ? 'animate-spin' : ''}`} />
      <span>{label}</span>
    </span>
  );
}
