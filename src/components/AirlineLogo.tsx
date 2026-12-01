import React, { useEffect, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';

interface AirlineLogoProps {
  airline: string;
  airlineCode?: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

const CODE_COLORS: Record<string, string> = {
  PK: 'bg-emerald-800 text-white',
  SV: 'bg-emerald-900 text-amber-200',
  ER: 'bg-blue-700 text-white',
  PA: 'bg-sky-700 text-white',
  PF: 'bg-indigo-800 text-white',
  EK: 'bg-red-700 text-white',
  FZ: 'bg-orange-600 text-white',
  XY: 'bg-teal-700 text-white',
  OV: 'bg-teal-800 text-white',
  GF: 'bg-amber-800 text-amber-100',
  QR: 'bg-rose-900 text-white',
  BA: 'bg-blue-900 text-white',
};

export const AirlineLogo: React.FC<AirlineLogoProps> = ({
  airline,
  airlineCode,
  logoUrl,
  size = 'md',
}) => {
  const { airlines } = useFirebase();
  const [imgError, setImgError] = useState(false);

  const normalizedCode = (airlineCode || airline.slice(0, 2) || 'AN').toUpperCase();
  const normalizedName = airline.trim().toLowerCase();

  const matchedAirline = airlines.find(
    (a) =>
      a.code.toUpperCase() === normalizedCode ||
      a.name.trim().toLowerCase() === normalizedName
  );

  const resolvedUrl = (logoUrl || matchedAirline?.logoUrl || '').trim();

  useEffect(() => {
    setImgError(false);
  }, [resolvedUrl]);

  const boxSize =
    size === 'sm'
      ? 'w-8 h-8 text-[10px]'
      : size === 'lg'
        ? 'w-12 h-12 text-sm'
        : 'w-10 h-10 text-xs';

  if (resolvedUrl && !imgError) {
    return (
      <div
        className={`${boxSize} rounded-lg border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden`}
      >
        <img
          src={resolvedUrl}
          alt={`${airline} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const badgeTone = CODE_COLORS[normalizedCode] || 'bg-slate-800 text-white';

  return (
    <div
      aria-hidden="true"
      className={`${boxSize} ${badgeTone} rounded-lg font-mono-tabular font-bold tracking-tight flex items-center justify-center shrink-0 select-none`}
    >
      {normalizedCode.slice(0, 3)}
    </div>
  );
};
