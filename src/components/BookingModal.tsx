import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { AGENCY_CONTACT } from '../data/travelData';
import { FirestoreFlight, useFirebase } from '../context/FirebaseContext';

interface BookingModalProps {
  selectedFlight: FirestoreFlight | null;
  onClose: () => void;
}

interface HoldPassengerInput {
  title: 'MR' | 'MRS' | 'MS' | 'CHD' | 'INF';
  fullName: string;
  passportNo: string;
  extraInfo: string;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  selectedFlight,
  onClose,
}) => {
  const { user, myAgentProfile, signInWithGoogle, createSeatBooking } = useFirebase();

  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [seatsCount, setSeatsCount] = useState('1');
  const [passengerRows, setPassengerRows] = useState<HoldPassengerInput[]>([
    { title: 'MR', fullName: '', passportNo: '', extraInfo: '' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmationRef, setConfirmationRef] = useState<string | null>(null);
  const [whatsappMsg, setWhatsappMsg] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (selectedFlight) {
      window.addEventListener('keydown', handleKeyDown);
      setError('');
      setConfirmationRef(null);
      setWhatsappMsg('');
      setSeatsCount('1');
      setPassengerRows([
        { title: 'MR', fullName: '', passportNo: '', extraInfo: '' },
      ]);
      const defaultContact =
        myAgentProfile?.agencyName || user?.displayName || '';
      const defaultPhone = myAgentProfile?.phone || '';
      if (defaultContact) setContactName(defaultContact);
      if (defaultPhone) setPhone(defaultPhone);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFlight, user, myAgentProfile, onClose]);

  useEffect(() => {
    const desired = Math.max(1, Math.min(8, Number(seatsCount) || 1));
    setPassengerRows((prev) => {
      if (prev.length === desired) return prev;
      if (prev.length < desired) {
        const extra = Array.from({ length: desired - prev.length }, () => ({
          title: 'MR' as const,
          fullName: '',
          passportNo: '',
          extraInfo: '',
        }));
        return [...prev, ...extra];
      }
      return prev.slice(0, desired);
    });
  }, [seatsCount]);

  if (!selectedFlight) return null;

  const handlePassengerField = (
    idx: number,
    field: keyof HoldPassengerInput,
    value: string
  ) => {
    setPassengerRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleSignInAndContinue = async () => {
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Google sign-in was cancelled.'
      );
    }
  };

  const handleHoldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!contactName.trim() || !/^[+\d\s-]{9,30}$/.test(phone.trim())) {
      setError('Please enter your agency or contact name and a valid WhatsApp/phone number.');
      return;
    }

    const firstPassengerName = (passengerRows[0]?.fullName || '').trim();
    if (firstPassengerName.length < 2) {
      setError('Please enter Customer / Passenger 1 full name (at least 2 characters).');
      return;
    }

    const formattedPassengers = passengerRows.map((p, idx) => {
      const nameVal = p.fullName.trim().toUpperCase() || `PASSENGER ${idx + 1}`;
      const ppVal = p.passportNo.trim().toUpperCase();
      const extraVal = p.extraInfo.trim();
      return `${p.title} | ${nameVal}${ppVal ? ` | PP: ${ppVal}` : ''}${
        extraVal ? ` | CNIC/ID: ${extraVal}` : ''
      }`;
    });

    setSubmitting(true);
    try {
      const docId = await createSeatBooking({
        flight: selectedFlight,
        customerName: contactName.trim(),
        phone: phone.trim(),
        seatsRequested: Number(seatsCount),
        passengerName: firstPassengerName.toUpperCase(),
        passportNumber: (passengerRows[0]?.passportNo || '').trim().toUpperCase(),
        agentAgencyName: myAgentProfile?.agencyName || contactName.trim(),
        agentPhone: myAgentProfile?.phone || phone.trim(),
        ticketRemarks: myAgentProfile?.address || myAgentProfile?.city || '',
        passengers: formattedPassengers,
      });

      const paxWa = passengerRows
        .map(
          (p, i) =>
            `${i + 1}. ${p.title} ${p.fullName.trim().toUpperCase() || 'Passenger'}${
              p.passportNo.trim() ? ` (PP: ${p.passportNo.trim().toUpperCase()})` : ''
            }`
        )
        .join(', ');

      const msg = `Assalam-o-Alaikum Al-Naman International Travels, Seat Hold Request: ${seatsCount} seat(s) on ${selectedFlight.flightNumber} (${selectedFlight.originCode} to ${selectedFlight.destinationCode}) on ${selectedFlight.departureDate}. Agent/Contact: ${contactName.trim()} (${phone.trim()}). Passengers: ${paxWa}.`;
      setWhatsappMsg(msg);
      setConfirmationRef(
        `Seat hold & customer details saved (Status: ON HOLD). You can print the Hold ticket right away from My Portal → My Bookings.`
      );
      void docId;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save booking. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const quickWhatsAppText = `Assalam-o-Alaikum Al-Naman International Travels, I want to hold ${seatsCount} seat(s) on ${selectedFlight.flightNumber} (${selectedFlight.originCode} to ${selectedFlight.destinationCode}) departing ${selectedFlight.departureDate} (PKR ${selectedFlight.farePkr.toLocaleString()}).`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hold-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <h2 id="hold-modal-title" className="font-display text-lg font-bold text-slate-900">
            Hold Group Seat &amp; Enter Customer Data
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
            <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
              <span>
                {selectedFlight.originCity} ({selectedFlight.originCode}) to{' '}
                {selectedFlight.destinationCity} ({selectedFlight.destinationCode})
              </span>
              <span className="font-mono-tabular text-blue-700">
                PKR {selectedFlight.farePkr.toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              {selectedFlight.airline} · {selectedFlight.flightNumber}
              {selectedFlight.stopType === 'indirect' && selectedFlight.leg2FlightNumber
                ? ` + ${selectedFlight.leg2FlightNumber}`
                : ''}{' '}
              ·{' '}
              {selectedFlight.stopType === 'indirect'
                ? `Indirect${selectedFlight.viaCode ? ` (Via ${selectedFlight.viaCode})` : ''}`
                : 'Direct'}{' '}
              · {selectedFlight.departureDate} · {selectedFlight.baggage}
            </p>
            {selectedFlight.stopType === 'indirect' ? (
              <div className="text-[11px] font-mono-tabular text-slate-700 space-y-0.5 pt-0.5">
                <div>
                  Flight 1 ({selectedFlight.flightNumber}): {selectedFlight.originCode}→
                  {selectedFlight.viaCode || selectedFlight.viaCity || 'VIA'} ·{' '}
                  {selectedFlight.departureDate} · {selectedFlight.departureTime}–
                  {selectedFlight.arrivalTime}
                </div>
                <div>
                  Flight 2 ({selectedFlight.leg2FlightNumber || 'Connecting'}):{' '}
                  {selectedFlight.viaCode || selectedFlight.viaCity || 'VIA'}→
                  {selectedFlight.destinationCode} ·{' '}
                  {selectedFlight.leg2DepartureDate || selectedFlight.departureDate} ·{' '}
                  {selectedFlight.leg2DepartureTime || '—'}–
                  {selectedFlight.leg2ArrivalTime || '—'}
                </div>
              </div>
            ) : (
              <p className="text-[11px] font-mono-tabular text-slate-600">
                Flight Time: {selectedFlight.departureTime} – {selectedFlight.arrivalTime}
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          {confirmationRef ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-950">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-sm leading-relaxed">
                  <p className="font-semibold mb-1">Seat Hold Saved with Customer Details</p>
                  <p>{confirmationRef}</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={`${AGENCY_CONTACT.whatsappUrl}?text=${encodeURIComponent(whatsappMsg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Notify Desk on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : !user ? (
            <div className="space-y-4 py-2">
              <p className="text-sm text-slate-600 leading-relaxed">
                Sign in with Google to save your seat hold and customer details, print Hold or Confirmed tickets, or message our 24/7 desk directly on WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => void handleSignInAndContinue()}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                Sign in with Google to Hold Seat
              </button>
              <a
                href={`${AGENCY_CONTACT.whatsappUrl}?text=${encodeURIComponent(quickWhatsAppText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Quick Book via WhatsApp ({AGENCY_CONTACT.phoneDisplay})
              </a>
            </div>
          ) : (
            <form onSubmit={handleHoldSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="hold-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Agent / Contact Name
                  </label>
                  <input
                    id="hold-name"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Al-Noor Travels"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="hold-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="hold-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03082111004"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="hold-seats" className="block text-xs font-semibold text-slate-700 mb-1">
                    Seats Needed (Max {Math.max(1, selectedFlight.seatsAvailable)})
                  </label>
                  <select
                    id="hold-seats"
                    value={seatsCount}
                    onChange={(e) => setSeatsCount(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white focus:outline-2 focus:outline-blue-700"
                  >
                    {Array.from(
                      { length: Math.max(1, Math.min(8, selectedFlight.seatsAvailable)) },
                      (_, i) => i + 1
                    ).map((num) => (
                      <option key={num} value={String(num)}>
                        {num} {num === 1 ? 'Seat' : 'Seats'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Customer / Passenger Data Entry */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-800">
                  Customer / Passenger Details ({passengerRows.length}{' '}
                  {passengerRows.length === 1 ? 'Seat' : 'Seats'})
                </div>
                {passengerRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <div className="sm:col-span-2">
                      <select
                        value={row.title}
                        onChange={(e) =>
                          handlePassengerField(idx, 'title', e.target.value)
                        }
                        aria-label={`Passenger ${idx + 1} title`}
                        className="w-full px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white"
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
                        value={row.fullName}
                        onChange={(e) =>
                          handlePassengerField(idx, 'fullName', e.target.value)
                        }
                        placeholder={`Seat ${idx + 1} Customer Full Name`}
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white uppercase"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={row.passportNo}
                        onChange={(e) =>
                          handlePassengerField(idx, 'passportNo', e.target.value)
                        }
                        placeholder="Passport No."
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular uppercase"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={row.extraInfo}
                        onChange={(e) =>
                          handlePassengerField(idx, 'extraInfo', e.target.value)
                        }
                        placeholder="CNIC / ID"
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Saving Hold...' : 'Confirm Seat Hold'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
