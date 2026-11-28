import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { AGENCY_CONTACT } from '../data/travelData';
import { FirestoreFlight, useFirebase } from '../context/FirebaseContext';

interface BookingModalProps {
  selectedFlight: FirestoreFlight | null;
  onClose: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  selectedFlight,
  onClose,
}) => {
  const { user, signInWithGoogle, createSeatBooking } = useFirebase();

  const [passengerName, setPassengerName] = useState('');
  const [phone, setPhone] = useState('');
  const [seatsCount, setSeatsCount] = useState('1');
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
      if (user?.displayName && !passengerName) {
        setPassengerName(user.displayName);
      }
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFlight, user, onClose, passengerName]);

  if (!selectedFlight) return null;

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

    if (!passengerName.trim() || !/^[+\d\s-]{9,30}$/.test(phone.trim())) {
      setError('Please enter the traveler or agent name and a valid WhatsApp/phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const docId = await createSeatBooking({
        flight: selectedFlight,
        customerName: passengerName.trim(),
        phone: phone.trim(),
        seatsRequested: Number(seatsCount),
      });

      const msg = `Assalam-o-Alaikum Al-Noman International, Seat Hold Request (Ref: ${docId}): ${seatsCount} seat(s) on ${selectedFlight.flightNumber} (${selectedFlight.originCode} to ${selectedFlight.destinationCode}) on ${selectedFlight.departureDate}. Name: ${passengerName.trim()}, Phone: ${phone.trim()}.`;
      setWhatsappMsg(msg);
      setConfirmationRef(
        `Seat hold saved to your portal (Reference: ${docId}). Our 24/7 Haroonabad desk will review and issue your PNR.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save booking. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const quickWhatsAppText = `Assalam-o-Alaikum Al-Noman International, I want to hold ${seatsCount} seat(s) on ${selectedFlight.flightNumber} (${selectedFlight.originCode} to ${selectedFlight.destinationCode}) departing ${selectedFlight.departureDate} (PKR ${selectedFlight.farePkr.toLocaleString()}).`;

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
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="hold-modal-title" className="font-display text-lg font-bold text-slate-900">
            Hold Group Seat Allocation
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

        <div className="p-6 space-y-4">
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
              {selectedFlight.airline} · {selectedFlight.flightNumber} ·{' '}
              {selectedFlight.departureDate} · {selectedFlight.baggage}
            </p>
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
                  <p className="font-semibold mb-1">Booking Saved to Database</p>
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
                Sign in with Google to save your seat hold and track PNR updates in your portal, or message our 24/7 desk directly on WhatsApp.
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
              <div>
                <label htmlFor="hold-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Traveler or Partner Agency Name
                </label>
                <input
                  id="hold-name"
                  type="text"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  placeholder="e.g. Muhammad Faisal"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hold-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="hold-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 308 2182010"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="hold-seats" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Seats Needed (Max {Math.max(1, selectedFlight.seatsAvailable)})
                  </label>
                  <select
                    id="hold-seats"
                    value={seatsCount}
                    onChange={(e) => setSeatsCount(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-2 focus:outline-blue-700"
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
                  {submitting ? 'Saving...' : 'Confirm Seat Hold'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
