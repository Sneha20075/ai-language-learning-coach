import { Loader2, AlertCircle, RotateCcw, Inbox } from "lucide-react";

export function LoadingState({ message = "Loading..." }) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
      <Loader2 size={32} className="text-indigo-600 animate-spin" aria-hidden="true" />
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}

export function ErrorState({ title = "Could not load data", message, onRetry }) {
  return (
    <div className="card max-w-md mx-auto my-12 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
        <AlertCircle size={24} aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="text-sm text-slate-600">{message || "Something went wrong. Please try again."}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-primary mx-auto">
          <RotateCcw size={16} aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", message, action }) {
  return (
    <div className="card max-w-md mx-auto my-12 text-center space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
        <Inbox size={24} aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="text-sm text-slate-600">{message}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
