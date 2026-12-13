import React from 'react';
import { Plane } from 'lucide-react';

interface FlightLoaderProps {
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export const FlightLoader: React.FC<FlightLoaderProps> = ({
  title = 'Loading live flights & seat availability...',
  subtitle = 'Connecting to Al-Naman International Travels inventory',
  compact = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`border border-slate-200 rounded-xl bg-white overflow-hidden ${
        compact ? 'p-5' : 'p-6 sm:p-8'
      }`}
    >
      <div className="max-w-md mx-auto text-center space-y-4">
        <div className="relative h-11 flex items-center">
          <span className="text-[11px] font-mono-tabular font-semibold text-slate-400 px-2 py-0.5 rounded bg-slate-100 shrink-0">
            DEP
          </span>

          <div className="relative flex-1 mx-3 h-7 flex items-center overflow-hidden">
            <div className="w-full border-t-2 border-dashed border-blue-200" />
            <div className="absolute inset-0 flex items-center animate-flight-cruise pointer-events-none">
              <div className="inline-flex items-center gap-1 bg-white px-1.5 py-0.5 rounded-full shadow-xs border border-blue-100">
                <Plane className="w-5 h-5 text-blue-700 rotate-45" />
              </div>
            </div>
          </div>

          <span className="text-[11px] font-mono-tabular font-semibold text-blue-700 px-2 py-0.5 rounded bg-blue-50 shrink-0">
            ARR
          </span>
        </div>

        <div>
          <p className="font-display text-sm sm:text-base font-semibold text-slate-900">
            {title}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
      </div>

      {!compact && (
        <div className="mt-6 space-y-2.5 animate-pulse">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="grid grid-cols-12 gap-3 items-center p-3.5 rounded-lg bg-slate-50 border border-slate-100"
            >
              <div className="col-span-4 sm:col-span-3 h-4 bg-slate-200/80 rounded" />
              <div className="col-span-4 sm:col-span-3 h-4 bg-slate-200/70 rounded" />
              <div className="hidden sm:block sm:col-span-3 h-4 bg-slate-200/60 rounded" />
              <div className="col-span-4 sm:col-span-3 flex justify-end">
                <div className="w-20 h-7 bg-blue-100 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
