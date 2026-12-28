import { Loader2, AlertCircle, RotateCcw, Inbox } from "lucide-react";

export function LoadingState({ message = "Loading..." }) {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200/70 flex items-center justify-center">
        <Loader2 size={24} className="text-indigo-600 animate-spin" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}

export function ErrorState({ title = "Could not load data", message, onRetry }) {
  return (
    <div className="page-shell flex items-center justify-center">
      <div className="card max-w-md w-full text-center space-y-4 p-8">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center mx-auto">
          <AlertCircle size={24} aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {message || "Something went wrong. Please try again."}
          </p>
        </div>
        {onRetry && (
          <button type="button" onClick={onRetry} className="btn-primary mx-auto">
            <RotateCcw size={16} aria-hidden="true" />
            Retry
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", message, action }) {
  return (
    <div className="card max-w-md mx-auto my-12 text-center space-y-3 p-8">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto">
        <Inbox size={24} aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
