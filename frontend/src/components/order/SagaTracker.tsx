import React from 'react';
import { CheckCircle2, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { SagaStep } from '../../hooks/useOrderSaga';

interface SagaTrackerProps {
  steps: SagaStep[];
  isPolling: boolean;
}

export const SagaTracker: React.FC<SagaTrackerProps> = ({ steps, isPolling }) => {
  return (
    <div className="bg-white rounded-2xl border border-[#E6E2D8] p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-[#E6E2D8] mb-6">
        <div>
          <h2 className="text-lg font-display font-bold text-[#141413]">
            Order Fulfillment Progress
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            Live updates as your order moves from confirmation to dispatch.
          </p>
        </div>

        {isPolling && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D] bg-[#F0FDF4] px-3 py-1 rounded-full border border-[#22C55E]/25 self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-[#166534] animate-pulse" />
            <span>Updating Live</span>
          </span>
        )}
      </div>

      <ol className="space-y-5 relative before:absolute before:inset-y-2 before:left-5 before:w-px before:bg-line before:z-0">
        {steps.map((step, index) => {
          const isDone = step.status === 'completed';
          const isInProgress = step.status === 'in_progress';
          const isFailed = step.status === 'failed';
          const isPending = step.status === 'pending';

          return (
            <li key={step.id} className="relative z-10 flex items-start gap-4">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 shrink-0 transition-colors ${
                  isDone
                    ? 'bg-[#166534] border-[#166534] text-white'
                    : isInProgress
                    ? 'bg-white border-[#166534] text-[#166534]'
                    : isFailed
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'bg-white border-[#E6E2D8] text-[#78716C]'
                }`}
              >
                {isDone && <CheckCircle2 className="w-5 h-5" />}
                {isInProgress && <Loader2 className="w-5 h-5 animate-spin" />}
                {isFailed && <AlertCircle className="w-5 h-5" />}
                {isPending && <Clock className="w-4 h-4" />}
              </div>

              <div className="flex-1 bg-[#F7F5F0] rounded-xl p-4 border border-[#E6E2D8]/80">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h3 className="text-sm font-bold text-[#141413]">
                    {index + 1}. {step.title}
                  </h3>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      isDone
                        ? 'bg-[#F0FDF4] text-[#14532D]'
                        : isInProgress
                        ? 'bg-amber-50 text-amber-800'
                        : isFailed
                        ? 'bg-red-50 text-red-700'
                        : 'bg-[#EFECE6] text-[#78716C]'
                    }`}
                  >
                    {isDone
                      ? 'Completed'
                      : isInProgress
                      ? 'In Progress'
                      : isFailed
                      ? 'Cancelled'
                      : 'Waiting'}
                  </span>
                </div>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  {step.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
