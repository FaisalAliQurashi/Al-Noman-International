import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  MessageCircle,
  Printer,
  Save,
  X,
} from 'lucide-react';
import { SeatBookingRecord, useFirebase } from '../context/FirebaseContext';
import { AirlineLogo } from './AirlineLogo';

interface TicketPrintModalProps {
  booking: SeatBookingRecord | null;
  onClose: () => void;
}

interface PassengerRow {
  title: 'MR' | 'MRS' | 'MS' | 'CHD' | 'INF';
  fullName: string;
  passportNo: string;
  extraInfo: string;
}

function parseSavedPassengers(booking: SeatBookingRecord): PassengerRow[] {
  const maxSeats = Math.max(1, Math.min(20, booking.seatsRequested || 1));
  const saved = booking.passengers || [];
  const rows: PassengerRow[] = [];

  for (let i = 0; i < maxSeats; i++) {
    const line = saved[i];
    if (line) {
      const parts = line.split('|').map((p) => p.trim());
      const rawTitle = (parts[0] || 'MR').toUpperCase();
      const validTitle = (['MR', 'MRS', 'MS', 'CHD', 'INF'].includes(rawTitle)
        ? rawTitle
        : 'MR') as PassengerRow['title'];
      const fullName = parts[1] || '';
      const passportNo = (parts[2] || '').replace(/^PP:\s*/i, '').trim();
      const extraInfo = (parts[3] || '').replace(/^CNIC\/ID:\s*/i, '').trim();
      rows.push({ title: validTitle, fullName, passportNo, extraInfo });
    } else if (i === 0) {
      rows.push({
        title: 'MR',
        fullName: booking.passengerName || '',
        passportNo: booking.passportNumber || '',
        extraInfo: '',
      });
    } else {
      rows.push({
        title: 'MR',
        fullName: '',
        passportNo: '',
        extraInfo: '',
      });
    }
  }

  return rows;
}

const TICKET_RULES = [
  '1: Please Report Airline Check in Counter 4 Hour Before Flight Departure.',
  '2: Please Reconfirm the Ticket Before 48 Hour of Flight Departure',
  '3: All Visa and travel Documents are Traveler Own Responsible',
  '4: All Groups Tickets are Non Refundable and Non Changeable',
  '5: All (NON-PK market/LCC) tickets are NON-Refundable/NON-Changeable',
];

async function loadDrawableImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      if (!src.startsWith('data:')) {
        el.crossOrigin = 'anonymous';
      }
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load error'));
      el.src = src;
    });
    return img;
  } catch {
    return null;
  }
}

async function renderTicketToPngBlob(params: {
  agentAgencyName: string;
  agentContactName: string;
  agentPhone: string;
  agentAddress: string;
  agentLogoUrl: string;
  airlineName: string;
  airlineCode: string;
  airlineLogoUrl: string;
  flightNumber: string;
  route: string;
  tripLabel: string;
  departureDate: string;
  timingText: string;
  baggageText: string;
  pnrCode: string;
  leg2PnrCode?: string;
  seatNumber: number;
  totalSeats: number;
  isHold: boolean;
  statusLabel: string;
  passengerRowStatus: string;
  leg1Summary?: string;
  leg2Summary?: string;
  passenger: PassengerRow;
}): Promise<Blob> {
  const hasTwoLegs = Boolean(params.leg1Summary && params.leg2Summary);
  const width = 1240;
  const height = hasTwoLegs ? 1102 : 1040;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable in this browser.');

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  const pad = 64;
  const innerW = width - pad * 2;
  let y = 52;

  // 1. TOP HEADER: Fixed Agent Logo + Name + Address (Left) | Airline Logo + Name + Flight (Right)
  const agentImg = await loadDrawableImage(params.agentLogoUrl);
  let leftTextX = pad;
  if (agentImg) {
    try {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, 42, 76, 76);
      ctx.drawImage(agentImg, pad + 6, 48, 64, 64);
      canvas.toDataURL('image/png');
      leftTextX = pad + 94;
    } catch {
      leftTextX = pad;
    }
  }

  ctx.fillStyle = params.isHold ? '#b45309' : '#1d4ed8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(
    params.isHold
      ? 'ELECTRONIC TICKET & SEAT HOLD'
      : 'ELECTRONIC TICKET & SEAT CONFIRMATION',
    leftTextX,
    y
  );

  y += 36;
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(params.agentAgencyName || 'Travel Partner Agency', leftTextX, y);

  if (params.agentAddress) {
    ctx.fillStyle = '#475569';
    ctx.font = '15px sans-serif';
    ctx.fillText(params.agentAddress.slice(0, 72), leftTextX, y + 24);
  }

  // Right: Airline Name + Flight Number + Airline Logo
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(params.airlineName, width - pad - 92, 68);
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(params.flightNumber, width - pad - 92, 94);
  ctx.textAlign = 'left';

  const logoX = width - pad - 76;
  const logoY = 42;
  const logoSize = 76;
  const airlineImg = await loadDrawableImage(params.airlineLogoUrl);
  let drewAirlineLogo = false;
  if (airlineImg) {
    try {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(logoX, logoY, logoSize, logoSize);
      ctx.drawImage(airlineImg, logoX + 6, logoY + 6, logoSize - 12, logoSize - 12);
      canvas.toDataURL('image/png');
      drewAirlineLogo = true;
    } catch {
      drewAirlineLogo = false;
    }
  }
  if (!drewAirlineLogo) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(logoX, logoY, logoSize, logoSize);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      (params.airlineCode || 'AN').slice(0, 3).toUpperCase(),
      logoX + logoSize / 2,
      logoY + 46
    );
    ctx.textAlign = 'left';
  }

  y = 140;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(pad, y, innerW, 3);
  y += 28;

  // 2. PNR NUMBER & SEAT INFO (No Booking Reference)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(pad, y, innerW, 84);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad, y, innerW, 84);

  const colW = innerW / 3;
  const metaItems = [
    {
      label: 'PNR NUMBER',
      value: params.pnrCode || (params.isHold ? 'ON HOLD' : 'CONFIRMED'),
      color: params.isHold && !params.pnrCode ? '#b45309' : '#1e40af',
    },
    {
      label: 'SEAT ALLOCATION',
      value: `Seat ${params.seatNumber} of ${params.totalSeats}`,
      color: '#0f172a',
    },
    {
      label: 'BOOKING STATUS',
      value: params.statusLabel,
      color: params.isHold ? '#b45309' : '#047857',
    },
  ];
  metaItems.forEach((item, idx) => {
    const x = pad + 22 + idx * colW;
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(item.label, x, y + 28);
    ctx.fillStyle = item.color;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(item.value, x, y + 58);
    if (idx === 0 && params.leg2PnrCode) {
      ctx.fillStyle = '#92400e';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`CONN. PNR: ${params.leg2PnrCode}`, x, y + 76);
    }
  });

  y += 110;

  // 3. PASSENGER DETAILS (Individual Single Seat)
  const rowHeight = 52;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(pad, y, innerW, 40);
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(pad, y, innerW, 40 + 42 + rowHeight);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`PASSENGER DETAILS — SEAT ${params.seatNumber}`, pad + 18, y + 26);

  y += 40;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(pad, y, innerW, 42);
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SEAT', pad + 18, y + 27);
  ctx.fillText('PASSENGER NAME', pad + 90, y + 27);
  ctx.fillText('PASSPORT NUMBER', pad + 490, y + 27);
  ctx.fillText('CNIC / ID', pad + 740, y + 27);
  ctx.textAlign = 'right';
  ctx.fillText('STATUS', width - pad - 18, y + 27);
  ctx.textAlign = 'left';

  y += 42;
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(width - pad, y);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(String(params.seatNumber), pad + 18, y + 32);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(
    `${params.passenger.title} ${
      params.passenger.fullName.trim().toUpperCase() || `PASSENGER ${params.seatNumber}`
    }`,
    pad + 90,
    y + 32
  );

  ctx.fillStyle = '#1e293b';
  ctx.font = '16px monospace';
  ctx.fillText(params.passenger.passportNo.trim().toUpperCase() || '—', pad + 490, y + 32);

  ctx.fillStyle = '#475569';
  ctx.font = '16px sans-serif';
  ctx.fillText(params.passenger.extraInfo.trim() || '—', pad + 740, y + 32);

  ctx.textAlign = 'right';
  ctx.fillStyle = params.isHold ? '#b45309' : '#047857';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(params.passengerRowStatus, width - pad - 18, y + 32);
  ctx.textAlign = 'left';

  y += rowHeight + 28;

  // 4. FLIGHT DETAILS
  const flightBoxHeight = hasTwoLegs ? 192 : 134;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(pad, y, innerW, 40);
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(pad, y, innerW, flightBoxHeight);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('FLIGHT DETAILS', pad + 18, y + 26);
  ctx.textAlign = 'right';
  ctx.fillText(params.tripLabel.toUpperCase(), width - pad - 18, y + 26);
  ctx.textAlign = 'left';

  y += 40;
  const fCols = [
    { label: 'AIRLINE & FLIGHT', line1: params.airlineName, line2: params.flightNumber },
    { label: 'SECTOR / ROUTE', line1: params.route, line2: '' },
    { label: 'DEPARTURE DATE & TIME', line1: params.departureDate, line2: params.timingText },
    { label: 'BAGGAGE ALLOWANCE', line1: params.baggageText, line2: '' },
  ];
  fCols.forEach((fc, idx) => {
    const fx = pad + 20 + idx * (innerW / 4);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(fc.label, fx, y + 28);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(fc.line1, fx, y + 56);
    if (fc.line2) {
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(fc.line2, fx, y + 80);
    }
  });

  if (hasTwoLegs) {
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(pad + 14, y + 92, innerW - 28, 52);
    ctx.strokeStyle = '#fcd34d';
    ctx.strokeRect(pad + 14, y + 92, innerW - 28, 52);
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(params.leg1Summary || '', pad + 26, y + 114);
    ctx.fillText(params.leg2Summary || '', pad + 26, y + 135);
    y += 178;
  } else {
    y += 120;
  }

  // 5. AGENT DETAILS
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(pad, y, innerW, 106);
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(pad, y, innerW, 106);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('AGENT DETAILS', pad + 18, y + 28);
  ctx.fillStyle = '#0f172a';
  ctx.font = '16px sans-serif';
  ctx.fillText(
    `Agency: ${params.agentAgencyName || '—'}    |    Contact: ${
      params.agentContactName || '—'
    }    |    Phone: ${params.agentPhone || '—'}`,
    pad + 18,
    y + 58
  );
  ctx.fillStyle = '#334155';
  ctx.font = '15px sans-serif';
  ctx.fillText(`Address: ${params.agentAddress || '—'}`, pad + 18, y + 86);

  y += 132;

  // 6. RULES
  const rulesHeight = 250;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(pad, y, innerW, rulesHeight);
  ctx.strokeStyle = '#94a3b8';
  ctx.strokeRect(pad, y, innerW, rulesHeight);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('RULES', pad + 20, y + 32);

  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#1e293b';
  TICKET_RULES.forEach((rule, idx) => {
    ctx.fillText(rule, pad + 20, y + 66 + idx * 30);
  });

  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('NO EXCHANGE NO REFUNDS.', pad + 20, y + 224);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not generate ticket image.'));
    }, 'image/png');
  });
}

export const TicketPrintModal: React.FC<TicketPrintModalProps> = ({
  booking,
  onClose,
}) => {
  const { airlines, flights, user, myAgentProfile, saveBookingPassengerDetails } =
    useFirebase();

  const [passengers, setPassengers] = useState<PassengerRow[]>([]);
  const [selectedSeatIndex, setSelectedSeatIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!booking) return;
    setPassengers(parseSavedPassengers(booking));
    setSelectedSeatIndex(0);
    setSaveMessage('');
    setErrorMessage('');
  }, [booking]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (booking) window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [booking, onClose]);

  const matchedFlight = useMemo(
    () => (booking ? flights.find((f) => f.id === booking.flightId) : undefined),
    [booking, flights]
  );

  if (!booking) return null;

  // Fixed, read-only Agent Details derived strictly from logged-in agent's registered profile
  const fixedAgencyName =
    myAgentProfile?.agencyName ||
    user?.displayName ||
    booking.customerName ||
    'Travel Partner Agency';
  const fixedContactName =
    myAgentProfile?.ownerName ||
    booking.customerName ||
    user?.displayName ||
    '';
  const fixedAgentPhone = myAgentProfile?.phone || booking.phone || '';
  const fixedAgentAddress =
    myAgentProfile?.address || myAgentProfile?.city || '';
  const fixedAgentLogoUrl = myAgentProfile?.logoUrl || '';

  const maxConfirmedSeats = Math.max(1, Math.min(20, booking.seatsRequested || 1));
  const safeSeatIndex = Math.min(selectedSeatIndex, Math.max(0, passengers.length - 1));
  const activeSeatNumber = safeSeatIndex + 1;
  const activePassenger: PassengerRow = passengers[safeSeatIndex] || {
    title: 'MR',
    fullName: '',
    passportNo: '',
    extraInfo: '',
  };

  const airlineName =
    matchedFlight?.airline || booking.flightNumber.split('-')[0] || 'Airline';
  const airlineCode =
    matchedFlight?.airlineCode || booking.flightNumber.slice(0, 2).toUpperCase();
  const matchedAirline = airlines.find(
    (a) =>
      a.code.toUpperCase() === airlineCode.toUpperCase() ||
      a.name.trim().toLowerCase() === airlineName.trim().toLowerCase()
  );
  const isIndirect = matchedFlight?.stopType === 'indirect';
  const viaLabel = matchedFlight?.viaCode || matchedFlight?.viaCity || 'Transit';
  const isHold = booking.status === 'pending';
  const effectivePnr =
    booking.pnrCode || (!isHold ? matchedFlight?.pnrCode || '' : '');
  const effectiveLeg2Pnr = isIndirect
    ? booking.leg2PnrCode || (!isHold ? matchedFlight?.leg2PnrCode || '' : '')
    : booking.leg2PnrCode || '';
  const leg1Summary = isIndirect && matchedFlight
    ? `Flight 1 (${matchedFlight.flightNumber}): ${matchedFlight.originCode} -> ${viaLabel} · ${matchedFlight.departureDate} (${matchedFlight.departureTime} - ${matchedFlight.arrivalTime})${effectivePnr ? ` · PNR: ${effectivePnr}` : ''}`
    : '';
  const leg2Summary = isIndirect && matchedFlight
    ? `Flight 2 (${matchedFlight.leg2FlightNumber || 'Connecting'}): ${viaLabel} -> ${matchedFlight.destinationCode} · ${matchedFlight.leg2DepartureDate || matchedFlight.departureDate} (${matchedFlight.leg2DepartureTime || '—'} - ${matchedFlight.leg2ArrivalTime || '—'})${effectiveLeg2Pnr ? ` · PNR: ${effectiveLeg2Pnr}` : ''}`
    : '';
  const timingText = matchedFlight
    ? isIndirect
      ? `${matchedFlight.departureTime} / ${matchedFlight.leg2DepartureTime || '—'}`
      : `${matchedFlight.departureTime} – ${matchedFlight.arrivalTime}`
    : 'As per airline schedule';
  const baggageText = matchedFlight?.baggage || 'As per group fare rules';
  const stopLabel = isIndirect ? `Indirect (Via ${viaLabel})` : 'Direct';
  const tripLabel = `${
    matchedFlight?.tripType === 'return' ? 'Return Group Ticket' : 'One-Way Group Ticket'
  } · ${stopLabel}`;
  const statusLabel = isHold ? 'HOLD' : 'CONFIRMED';
  const pnrDisplay = effectivePnr || (isHold ? 'ON HOLD' : 'CONFIRMED');
  const passengerRowStatus = isHold ? 'ON HOLD (HL)' : 'CONFIRMED (HK)';

  const handlePassengerChange = (field: keyof PassengerRow, value: string) => {
    setPassengers((prev) =>
      prev.map((row, i) => (i === safeSeatIndex ? { ...row, [field]: value } : row))
    );
  };

  const handleSaveDetails = async () => {
    setErrorMessage('');
    setSaveMessage('');

    const primaryName =
      (passengers[0]?.fullName || activePassenger.fullName || '').trim();
    if (primaryName.length < 2) {
      setErrorMessage('Please enter passenger full name before saving.');
      return;
    }

    const formattedPassengers = passengers.map((p, idx) => {
      const nameVal = p.fullName.trim().toUpperCase() || `PASSENGER ${idx + 1}`;
      const ppVal = p.passportNo.trim().toUpperCase();
      const extraVal = p.extraInfo.trim();
      return `${p.title} | ${nameVal}${ppVal ? ` | PP: ${ppVal}` : ''}${
        extraVal ? ` | CNIC/ID: ${extraVal}` : ''
      }`;
    });

    setSaving(true);
    try {
      await saveBookingPassengerDetails(booking.id, {
        passengerName: primaryName.toUpperCase(),
        passportNumber: (
          passengers[0]?.passportNo ||
          activePassenger.passportNo ||
          ''
        )
          .trim()
          .toUpperCase(),
        agentAgencyName: fixedAgencyName,
        agentPhone: fixedAgentPhone,
        ticketRemarks: fixedAgentAddress,
        passengers: formattedPassengers,
      });
      setSaveMessage(
        `Saved passenger details for all ${maxConfirmedSeats} seat(s).`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save passenger details.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTicketPng = async () => {
    setErrorMessage('');
    setDownloading(true);
    try {
      const blob = await renderTicketToPngBlob({
        agentAgencyName: fixedAgencyName,
        agentContactName: fixedContactName,
        agentPhone: fixedAgentPhone,
        agentAddress: fixedAgentAddress,
        agentLogoUrl: fixedAgentLogoUrl,
        airlineName,
        airlineCode,
        airlineLogoUrl: matchedAirline?.logoUrl || '',
        flightNumber: booking.flightNumber,
        route: booking.route,
        tripLabel,
        departureDate: booking.departureDate,
        timingText,
        baggageText,
        pnrCode: pnrDisplay,
        leg2PnrCode: effectiveLeg2Pnr,
        seatNumber: activeSeatNumber,
        totalSeats: maxConfirmedSeats,
        isHold,
        statusLabel,
        passengerRowStatus,
        leg1Summary,
        leg2Summary,
        passenger: activePassenger,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = (activePassenger.fullName.trim() || `Seat-${activeSeatNumber}`)
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .slice(0, 32);
      a.download = `Ticket-${effectivePnr || booking.flightNumber}-Seat${activeSeatNumber}-${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSaveMessage(
        `Downloaded Seat ${activeSeatNumber} of ${maxConfirmedSeats} ticket image. Switch tabs above to download the next seat.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not download ticket image.'
      );
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    setErrorMessage('');
    try {
      window.print();
      if (window.self !== window.top) {
        setSaveMessage(
          'If your browser blocks print dialogs inside this preview window, click "Download Seat" or open your live Netlify URL.'
        );
      }
    } catch {
      setErrorMessage(
        'Print popup was blocked by this preview window. Click "Download Seat" to save and send this seat ticket.'
      );
    }
  };

  const whatsappSummary = encodeURIComponent(
    `*${fixedAgencyName} — Seat ${activeSeatNumber} Ticket*\n` +
      `Status: ${statusLabel}\n` +
      `PNR: ${pnrDisplay}${effectiveLeg2Pnr ? ` · Connecting PNR: ${effectiveLeg2Pnr}` : ''}\n` +
      `Passenger: ${activePassenger.title} ${activePassenger.fullName || `Passenger ${activeSeatNumber}`}${
        activePassenger.passportNo
          ? ` (PP: ${activePassenger.passportNo.toUpperCase()})`
          : ''
      }\n` +
      `Flight: ${airlineName} (${booking.flightNumber}${
        isIndirect && matchedFlight?.leg2FlightNumber
          ? ` + ${matchedFlight.leg2FlightNumber}`
          : ''
      })\n` +
      `Route: ${booking.route} (${stopLabel})\n` +
      `Date: ${booking.departureDate} (${
        isIndirect ? `${leg1Summary} | ${leg2Summary}` : timingText
      })\n` +
      `Agent: ${fixedAgencyName}${fixedAgentPhone ? ` · ${fixedAgentPhone}` : ''}${
        fixedAgentAddress ? `\nAddress: ${fixedAgentAddress}` : ''
      }`
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-print-title"
      className="print-reset fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="print-reset w-full max-w-4xl max-h-[92vh] flex flex-col bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Toolbar Header (hidden on print) */}
        <div className="no-print px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-white">
          <div>
            <h2
              id="ticket-print-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Agent Ticket Print — Seat {activeSeatNumber} of {maxConfirmedSeats}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select Seat 1 to {maxConfirmedSeats} one by one, enter passenger info, and Download or Print each seat separately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSaveDetails()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save All Seats'}
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadTicketPng()}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading
                ? 'Preparing...'
                : `Download Seat ${activeSeatNumber}`}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Seat {activeSeatNumber}
            </button>
            <a
              href={`https://wa.me/?text=${whatsappSummary}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close ticket print window"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="print-reset p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 bg-slate-50">
          {errorMessage && (
            <div
              role="alert"
              className="no-print p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              {errorMessage}
            </div>
          )}

          {saveMessage && (
            <div className="no-print p-3.5 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}

          {/* Customer Form & Fixed Agent Read-Only Summary (Hidden on Print) */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
            {/* One-by-One Seat Selector Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex flex-wrap items-center gap-1.5">
                {passengers.map((row, idx) => {
                  const isActive = idx === safeSeatIndex;
                  const isFilled = row.fullName.trim().length >= 2;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedSeatIndex(idx)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-blue-700 text-white border-blue-700'
                          : isFilled
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Seat {idx + 1}
                      {isFilled ? ' ✓' : ''}
                    </button>
                  );
                })}
              </div>

              {maxConfirmedSeats > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSeatIndex((i) => Math.max(0, i - 1))
                    }
                    disabled={safeSeatIndex === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSeatIndex((i) =>
                        Math.min(passengers.length - 1, i + 1)
                      )
                    }
                    disabled={safeSeatIndex >= passengers.length - 1}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Active Seat Passenger Inputs */}
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Passenger Information for Seat {activeSeatNumber} of{' '}
                {maxConfirmedSeats}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="sm:col-span-2">
                  <select
                    value={activePassenger.title}
                    onChange={(e) =>
                      handlePassengerChange('title', e.target.value)
                    }
                    aria-label={`Seat ${activeSeatNumber} title`}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="MR">MR</option>
                    <option value="MRS">MRS</option>
                    <option value="MS">MS</option>
                    <option value="CHD">CHD</option>
                    <option value="INF">INF</option>
                  </select>
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={activePassenger.fullName}
                    onChange={(e) =>
                      handlePassengerChange('fullName', e.target.value)
                    }
                    placeholder={`Seat ${activeSeatNumber} Full Name (as per Passport)`}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white uppercase"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={activePassenger.passportNo}
                    onChange={(e) =>
                      handlePassengerChange('passportNo', e.target.value)
                    }
                    placeholder="Passport No. (e.g. AB1234567)"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular uppercase"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={activePassenger.extraInfo}
                    onChange={(e) =>
                      handlePassengerChange('extraInfo', e.target.value)
                    }
                    placeholder="CNIC / DOB / Note"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Locked Agent Branding Summary (Cannot be changed here) */}
            <div className="p-3.5 border border-slate-200 rounded-lg bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {fixedAgentLogoUrl && (
                  <img
                    src={fixedAgentLogoUrl}
                    alt={`${fixedAgencyName} logo`}
                    className="w-9 h-9 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                  />
                )}
                <div className="text-xs">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    Fixed Agent Details on Print: {fixedAgencyName}
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    {fixedContactName ? `${fixedContactName} · ` : ''}
                    {fixedAgentPhone}
                    {fixedAgentAddress ? ` · ${fixedAgentAddress}` : ''}
                  </div>
                </div>
              </div>
              {!myAgentProfile && (
                <span className="text-[11px] font-medium text-amber-800">
                  Register your agency logo &amp; address in B2B Partner Profile.
                </span>
              )}
            </div>
          </div>

          {/* Printable Individual Seat Ticket Sheet */}
          <div
            id="printable-ticket-sheet"
            className="bg-white border border-slate-300 rounded-xl p-6 sm:p-8 text-slate-900 space-y-5 shadow-xs"
          >
            {/* 1. TOP HEADER: Fixed Agent Logo + Name + Address (Left) | Airline Logo + Flight (Right) */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b-2 border-slate-900">
              <div className="flex items-center gap-3.5">
                {fixedAgentLogoUrl && (
                  <img
                    src={fixedAgentLogoUrl}
                    alt={`${fixedAgencyName} logo`}
                    className="w-14 h-14 rounded-lg object-contain border border-slate-200 bg-white p-1 shrink-0"
                  />
                )}
                <div>
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-widest ${
                      isHold ? 'text-amber-700' : 'text-blue-700'
                    }`}
                  >
                    {isHold
                      ? 'Electronic Ticket & Seat Hold'
                      : 'Electronic Ticket & Seat Confirmation'}
                  </p>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                    {fixedAgencyName}
                  </h3>
                  {fixedAgentAddress && (
                    <p className="text-xs text-slate-600 mt-0.5">
                      {fixedAgentAddress}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="font-semibold text-sm text-slate-900">
                    {airlineName}
                  </div>
                  <div className="font-mono-tabular text-xs font-semibold text-blue-700">
                    {booking.flightNumber}
                  </div>
                </div>
                <AirlineLogo
                  airline={airlineName}
                  airlineCode={airlineCode}
                  size="lg"
                />
              </div>
            </div>

            {/* 2. PNR NUMBER & SEAT ALLOCATION (No Booking Reference) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  PNR Number
                </div>
                <div
                  className={`font-mono-tabular font-bold text-sm mt-0.5 ${
                    isHold && !effectivePnr ? 'text-amber-700' : 'text-blue-800'
                  }`}
                >
                  {pnrDisplay}
                </div>
                {effectiveLeg2Pnr && (
                  <div className="font-mono-tabular text-[11px] font-semibold text-amber-800 mt-0.5">
                    Connecting PNR: {effectiveLeg2Pnr}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Seat Allocation
                </div>
                <div className="font-mono-tabular font-semibold text-slate-900 text-sm mt-0.5">
                  Seat {activeSeatNumber} of {maxConfirmedSeats}
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Booking Status
                </div>
                <span
                  className={`inline-block mt-0.5 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded border ${
                    isHold
                      ? 'text-amber-800 bg-amber-50 border-amber-300'
                      : 'text-emerald-800 bg-emerald-50 border-emerald-300'
                  }`}
                >
                  {statusLabel}
                </span>
              </div>
            </div>

            {/* 3. PASSENGER DETAILS (Single Individual Seat) */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-700">
                Passenger Details — Seat {activeSeatNumber}
              </div>
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50">
                    <th className="py-2.5 px-4">Seat</th>
                    <th className="py-2.5 px-4">Passenger Name</th>
                    <th className="py-2.5 px-4">Passport Number</th>
                    <th className="py-2.5 px-4">CNIC / ID</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-600">
                      {activeSeatNumber}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 uppercase">
                      {activePassenger.title}{' '}
                      {activePassenger.fullName.trim() ||
                        `PASSENGER ${activeSeatNumber}`}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-slate-800 uppercase">
                      {activePassenger.passportNo.trim() || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {activePassenger.extraInfo.trim() || '—'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-tabular font-semibold ${
                        isHold ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {passengerRowStatus}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 4. FLIGHT DETAILS */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700">
                <span>Flight Details</span>
                <span>{tripLabel}</span>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">
                    Airline &amp; Flight
                  </div>
                  <div className="font-semibold text-sm text-slate-900 mt-0.5">
                    {airlineName}
                  </div>
                  <div className="font-mono-tabular font-semibold text-blue-700 mt-0.5">
                    {isIndirect && matchedFlight?.leg2FlightNumber
                      ? `${booking.flightNumber} + ${matchedFlight.leg2FlightNumber}`
                      : booking.flightNumber}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">
                    Sector / Route
                  </div>
                  <div className="font-semibold text-sm text-slate-900 mt-0.5">
                    {booking.route}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">
                    Departure Date &amp; Time
                  </div>
                  <div className="font-semibold text-sm text-slate-900 mt-0.5">
                    {booking.departureDate}
                  </div>
                  <div className="font-mono-tabular text-slate-600 mt-0.5">
                    {timingText}
                  </div>
                </div>

                <div className="sm:text-right">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">
                    Baggage Allowance
                  </div>
                  <div className="font-semibold text-sm text-slate-900 mt-0.5">
                    {baggageText}
                  </div>
                </div>
              </div>

              {isIndirect && matchedFlight && (
                <div className="mx-4 mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs font-mono-tabular text-amber-950 space-y-1">
                  <div>{leg1Summary}</div>
                  <div>{leg2Summary}</div>
                </div>
              )}
            </div>

            {/* 5. AGENT DETAILS (Fixed to Logged-In Agent Profile) */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
                Agent Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Agency Name: </span>
                  <span className="font-semibold text-slate-900">
                    {fixedAgencyName || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Agent Contact: </span>
                  <span className="font-semibold text-slate-900">
                    {fixedContactName || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Phone: </span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {fixedAgentPhone || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Address: </span>
                  <span className="font-semibold text-slate-900">
                    {fixedAgentAddress || '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* 6. RULES (BOTTOM SECTION) */}
            <div className="border border-slate-300 rounded-xl p-4 sm:p-5 bg-white space-y-1.5 text-xs text-slate-800">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
                Rules
              </div>
              {TICKET_RULES.map((rule) => (
                <p key={rule} className="leading-relaxed">
                  {rule}
                </p>
              ))}
              <p className="pt-1.5 font-bold uppercase tracking-wide text-slate-950">
                NO EXCHANGE NO REFUNDS.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
