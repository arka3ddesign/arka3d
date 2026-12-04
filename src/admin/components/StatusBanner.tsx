import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface StatusFeedback {
  type: 'success' | 'error';
  message: string;
}

export function StatusBanner({
  feedback,
  onDismiss,
}: {
  feedback: StatusFeedback | null;
  onDismiss: () => void;
}) {
  if (!feedback) return null;

  const isSuccess = feedback.type === 'success';
  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        isSuccess
          ? 'border-[#8A9A86]/50 bg-[#8A9A86]/15 text-[#2F3B2D]'
          : 'border-red-200 bg-red-50 text-red-800'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <p>{feedback.message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-black/5"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
