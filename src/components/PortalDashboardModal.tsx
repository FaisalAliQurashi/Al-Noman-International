import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  LogOut,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import {
  AGENCY_CONTACT,
  FlightStopType,
  SectorCategory,
  TripType,
} from '../data/travelData';
import {
  AgentStatus,
  BookingStatus,
  InquiryStatus,
  NewAirlineInput,
  NewFlightInput,
  NewUmrahPackageInput,
  SeatBookingRecord,
  useFirebase,
} from '../context/FirebaseContext';
import { AirlineLogo } from './AirlineLogo';
import { FlightLoader } from './FlightLoader';
import { TicketPrintModal } from './TicketPrintModal';

interface PortalDashboardModalProps {
  open: boolean;
  onClose: () => void;
}

type PortalSectionTab =
  | 'my_bookings'
  | 'my_inquiries'
  | 'agent_profile'
  | 'admin_flights'
  | 'admin_airlines'
  | 'admin_umrah'
  | 'admin_bookings'
  | 'admin_inquiries'
  | 'admin_agents';

async function resizeLogoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid PNG, JPG, WebP, or SVG image file.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = objectUrl;
    });

    const maxSide = 144;
    const scale = Math.min(1, maxSide / Math.max(img.width || maxSide, img.height || maxSide));
    const width = Math.max(24, Math.round((img.width || maxSide) * scale));
    const height = Math.max(24, Math.round((img.height || maxSide) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is unavailable in this browser.');
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/png');
    if (dataUrl.length > 48000) {
      dataUrl = canvas.toDataURL('image/webp', 0.85);
    }
    if (dataUrl.length > 48000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    }
    if (dataUrl.length > 48000) {
      throw new Error('Logo image is still too large after compression. Please choose a smaller logo or paste an image URL.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const STATUS_TEXT: Record<string, string> = {
  pending: 'On Hold',
  confirmed: 'Confirmed',
  pnr_issued: 'PNR Issued',
  cancelled: 'Cancelled',
  new: 'New',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  approved: 'Approved Partner',
  suspended: 'Suspended',
};

export const PortalDashboardModal: React.FC<PortalDashboardModalProps> = ({
  open,
  onClose,
}) => {
  const {
    user,
    isAdmin,
    flights,
    isFlightsSeeded,
    loadingFlights,
    airlines,
    isAirlinesSeeded,
    umrahPackages,
    isUmrahSeeded,
    myBookings,
    loadingMyBookings,
    myInquiries,
    myAgentProfile,
    allBookings,
    loadingAllBookings,
    allInquiries,
    allAgents,
    signInWithGoogle,
    signOutUser,
    seedStarterFlights,
    createFlight,
    updateFlightInventory,
    deleteFlight,
    seedStarterAirlines,
    createAirline,
    updateAirline,
    deleteAirline,
    seedStarterUmrahPackages,
    createUmrahPackage,
    updateUmrahPackage,
    deleteUmrahPackage,
    cancelMyBooking,
    updateBookingByAdmin,
    deleteBooking,
    updateInquiryByAdmin,
    deleteInquiry,
    saveAgentProfile,
    updateAgentStatusByAdmin,
    deleteAgent,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<PortalSectionTab>('my_bookings');
  const [authError, setAuthError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [printingBooking, setPrintingBooking] = useState<SeatBookingRecord | null>(null);

  // Partner agency form state
  const [agencyName, setAgencyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [agentPhone, setAgentPhone] = useState('');
  const [agentCity, setAgentCity] = useState('');
  const [agentAddress, setAgentAddress] = useState('');
  const [agentLogoUrl, setAgentLogoUrl] = useState('');
  const [savingAgent, setSavingAgent] = useState(false);

  // Add new flight state (Admin)
  const [showAddFlight, setShowAddFlight] = useState(false);
  const [newFlight, setNewFlight] = useState<NewFlightInput>({
    sector: 'ksa',
    airline: '',
    airlineCode: '',
    flightNumber: '',
    originCity: 'Lahore',
    originCode: 'LHE',
    destinationCity: 'Jeddah',
    destinationCode: 'JED',
    tripType: 'oneway',
    stopType: 'direct',
    viaCity: '',
    viaCode: '',
    leg2FlightNumber: '',
    leg2DepartureDate: '',
    leg2DepartureTime: '',
    leg2ArrivalTime: '',
    pnrCode: '',
    leg2PnrCode: '',
    departureDate: '',
    departureTime: '09:00',
    arrivalTime: '12:30',
    baggage: '30 kg + 7 kg hand',
    seatsAvailable: 12,
    farePkr: 95000,
  });

  // Add new airline state (Admin)
  const [showAddAirline, setShowAddAirline] = useState(false);
  const [newAirline, setNewAirline] = useState<NewAirlineInput>({
    name: '',
    code: '',
    logoUrl: '',
  });

  // Add new Umrah package state (Admin)
  const [showAddUmrah, setShowAddUmrah] = useState(false);
  const [newUmrah, setNewUmrah] = useState<NewUmrahPackageInput>({
    name: '',
    duration: '14 Nights · 7 Makkah / 7 Madinah',
    makkahHotel: '',
    madinahHotel: '',
    distanceMakkah: '',
    sharingType: 'Quad Sharing',
    includes: 'Return Group Ticket · Umrah Visa · Ziyarat · AC Transport',
    pricePkr: 225000,
  });

  // Local draft edits for Admin bookings/inquiries/flights/airlines/umrah
  const [bookingDrafts, setBookingDrafts] = useState<
    Record<
      string,
      {
        status: BookingStatus;
        pnrCode: string;
        leg2PnrCode: string;
        adminNote: string;
      }
    >
  >({});
  const [inquiryDrafts, setInquiryDrafts] = useState<
    Record<string, { status: InquiryStatus; adminNote: string }>
  >({});
  const [flightDrafts, setFlightDrafts] = useState<
    Record<
      string,
      {
        seatsAvailable: number;
        farePkr: number;
        stopType: FlightStopType;
        viaCity: string;
        viaCode: string;
        leg2FlightNumber: string;
        leg2DepartureDate: string;
        leg2DepartureTime: string;
        leg2ArrivalTime: string;
        pnrCode: string;
        leg2PnrCode: string;
        departureDate: string;
        departureTime: string;
        arrivalTime: string;
      }
    >
  >({});
  const [airlineDrafts, setAirlineDrafts] = useState<
    Record<string, NewAirlineInput>
  >({});
  const [umrahDrafts, setUmrahDrafts] = useState<
    Record<string, NewUmrahPackageInput>
  >({});

  useEffect(() => {
    if (isAdmin && open) {
      setActiveTab('admin_bookings');
    } else if (open) {
      setActiveTab('my_bookings');
    }
    setAuthError('');
    setActionNotice('');
  }, [open, isAdmin]);

  useEffect(() => {
    if (myAgentProfile) {
      setAgencyName(myAgentProfile.agencyName);
      setOwnerName(myAgentProfile.ownerName);
      setAgentPhone(myAgentProfile.phone);
      setAgentCity(myAgentProfile.city);
      setAgentAddress(myAgentProfile.address || '');
      setAgentLogoUrl(myAgentProfile.logoUrl || '');
    } else if (user) {
      setOwnerName(user.displayName || '');
    }
  }, [myAgentProfile, user]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !printingBooking) onClose();
    };
    if (open) window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose, printingBooking]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked.'
      );
    }
  };

  const handleAgentLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAuthError('');
    try {
      const compressed = await resizeLogoFile(file);
      setAgentLogoUrl(compressed);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not process agency logo image.'
      );
    }
  };

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setActionNotice('');
    if (
      agencyName.trim().length < 2 ||
      ownerName.trim().length < 2 ||
      !/^[+\d\s-]{9,30}$/.test(agentPhone.trim()) ||
      agentCity.trim().length < 2
    ) {
      setAuthError(
        'Enter valid agency name, owner name, phone (+92...), and city.'
      );
      return;
    }
    setSavingAgent(true);
    try {
      await saveAgentProfile({
        agencyName,
        ownerName,
        phone: agentPhone,
        city: agentCity,
        address: agentAddress,
        logoUrl: agentLogoUrl,
      });
      setActionNotice(
        'Partner agency profile, logo & address saved. Your branding now appears across the site and ticket prints.'
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingAgent(false);
    }
  };

  const handleCreateFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setActionNotice('');
    if (
      newFlight.airline.trim().length < 2 ||
      newFlight.flightNumber.trim().length < 2 ||
      newFlight.originCode.trim().length < 3 ||
      newFlight.destinationCode.trim().length < 3 ||
      newFlight.departureDate.trim().length < 4 ||
      newFlight.departureTime.trim().length < 4 ||
      newFlight.arrivalTime.trim().length < 4
    ) {
      setAuthError(
        'Please fill airline, flight number, 3-letter origin/destination codes, departure date, and departure/arrival flight times (e.g. 09:00).'
      );
      return;
    }
    if (
      newFlight.stopType === 'indirect' &&
      ((newFlight.viaCode || '').trim().length < 3 ||
        (newFlight.leg2FlightNumber || '').trim().length < 2 ||
        (newFlight.leg2DepartureTime || '').trim().length < 4 ||
        (newFlight.leg2ArrivalTime || '').trim().length < 4)
    ) {
      setAuthError(
        'For Indirect flights, please enter Via Airport Code (e.g. DXB), Flight 2 Number, Flight 2 Dep Time, and Flight 2 Arr Time.'
      );
      return;
    }
    try {
      await createFlight(newFlight);
      setShowAddFlight(false);
      setActionNotice(
        newFlight.stopType === 'indirect'
          ? `Added Indirect 2-flight route ${newFlight.flightNumber.toUpperCase()} (${newFlight.departureTime}–${newFlight.arrivalTime}) + ${(newFlight.leg2FlightNumber || '').toUpperCase()} (${newFlight.leg2DepartureTime}–${newFlight.leg2ArrivalTime}) via ${(newFlight.viaCode || '').toUpperCase()}.`
          : `Added Direct flight ${newFlight.flightNumber.toUpperCase()} (${newFlight.departureTime}–${newFlight.arrivalTime}) to live database.`
      );
      setNewFlight({
        ...newFlight,
        airline: '',
        airlineCode: '',
        flightNumber: '',
        viaCity: '',
        viaCode: '',
        leg2FlightNumber: '',
        leg2DepartureDate: '',
        leg2DepartureTime: '',
        leg2ArrivalTime: '',
        pnrCode: '',
        leg2PnrCode: '',
        departureDate: '',
      });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to create flight.');
    }
  };

  const handleCreateUmrah = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setActionNotice('');
    if (
      newUmrah.name.trim().length < 2 ||
      newUmrah.makkahHotel.trim().length < 2 ||
      newUmrah.madinahHotel.trim().length < 2
    ) {
      setAuthError('Please enter package name, Makkah hotel, and Madinah hotel (at least 2 characters each).');
      return;
    }
    if (!Number.isFinite(Number(newUmrah.pricePkr)) || Number(newUmrah.pricePkr) < 1000) {
      setAuthError('Please enter a valid price in PKR (minimum 1,000).');
      return;
    }
    try {
      await createUmrahPackage(newUmrah);
      setShowAddUmrah(false);
      setActionNotice(`Added Umrah package "${newUmrah.name.trim()}" to live database.`);
      setNewUmrah({
        ...newUmrah,
        name: '',
        makkahHotel: '',
        madinahHotel: '',
        distanceMakkah: '',
      });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to create Umrah package.');
    }
  };

  const handleCreateAirline = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setActionNotice('');
    if (newAirline.name.trim().length < 2 || newAirline.code.trim().length < 2) {
      setAuthError('Please enter Airline Name and at least a 2-letter IATA Code (e.g. SV, PK, ER).');
      return;
    }
    try {
      await createAirline(newAirline);
      setShowAddAirline(false);
      setActionNotice(`Added airline "${newAirline.name.trim()}" (${newAirline.code.toUpperCase()}) with logo.`);
      setNewAirline({ name: '', code: '', logoUrl: '' });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to add airline.');
    }
  };

  const handleNewAirlineFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAuthError('');
    try {
      const compressed = await resizeLogoFile(file);
      setNewAirline((prev) => ({ ...prev, logoUrl: compressed }));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not process airline logo image.');
    }
  };

  return (
    <>
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="portal-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              {isAdmin
                ? 'Al-Naman International Travels Admin Dashboard'
                : 'Al-Naman International Travels Agent & Client Portal'}
            </h2>
            {user && (
              <p className="text-xs text-slate-500 mt-0.5">
                Signed in as {user.email}
                {isAdmin ? ' · Administrator' : ''}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close portal"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {authError && (
            <div
              role="alert"
              className="p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              {authError}
            </div>
          )}

          {actionNotice && (
            <div className="p-3.5 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{actionNotice}</span>
            </div>
          )}

          {!user ? (
            <div className="max-w-md mx-auto py-8 text-center space-y-5">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Sign in with Google
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Sign in to track your seat holds, view PNR updates, register as a B2B partner travel agency, or manage flights and bookings if you are an Al-Naman International Travels administrator.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                className="w-full py-3 px-5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                Continue with Google
              </button>
              <p className="text-xs text-slate-500">
                24/7 Helpline: {AGENCY_CONTACT.phoneDisplay} · {AGENCY_CONTACT.email}
              </p>
            </div>
          ) : (
            <>
              {/* Navigation Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
                {isAdmin && (
                  <>
                    {[
                      { id: 'admin_bookings', label: `All Bookings (${allBookings.length})` },
                      { id: 'admin_inquiries', label: `Inquiries (${allInquiries.length})` },
                      { id: 'admin_flights', label: `Manage Flights (${flights.length})` },
                      { id: 'admin_airlines', label: `Airlines & Logos (${airlines.length})` },
                      { id: 'admin_umrah', label: `Manage Umrah (${umrahPackages.length})` },
                      { id: 'admin_agents', label: `B2B Agents (${allAgents.length})` },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id as PortalSectionTab)}
                        className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          activeTab === t.id
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'text-slate-700 hover:text-slate-950'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </>
                )}

                {[
                  { id: 'my_bookings', label: `My Bookings (${myBookings.length})` },
                  { id: 'my_inquiries', label: `My Inquiries (${myInquiries.length})` },
                  { id: 'agent_profile', label: 'B2B Partner Profile' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as PortalSectionTab)}
                    className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      activeTab === t.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* MY BOOKINGS */}
              {activeTab === 'my_bookings' && (
                <div className="space-y-3">
                  {loadingMyBookings ? (
                    <FlightLoader
                      compact
                      title="Loading your held & booked seats..."
                      subtitle="Fetching latest seat & PNR updates from database"
                    />
                  ) : myBookings.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 rounded-xl bg-slate-50 text-sm text-slate-600">
                      You have no seat hold bookings yet. Select any flight in Group Flights and click Hold Seat.
                    </div>
                  ) : (
                    myBookings.map((b) => {
                      const matchedFlight = flights.find((f) => f.id === b.flightId);
                      const isIndirectFlight = matchedFlight?.stopType === 'indirect';
                      const effectiveMainPnr =
                        b.pnrCode ||
                        (b.status !== 'pending' ? matchedFlight?.pnrCode || '' : '');
                      const effectiveConnPnr = isIndirectFlight
                        ? b.leg2PnrCode ||
                          (b.status !== 'pending' ? matchedFlight?.leg2PnrCode || '' : '')
                        : b.leg2PnrCode || '';
                      const canPrintTicket =
                        !isAdmin &&
                        (b.status === 'pending' ||
                          b.status === 'confirmed' ||
                          b.status === 'pnr_issued');
                      return (
                        <div
                          key={b.id}
                          className="p-4 border border-slate-200 rounded-xl bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="font-semibold text-slate-900 text-sm">
                              {b.route} · {b.flightNumber}
                              {isIndirectFlight && matchedFlight?.leg2FlightNumber
                                ? ` + ${matchedFlight.leg2FlightNumber}`
                                : ''}
                            </div>
                            <div className="text-xs text-slate-600 font-mono-tabular">
                              {b.departureDate} · {b.seatsRequested} seat(s) · PKR{' '}
                              {b.farePkr.toLocaleString()}
                            </div>
                            {isIndirectFlight && matchedFlight && (
                              <div className="text-[11px] text-amber-900 font-mono-tabular">
                                Connecting ({matchedFlight.leg2FlightNumber || 'Flight 2'}):{' '}
                                {matchedFlight.viaCode || matchedFlight.viaCity || 'Via'}→
                                {matchedFlight.destinationCode} ·{' '}
                                {matchedFlight.leg2DepartureDate || matchedFlight.departureDate}{' '}
                                ({matchedFlight.leg2DepartureTime || '—'}–
                                {matchedFlight.leg2ArrivalTime || '—'})
                              </div>
                            )}
                            <div className="text-xs text-slate-700">
                              Status:{' '}
                              <span
                                className={`font-semibold ${
                                  b.status === 'pending'
                                    ? 'text-amber-700'
                                    : b.status === 'cancelled'
                                      ? 'text-red-700'
                                      : 'text-emerald-700'
                                }`}
                              >
                                {STATUS_TEXT[b.status] || b.status}
                              </span>
                              {effectiveMainPnr ? ` · PNR: ${effectiveMainPnr}` : ''}
                              {effectiveConnPnr
                                ? ` · Connecting PNR: ${effectiveConnPnr}`
                                : ''}
                            </div>
                            {b.passengers && b.passengers.length > 0 ? (
                              <div className="text-xs text-slate-700 pt-1 space-y-0.5">
                                {b.passengers.map((pLine, pIdx) => (
                                  <div key={pIdx} className="font-mono-tabular">
                                    Seat {pIdx + 1}: {pLine}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              b.passengerName && (
                                <p className="text-xs text-emerald-800">
                                  Passenger: {b.passengerName}
                                  {b.passportNumber ? ` (PP: ${b.passportNumber})` : ''}
                                </p>
                              )
                            )}
                            {b.adminNote && (
                              <p className="text-xs text-blue-800">
                                Desk Note: {b.adminNote}
                              </p>
                            )}
                            {!isAdmin && b.status === 'pending' && (
                              <p className="text-[11px] text-amber-800">
                                Status is On Hold — you can print your Hold ticket now; PNR updates once Admin confirms.
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                            {canPrintTicket && (
                              <button
                                type="button"
                                onClick={() => setPrintingBooking(b)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                {b.status === 'pending'
                                  ? 'Print Hold Ticket'
                                  : 'Customer Info & Print Ticket'}
                              </button>
                            )}
                            {b.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => void cancelMyBooking(b.id)}
                                className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              >
                                Cancel Hold
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* MY INQUIRIES */}
              {activeTab === 'my_inquiries' && (
                <div className="space-y-3">
                  {myInquiries.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 rounded-xl bg-slate-50 text-sm text-slate-600">
                      No saved inquiries yet. Submit the inquiry form below to track responses here.
                    </div>
                  ) : (
                    myInquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="p-4 border border-slate-200 rounded-xl bg-slate-50/60 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold text-sm text-slate-900">
                            {inq.serviceType}
                          </span>
                          <span className="text-xs font-semibold text-blue-700">
                            {STATUS_TEXT[inq.status] || inq.status}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{inq.message}</p>
                        {inq.adminNote && (
                          <p className="text-xs text-emerald-800 pt-1">
                            Al-Naman International Travels Reply: {inq.adminNote}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* B2B PARTNER PROFILE */}
              {activeTab === 'agent_profile' && (
                <form onSubmit={handleSaveAgent} className="space-y-4 max-w-xl">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm">
                    Partner Status:{' '}
                    <span className="font-semibold text-slate-900">
                      {myAgentProfile
                        ? STATUS_TEXT[myAgentProfile.status]
                        : 'Not Registered Yet'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Travel Agency Name
                      </label>
                      <input
                        type="text"
                        value={agencyName}
                        onChange={(e) => setAgencyName(e.target.value)}
                        placeholder="e.g. Al-Noor Travels"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Owner / Contact Person
                      </label>
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Full name"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Mobile / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={agentPhone}
                        onChange={(e) => setAgentPhone(e.target.value)}
                        placeholder="03082111004"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={agentCity}
                        onChange={(e) => setAgentCity(e.target.value)}
                        placeholder="e.g. Haroonabad"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Office Address (Shown on Website &amp; Printed Tickets)
                    </label>
                    <input
                      type="text"
                      value={agentAddress}
                      onChange={(e) => setAgentAddress(e.target.value)}
                      placeholder="e.g. Shop #4, Main Bazar, Haroonabad"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/70 space-y-3">
                    <div className="text-sm font-medium text-slate-700">
                      Agency Logo (Shown on Website &amp; Printed Tickets)
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {agentLogoUrl ? (
                        <img
                          src={agentLogoUrl}
                          alt="Agency logo preview"
                          className="w-12 h-12 rounded-lg object-contain border border-slate-200 bg-white p-1 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-[11px] font-semibold text-slate-400 shrink-0">
                          LOGO
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5" />
                        Upload Agency Logo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleAgentLogoFile(e)}
                          className="sr-only"
                        />
                      </label>
                      {agentLogoUrl && (
                        <button
                          type="button"
                          onClick={() => setAgentLogoUrl('')}
                          className="px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          Remove Logo
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={agentLogoUrl.startsWith('data:') ? '' : agentLogoUrl}
                      onChange={(e) => setAgentLogoUrl(e.target.value)}
                      placeholder="Or paste image URL (https://...)"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingAgent}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {savingAgent
                      ? 'Saving...'
                      : myAgentProfile
                        ? 'Update Agency Profile'
                        : 'Register as B2B Partner'}
                  </button>
                </form>
              )}

              {/* ADMIN: ALL BOOKINGS */}
              {isAdmin && activeTab === 'admin_bookings' && (
                <div className="space-y-4">
                  {loadingAllBookings ? (
                    <FlightLoader
                      compact
                      title="Loading all seat bookings..."
                      subtitle="Syncing customer & agent seat requests from Firebase"
                    />
                  ) : allBookings.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 rounded-xl bg-slate-50 text-sm text-slate-600">
                      No seat hold requests submitted yet.
                    </div>
                  ) : (
                    allBookings.map((b) => {
                      const matchedFlight = flights.find((f) => f.id === b.flightId);
                      const isIndirectFlight = matchedFlight?.stopType === 'indirect';
                      const draft = bookingDrafts[b.id] || {
                        status: b.status,
                        pnrCode: b.pnrCode || matchedFlight?.pnrCode || '',
                        leg2PnrCode: b.leg2PnrCode || matchedFlight?.leg2PnrCode || '',
                        adminNote: b.adminNote,
                      };
                      return (
                        <div
                          key={b.id}
                          className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="font-semibold text-sm text-slate-900">
                                {b.customerName} · {b.phone}
                              </div>
                              <div className="text-xs text-slate-600 font-mono-tabular mt-0.5">
                                {b.route} ({b.flightNumber}
                                {isIndirectFlight && matchedFlight?.leg2FlightNumber
                                  ? ` + ${matchedFlight.leg2FlightNumber}`
                                  : ''}
                                ) · {b.departureDate} · {b.seatsRequested} seat(s) · PKR{' '}
                                {b.farePkr.toLocaleString()}
                              </div>
                              {isIndirectFlight && matchedFlight && (
                                <div className="text-[11px] text-amber-900 font-mono-tabular mt-0.5">
                                  Connecting ({matchedFlight.leg2FlightNumber || 'Flight 2'}):{' '}
                                  {matchedFlight.viaCode || matchedFlight.viaCity || 'Via'}→
                                  {matchedFlight.destinationCode} ·{' '}
                                  {matchedFlight.leg2DepartureDate || matchedFlight.departureDate}{' '}
                                  ({matchedFlight.leg2DepartureTime || '—'}–
                                  {matchedFlight.leg2ArrivalTime || '—'})
                                  {matchedFlight.leg2PnrCode
                                    ? ` · Flight PNR: ${matchedFlight.leg2PnrCode}`
                                    : ''}
                                </div>
                              )}
                              <div className="text-xs text-slate-500 mt-0.5">
                                Account: {b.userEmail}
                                {b.agentAgencyName ? ` · Agency: ${b.agentAgencyName}` : ''}
                              </div>
                            </div>
                            <a
                              href={`https://wa.me/${b.phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                                `Assalam-o-Alaikum ${b.customerName}, regarding your Al-Naman International Travels booking for ${b.route} (${b.flightNumber}).`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp Client
                            </a>
                          </div>

                          {(b.passengers && b.passengers.length > 0) || b.passengerName ? (
                            <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs space-y-1">
                              <div className="font-semibold text-slate-700 uppercase tracking-wide text-[11px]">
                                Customer / Passenger Details
                              </div>
                              {b.passengers && b.passengers.length > 0 ? (
                                b.passengers.map((pLine, pIdx) => (
                                  <div
                                    key={pIdx}
                                    className="font-mono-tabular text-slate-800"
                                  >
                                    Seat {pIdx + 1}: {pLine}
                                  </div>
                                ))
                              ) : (
                                <div className="font-mono-tabular text-slate-800">
                                  {b.passengerName}
                                  {b.passportNumber ? ` · PP: ${b.passportNumber}` : ''}
                                </div>
                              )}
                            </div>
                          ) : null}

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-200">
                            <select
                              value={draft.status}
                              onChange={(e) =>
                                setBookingDrafts((prev) => ({
                                  ...prev,
                                  [b.id]: {
                                    ...draft,
                                    status: e.target.value as BookingStatus,
                                  },
                                }))
                              }
                              className="sm:col-span-2 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="pnr_issued">PNR Issued</option>
                              <option value="cancelled">Cancelled</option>
                            </select>

                            <input
                              type="text"
                              value={draft.pnrCode}
                              onChange={(e) =>
                                setBookingDrafts((prev) => ({
                                  ...prev,
                                  [b.id]: { ...draft, pnrCode: e.target.value },
                                }))
                              }
                              placeholder="PNR (e.g. X7K9PQ)"
                              aria-label="Flight 1 PNR Code"
                              className="sm:col-span-2 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular uppercase"
                            />

                            <input
                              type="text"
                              value={draft.leg2PnrCode}
                              onChange={(e) =>
                                setBookingDrafts((prev) => ({
                                  ...prev,
                                  [b.id]: { ...draft, leg2PnrCode: e.target.value },
                                }))
                              }
                              placeholder="Conn. PNR (F2)"
                              aria-label="Connecting Flight 2 PNR Code"
                              className="sm:col-span-2 px-2.5 py-2 text-xs border border-amber-300 rounded-lg bg-white font-mono-tabular uppercase"
                            />

                            <input
                              type="text"
                              value={draft.adminNote}
                              onChange={(e) =>
                                setBookingDrafts((prev) => ({
                                  ...prev,
                                  [b.id]: { ...draft, adminNote: e.target.value },
                                }))
                              }
                              placeholder="Reply note to customer/agent"
                              className="sm:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                            />

                            <button
                              type="button"
                              onClick={() => {
                                void updateBookingByAdmin(b.id, draft).then(() =>
                                  setActionNotice(`Updated booking for ${b.customerName}.`)
                                );
                              }}
                              className="sm:col-span-1 px-2.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                            >
                              Save
                            </button>

                            <button
                              type="button"
                              aria-label={`Delete booking for ${b.customerName}`}
                              onClick={() => {
                                void deleteBooking(b.id).then(() =>
                                  setActionNotice(`Deleted booking for ${b.customerName}.`)
                                );
                              }}
                              className="sm:col-span-1 inline-flex items-center justify-center px-2 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* ADMIN: ALL INQUIRIES */}
              {isAdmin && activeTab === 'admin_inquiries' && (
                <div className="space-y-4">
                  {allInquiries.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 rounded-xl bg-slate-50 text-sm text-slate-600">
                      No inquiries saved yet.
                    </div>
                  ) : (
                    allInquiries.map((inq) => {
                      const draft = inquiryDrafts[inq.id] || {
                        status: inq.status,
                        adminNote: inq.adminNote,
                      };
                      return (
                        <div
                          key={inq.id}
                          className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="font-semibold text-sm text-slate-900">
                                {inq.customerName} · {inq.phone} · {inq.serviceType}
                              </div>
                              <p className="text-sm text-slate-700 mt-1">{inq.message}</p>
                            </div>
                            <a
                              href={`https://wa.me/${inq.phone.replace(/[^\d]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-200">
                            <select
                              value={draft.status}
                              onChange={(e) =>
                                setInquiryDrafts((prev) => ({
                                  ...prev,
                                  [inq.id]: {
                                    ...draft,
                                    status: e.target.value as InquiryStatus,
                                  },
                                }))
                              }
                              className="sm:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="new">New</option>
                              <option value="in_progress">In Progress</option>
                              <option value="resolved">Resolved</option>
                            </select>

                            <input
                              type="text"
                              value={draft.adminNote}
                              onChange={(e) =>
                                setInquiryDrafts((prev) => ({
                                  ...prev,
                                  [inq.id]: { ...draft, adminNote: e.target.value },
                                }))
                              }
                              placeholder="Reply note visible to user"
                              className={`${
                                inq.status === 'resolved' ? 'sm:col-span-5' : 'sm:col-span-7'
                              } px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white`}
                            />

                            {inq.status === 'resolved' ? (
                              <div className="sm:col-span-4 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void updateInquiryByAdmin(inq.id, draft).then(() =>
                                      setActionNotice(`Updated inquiry from ${inq.customerName}.`)
                                    );
                                  }}
                                  className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete resolved inquiry from ${inq.customerName}`}
                                  onClick={() => {
                                    void deleteInquiry(inq.id).then(() =>
                                      setActionNotice(`Deleted resolved inquiry from ${inq.customerName}.`)
                                    );
                                  }}
                                  className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  void updateInquiryByAdmin(inq.id, draft).then(() =>
                                    setActionNotice(`Updated inquiry from ${inq.customerName}.`)
                                  );
                                }}
                                className="sm:col-span-2 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* ADMIN: MANAGE FLIGHTS */}
              {isAdmin && activeTab === 'admin_flights' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-600">
                      Add new group tickets, update PKR fares or seats left, or hide sold-out sectors.
                    </p>
                    <div className="flex items-center gap-2">
                      {!loadingFlights && !isFlightsSeeded && (
                        <button
                          type="button"
                          onClick={() => void seedStarterFlights()}
                          className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          Publish 12 Starter Flights
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAddFlight((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        {showAddFlight ? 'Close Form' : 'Add Group Flight'}
                      </button>
                    </div>
                  </div>

                  {showAddFlight && (
                    <form
                      onSubmit={handleCreateFlight}
                      className="p-4 border border-slate-200 rounded-xl bg-slate-50 grid grid-cols-1 sm:grid-cols-4 gap-3"
                    >
                      <div className="sm:col-span-4 flex flex-wrap items-center gap-3 pb-2 border-b border-slate-200">
                        <label className="text-xs font-semibold text-slate-700">
                          Pick Saved Airline (auto-fills logo &amp; code):
                        </label>
                        <select
                          value=""
                          onChange={(e) => {
                            const selected = airlines.find((a) => a.id === e.target.value);
                            if (selected) {
                              setNewFlight((prev) => ({
                                ...prev,
                                airline: selected.name,
                                airlineCode: selected.code,
                                flightNumber: prev.flightNumber || `${selected.code}-`,
                              }));
                            }
                          }}
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white min-w-[220px]"
                        >
                          <option value="">-- Choose from Saved Airlines --</option>
                          {airlines.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.code})
                            </option>
                          ))}
                        </select>
                        {newFlight.airline && (
                          <div className="inline-flex items-center gap-2 text-xs text-slate-700">
                            <AirlineLogo
                              airline={newFlight.airline}
                              airlineCode={newFlight.airlineCode}
                              size="sm"
                            />
                            <span className="font-medium">{newFlight.airline}</span>
                          </div>
                        )}
                      </div>

                      <select
                        value={newFlight.sector}
                        onChange={(e) =>
                          setNewFlight({
                            ...newFlight,
                            sector: e.target.value as Exclude<SectorCategory, 'all'>,
                          })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="ksa">Saudi Arabia</option>
                        <option value="uae">UAE</option>
                        <option value="gulf">Oman &amp; Gulf</option>
                        <option value="uk">United Kingdom</option>
                      </select>

                      <select
                        value={newFlight.tripType}
                        onChange={(e) =>
                          setNewFlight({
                            ...newFlight,
                            tripType: e.target.value as TripType,
                          })
                        }
                        aria-label="Trip Type"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="oneway">One-Way Group</option>
                        <option value="return">Return Group</option>
                      </select>

                      <select
                        value={newFlight.stopType}
                        onChange={(e) =>
                          setNewFlight({
                            ...newFlight,
                            stopType: e.target.value as FlightStopType,
                          })
                        }
                        aria-label="Direct or Indirect Flight"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="direct">Direct Flight</option>
                        <option value="indirect">Indirect / Connecting</option>
                      </select>

                      <input
                        type="text"
                        placeholder="Airline (e.g. SereneAir)"
                        value={newFlight.airline}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, airline: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="text"
                        placeholder={
                          newFlight.stopType === 'indirect'
                            ? 'Flight 1 # (e.g. EK-623)'
                            : 'Flight # (e.g. ER-811)'
                        }
                        value={newFlight.flightNumber}
                        onChange={(e) =>
                          setNewFlight({
                            ...newFlight,
                            flightNumber: e.target.value,
                            airlineCode: e.target.value.slice(0, 2) || 'AN',
                          })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="text"
                        placeholder="Origin City (Lahore)"
                        value={newFlight.originCity}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, originCity: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="text"
                        placeholder="Origin Code (LHE)"
                        value={newFlight.originCode}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, originCode: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="text"
                        placeholder="Destination City (Jeddah)"
                        value={newFlight.destinationCity}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, destinationCity: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="text"
                        placeholder="Dest Code (JED)"
                        value={newFlight.destinationCode}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, destinationCode: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="text"
                        placeholder="Date (e.g. 20 Dec 2026)"
                        value={newFlight.departureDate}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, departureDate: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="text"
                        placeholder={
                          newFlight.stopType === 'indirect'
                            ? 'Flight 1 Dep (e.g. 09:00)'
                            : 'Dep Time (e.g. 09:00)'
                        }
                        aria-label="Departure Time"
                        value={newFlight.departureTime}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, departureTime: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular"
                      />

                      <input
                        type="text"
                        placeholder={
                          newFlight.stopType === 'indirect'
                            ? 'Flight 1 Arr (e.g. 11:45)'
                            : 'Arr Time (e.g. 12:30)'
                        }
                        aria-label="Arrival Time"
                        value={newFlight.arrivalTime}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, arrivalTime: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular"
                      />

                      {newFlight.stopType === 'indirect' && (
                        <div className="sm:col-span-4 p-3 bg-amber-50/70 border border-amber-200 rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                          <div className="sm:col-span-4 text-[11px] font-semibold uppercase tracking-wide text-amber-900">
                            Connecting Flight 2 (Date, Time, Flight # &amp; PNR)
                          </div>
                          <input
                            type="text"
                            placeholder="Via City (e.g. Dubai)"
                            value={newFlight.viaCity || ''}
                            onChange={(e) =>
                              setNewFlight({ ...newFlight, viaCity: e.target.value })
                            }
                            className="px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Via Code (e.g. DXB)"
                            value={newFlight.viaCode || ''}
                            onChange={(e) =>
                              setNewFlight({
                                ...newFlight,
                                viaCode: e.target.value.toUpperCase(),
                              })
                            }
                            className="px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white font-mono-tabular uppercase"
                          />
                          <input
                            type="text"
                            placeholder="Flight 2 # (e.g. EK-803)"
                            value={newFlight.leg2FlightNumber || ''}
                            onChange={(e) =>
                              setNewFlight({
                                ...newFlight,
                                leg2FlightNumber: e.target.value.toUpperCase(),
                              })
                            }
                            className="px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white font-mono-tabular uppercase"
                          />
                          <input
                            type="text"
                            placeholder="Flight 2 Date (e.g. 21 Dec 2026)"
                            value={newFlight.leg2DepartureDate || ''}
                            onChange={(e) =>
                              setNewFlight({
                                ...newFlight,
                                leg2DepartureDate: e.target.value,
                              })
                            }
                            className="px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Flight 2 Dep (e.g. 14:20)"
                            value={newFlight.leg2DepartureTime || ''}
                            onChange={(e) =>
                              setNewFlight({
                                ...newFlight,
                                leg2DepartureTime: e.target.value,
                              })
                            }
                            className="px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white font-mono-tabular"
                          />
                          <input
                            type="text"
                            placeholder="Flight 2 Arr (e.g. 17:10)"
                            value={newFlight.leg2ArrivalTime || ''}
                            onChange={(e) =>
                              setNewFlight({
                                ...newFlight,
                                leg2ArrivalTime: e.target.value,
                              })
                            }
                            className="px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white font-mono-tabular"
                          />
                          <input
                            type="text"
                            placeholder="Connecting PNR (Optional)"
                            value={newFlight.leg2PnrCode || ''}
                            onChange={(e) =>
                              setNewFlight({
                                ...newFlight,
                                leg2PnrCode: e.target.value.toUpperCase(),
                              })
                            }
                            className="sm:col-span-2 px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white font-mono-tabular uppercase"
                          />
                        </div>
                      )}

                      <input
                        type="text"
                        placeholder="Baggage (30 kg)"
                        value={newFlight.baggage}
                        onChange={(e) =>
                          setNewFlight({ ...newFlight, baggage: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="number"
                        placeholder="Seats"
                        value={newFlight.seatsAvailable}
                        onChange={(e) =>
                          setNewFlight({
                            ...newFlight,
                            seatsAvailable: Number(e.target.value),
                          })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="number"
                        placeholder="Fare PKR"
                        value={newFlight.farePkr}
                        onChange={(e) =>
                          setNewFlight({
                            ...newFlight,
                            farePkr: Number(e.target.value),
                          })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />

                      <input
                        type="text"
                        placeholder="Flight 1 PNR (Optional)"
                        value={newFlight.pnrCode || ''}
                        onChange={(e) =>
                          setNewFlight({
                            ...newFlight,
                            pnrCode: e.target.value.toUpperCase(),
                          })
                        }
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular uppercase"
                      />

                      <div className="sm:col-span-4 flex justify-end items-center">
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                        >
                          Save New Flight
                        </button>
                      </div>
                    </form>
                  )}

                  {loadingFlights ? (
                    <FlightLoader
                      compact
                      title="Loading group flight inventory..."
                      subtitle="Fetching live flights & seats from Firebase"
                    />
                  ) : (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                    {flights.map((f) => {
                      const fDraft = flightDrafts[f.id] || {
                        seatsAvailable: f.seatsAvailable,
                        farePkr: f.farePkr,
                        stopType: f.stopType === 'indirect' ? 'indirect' : 'direct',
                        viaCity: f.viaCity || '',
                        viaCode: f.viaCode || '',
                        leg2FlightNumber: f.leg2FlightNumber || '',
                        leg2DepartureDate: f.leg2DepartureDate || '',
                        leg2DepartureTime: f.leg2DepartureTime || '',
                        leg2ArrivalTime: f.leg2ArrivalTime || '',
                        pnrCode: f.pnrCode || '',
                        leg2PnrCode: f.leg2PnrCode || '',
                        departureDate: f.departureDate,
                        departureTime: f.departureTime,
                        arrivalTime: f.arrivalTime,
                      };
                      const isIndirect = f.stopType === 'indirect';
                      return (
                        <div
                          key={f.id}
                          className="p-3.5 flex flex-col gap-3 bg-white text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <AirlineLogo
                                airline={f.airline}
                                airlineCode={f.airlineCode}
                                size="sm"
                              />
                              <div>
                                <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                                  <span>
                                    {isIndirect && f.viaCode
                                      ? `${f.originCode} → ${f.viaCode} → ${f.destinationCode}`
                                      : `${f.originCode} → ${f.destinationCode}`}{' '}
                                    · {f.flightNumber}
                                    {isIndirect && f.leg2FlightNumber
                                      ? ` + ${f.leg2FlightNumber}`
                                      : ''}{' '}
                                    ({f.airline})
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 text-[10px] font-bold uppercase rounded border ${
                                      isIndirect
                                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                                        : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                                    }`}
                                  >
                                    {isIndirect
                                      ? `Indirect${f.viaCode ? ` (Via ${f.viaCode})` : ''}`
                                      : 'Direct'}
                                  </span>
                                </div>
                                <div className="text-slate-500 mt-0.5 font-mono-tabular">
                                  {f.departureDate} ·{' '}
                                  {isIndirect
                                    ? `1st (${f.flightNumber}): ${f.departureTime}–${f.arrivalTime}${f.pnrCode ? ` [PNR: ${f.pnrCode}]` : ''} | 2nd (${f.leg2FlightNumber || 'Connecting'}): ${f.leg2DepartureDate || f.departureDate} ${f.leg2DepartureTime || '—'}–${f.leg2ArrivalTime || '—'}${f.leg2PnrCode ? ` [PNR: ${f.leg2PnrCode}]` : ''}`
                                    : `${f.departureTime}–${f.arrivalTime}${f.pnrCode ? ` [PNR: ${f.pnrCode}]` : ''}`}{' '}
                                  · {f.seatsAvailable} seats · PKR{' '}
                                  {f.farePkr.toLocaleString()}
                                </div>
                              </div>
                            </div>

                            {isFlightsSeeded && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateFlightInventory(f.id, {
                                      isActive: !f.isActive,
                                    })
                                  }
                                  className="px-2.5 py-1.5 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                                >
                                  {f.isActive ? 'Hide' : 'Show'}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${f.flightNumber}`}
                                  onClick={() =>
                                    void deleteFlight(f.id).then(() =>
                                      setActionNotice(`Deleted flight ${f.flightNumber}.`)
                                    )
                                  }
                                  className="p-1.5 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>

                          {isFlightsSeeded && (
                            <div className="space-y-2 pt-2 border-t border-slate-100">
                              <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex items-center gap-1 text-slate-600">
                                  <span>Route:</span>
                                  <select
                                    value={fDraft.stopType}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          stopType: e.target.value as FlightStopType,
                                        },
                                      }))
                                    }
                                    className="px-2 py-1 border border-slate-300 rounded bg-white"
                                  >
                                    <option value="direct">Direct</option>
                                    <option value="indirect">Indirect</option>
                                  </select>
                                </label>
                                <label className="inline-flex items-center gap-1 text-slate-600">
                                  <span>
                                    {fDraft.stopType === 'indirect' ? 'F1 Date:' : 'Date:'}
                                  </span>
                                  <input
                                    type="text"
                                    value={fDraft.departureDate}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          departureDate: e.target.value,
                                        },
                                      }))
                                    }
                                    placeholder="20 Dec 2026"
                                    className="w-28 px-2 py-1 border border-slate-300 rounded"
                                  />
                                </label>
                                <label className="inline-flex items-center gap-1 text-slate-600">
                                  <span>
                                    {fDraft.stopType === 'indirect' ? 'F1 Dep:' : 'Dep:'}
                                  </span>
                                  <input
                                    type="text"
                                    value={fDraft.departureTime}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          departureTime: e.target.value,
                                        },
                                      }))
                                    }
                                    placeholder="09:00"
                                    className="w-20 px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                                  />
                                </label>
                                <label className="inline-flex items-center gap-1 text-slate-600">
                                  <span>
                                    {fDraft.stopType === 'indirect' ? 'F1 Arr:' : 'Arr:'}
                                  </span>
                                  <input
                                    type="text"
                                    value={fDraft.arrivalTime}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          arrivalTime: e.target.value,
                                        },
                                      }))
                                    }
                                    placeholder="12:30"
                                    className="w-20 px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                                  />
                                </label>
                                <label className="inline-flex items-center gap-1 text-slate-600">
                                  <span>PNR:</span>
                                  <input
                                    type="text"
                                    value={fDraft.pnrCode}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          pnrCode: e.target.value.toUpperCase(),
                                        },
                                      }))
                                    }
                                    placeholder="Optional"
                                    className="w-24 px-2 py-1 border border-slate-300 rounded font-mono-tabular uppercase"
                                  />
                                </label>
                                <label className="inline-flex items-center gap-1 text-slate-600">
                                  <span>Seats:</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={500}
                                    value={fDraft.seatsAvailable}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          seatsAvailable: Number(e.target.value),
                                        },
                                      }))
                                    }
                                    className="w-16 px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                                  />
                                </label>
                                <label className="inline-flex items-center gap-1 text-slate-600">
                                  <span>PKR:</span>
                                  <input
                                    type="number"
                                    min={1000}
                                    max={5000000}
                                    value={fDraft.farePkr}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          farePkr: Number(e.target.value),
                                        },
                                      }))
                                    }
                                    className="w-24 px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAuthError('');
                                    if (
                                      fDraft.departureDate.trim().length < 4 ||
                                      fDraft.departureTime.trim().length < 4 ||
                                      fDraft.arrivalTime.trim().length < 4
                                    ) {
                                      setAuthError(
                                        `Enter valid departure date (e.g. 20 Dec 2026) and flight times (e.g. 09:00) for ${f.flightNumber}.`
                                      );
                                      return;
                                    }
                                    if (
                                      fDraft.stopType === 'indirect' &&
                                      (fDraft.viaCode.trim().length < 3 ||
                                        fDraft.leg2FlightNumber.trim().length < 2 ||
                                        fDraft.leg2DepartureTime.trim().length < 4 ||
                                        fDraft.leg2ArrivalTime.trim().length < 4)
                                    ) {
                                      setAuthError(
                                        `For Indirect flight ${f.flightNumber}, enter Via Code, Flight 2 #, Flight 2 Dep Time, and Flight 2 Arr Time.`
                                      );
                                      return;
                                    }
                                    void updateFlightInventory(f.id, {
                                      seatsAvailable: fDraft.seatsAvailable,
                                      farePkr: fDraft.farePkr,
                                      stopType: fDraft.stopType,
                                      viaCity:
                                        fDraft.stopType === 'indirect'
                                          ? fDraft.viaCity
                                          : '',
                                      viaCode:
                                        fDraft.stopType === 'indirect'
                                          ? fDraft.viaCode
                                          : '',
                                      leg2FlightNumber:
                                        fDraft.stopType === 'indirect'
                                          ? fDraft.leg2FlightNumber
                                          : '',
                                      leg2DepartureDate:
                                        fDraft.stopType === 'indirect'
                                          ? fDraft.leg2DepartureDate
                                          : '',
                                      leg2DepartureTime:
                                        fDraft.stopType === 'indirect'
                                          ? fDraft.leg2DepartureTime
                                          : '',
                                      leg2ArrivalTime:
                                        fDraft.stopType === 'indirect'
                                          ? fDraft.leg2ArrivalTime
                                          : '',
                                      pnrCode: fDraft.pnrCode,
                                      leg2PnrCode:
                                        fDraft.stopType === 'indirect'
                                          ? fDraft.leg2PnrCode
                                          : '',
                                      departureDate: fDraft.departureDate,
                                      departureTime: fDraft.departureTime,
                                      arrivalTime: fDraft.arrivalTime,
                                    })
                                      .then(() =>
                                        setActionNotice(
                                          `Updated ${f.flightNumber} (${fDraft.stopType === 'indirect' ? `Indirect via ${fDraft.viaCode.toUpperCase()}` : 'Direct'}).`
                                        )
                                      )
                                      .catch((err) =>
                                        setAuthError(
                                          err instanceof Error
                                            ? err.message
                                            : 'Unable to update flight.'
                                        )
                                      );
                                  }}
                                  className="px-3 py-1.5 font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer"
                                >
                                  Update
                                </button>
                              </div>

                              {fDraft.stopType === 'indirect' && (
                                <div className="flex flex-wrap items-center gap-2 p-2.5 bg-amber-50/70 border border-amber-200 rounded-lg">
                                  <span className="font-semibold text-amber-900 text-[11px]">
                                    Connecting Flight 2:
                                  </span>
                                  <input
                                    type="text"
                                    value={fDraft.viaCity}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: { ...fDraft, viaCity: e.target.value },
                                      }))
                                    }
                                    placeholder="Via City (Dubai)"
                                    className="w-24 px-2 py-1 border border-amber-300 rounded bg-white"
                                  />
                                  <input
                                    type="text"
                                    value={fDraft.viaCode}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          viaCode: e.target.value.toUpperCase(),
                                        },
                                      }))
                                    }
                                    placeholder="Via (DXB)"
                                    className="w-20 px-2 py-1 border border-amber-300 rounded bg-white font-mono-tabular uppercase"
                                  />
                                  <input
                                    type="text"
                                    value={fDraft.leg2FlightNumber}
                                    onChange={(e) =>
                                      setFlightDrafts((prev) => ({
                                        ...prev,
                                        [f.id]: {
                                          ...fDraft,
                                          leg2FlightNumber: e.target.value.toUpperCase(),
                                        },
                                      }))
                                    }
                                    placeholder="F2 # (EK-803)"
                                    className="w-24 px-2 py-1 border border-amber-300 rounded bg-white font-mono-tabular uppercase"
                                  />
                                  <label className="inline-flex items-center gap-1 text-amber-900">
                                    <span>F2 Date:</span>
                                    <input
                                      type="text"
                                      value={fDraft.leg2DepartureDate}
                                      onChange={(e) =>
                                        setFlightDrafts((prev) => ({
                                          ...prev,
                                          [f.id]: {
                                            ...fDraft,
                                            leg2DepartureDate: e.target.value,
                                          },
                                        }))
                                      }
                                      placeholder="21 Dec 2026"
                                      className="w-28 px-2 py-1 border border-amber-300 rounded bg-white"
                                    />
                                  </label>
                                  <label className="inline-flex items-center gap-1 text-amber-900">
                                    <span>F2 Dep:</span>
                                    <input
                                      type="text"
                                      value={fDraft.leg2DepartureTime}
                                      onChange={(e) =>
                                        setFlightDrafts((prev) => ({
                                          ...prev,
                                          [f.id]: {
                                            ...fDraft,
                                            leg2DepartureTime: e.target.value,
                                          },
                                        }))
                                      }
                                      placeholder="14:20"
                                      className="w-20 px-2 py-1 border border-amber-300 rounded bg-white font-mono-tabular"
                                    />
                                  </label>
                                  <label className="inline-flex items-center gap-1 text-amber-900">
                                    <span>F2 Arr:</span>
                                    <input
                                      type="text"
                                      value={fDraft.leg2ArrivalTime}
                                      onChange={(e) =>
                                        setFlightDrafts((prev) => ({
                                          ...prev,
                                          [f.id]: {
                                            ...fDraft,
                                            leg2ArrivalTime: e.target.value,
                                          },
                                        }))
                                      }
                                      placeholder="17:10"
                                      className="w-20 px-2 py-1 border border-amber-300 rounded bg-white font-mono-tabular"
                                    />
                                  </label>
                                  <label className="inline-flex items-center gap-1 text-amber-900">
                                    <span>F2 PNR:</span>
                                    <input
                                      type="text"
                                      value={fDraft.leg2PnrCode}
                                      onChange={(e) =>
                                        setFlightDrafts((prev) => ({
                                          ...prev,
                                          [f.id]: {
                                            ...fDraft,
                                            leg2PnrCode: e.target.value.toUpperCase(),
                                          },
                                        }))
                                      }
                                      placeholder="Optional"
                                      className="w-24 px-2 py-1 border border-amber-300 rounded bg-white font-mono-tabular uppercase"
                                    />
                                  </label>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
              )}

              {/* ADMIN: MANAGE AIRLINES & LOGOS */}
              {isAdmin && activeTab === 'admin_airlines' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-600">
                      Add airlines with custom uploaded logos or URLs. Logos automatically appear on Group Flights and Printed Tickets.
                    </p>
                    <div className="flex items-center gap-2">
                      {!isAirlinesSeeded && (
                        <button
                          type="button"
                          onClick={() => void seedStarterAirlines()}
                          className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          Publish 12 Starter Airlines
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAddAirline((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        {showAddAirline ? 'Close Form' : 'Add Airline & Logo'}
                      </button>
                    </div>
                  </div>

                  {showAddAirline && (
                    <form
                      onSubmit={handleCreateAirline}
                      className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                        <input
                          type="text"
                          placeholder="Airline Name (e.g. Fly Jinnah)"
                          value={newAirline.name}
                          onChange={(e) =>
                            setNewAirline({ ...newAirline, name: e.target.value })
                          }
                          className="sm:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          placeholder="IATA Code (e.g. 9P)"
                          value={newAirline.code}
                          onChange={(e) =>
                            setNewAirline({
                              ...newAirline,
                              code: e.target.value.toUpperCase(),
                            })
                          }
                          className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular uppercase"
                        />
                        <input
                          type="text"
                          placeholder="Paste Logo URL (or upload logo file)"
                          value={newAirline.logoUrl.startsWith('data:') ? '' : newAirline.logoUrl}
                          onChange={(e) =>
                            setNewAirline({ ...newAirline, logoUrl: e.target.value })
                          }
                          className="sm:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <label className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer">
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>Upload Logo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => void handleNewAirlineFile(e)}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2.5 text-xs text-slate-600">
                          <AirlineLogo
                            airline={newAirline.name || 'New Airline'}
                            airlineCode={newAirline.code || 'AN'}
                            logoUrl={newAirline.logoUrl}
                            size="md"
                          />
                          <span>
                            {newAirline.logoUrl
                              ? 'Logo preview ready'
                              : 'Upload PNG/JPG logo or paste an image URL'}
                          </span>
                        </div>
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                        >
                          Save Airline
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                    {airlines.map((a) => {
                      const aDraft = airlineDrafts[a.id] || {
                        name: a.name,
                        code: a.code,
                        logoUrl: a.logoUrl,
                      };
                      return (
                        <div
                          key={a.id}
                          className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <AirlineLogo
                              airline={aDraft.name}
                              airlineCode={aDraft.code}
                              logoUrl={aDraft.logoUrl}
                              size="md"
                            />
                            <div>
                              <div className="font-semibold text-slate-900">
                                {a.name} ({a.code})
                              </div>
                              <div className="text-slate-500 mt-0.5">
                                {a.logoUrl ? 'Custom logo attached' : 'Default IATA emblem'}
                                {!a.isActive ? ' · Hidden' : ''}
                              </div>
                            </div>
                          </div>

                          {isAirlinesSeeded && (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={aDraft.name}
                                onChange={(e) =>
                                  setAirlineDrafts((prev) => ({
                                    ...prev,
                                    [a.id]: { ...aDraft, name: e.target.value },
                                  }))
                                }
                                placeholder="Airline Name"
                                className="w-40 px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                value={aDraft.code}
                                onChange={(e) =>
                                  setAirlineDrafts((prev) => ({
                                    ...prev,
                                    [a.id]: {
                                      ...aDraft,
                                      code: e.target.value.toUpperCase(),
                                    },
                                  }))
                                }
                                placeholder="Code"
                                className="w-16 px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono-tabular uppercase"
                              />
                              <label className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 rounded bg-slate-50 hover:bg-slate-100 cursor-pointer font-medium">
                                <ImagePlus className="w-3.5 h-3.5" />
                                <span>Logo File</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    setAuthError('');
                                    try {
                                      const compressed = await resizeLogoFile(file);
                                      setAirlineDrafts((prev) => ({
                                        ...prev,
                                        [a.id]: { ...aDraft, logoUrl: compressed },
                                      }));
                                    } catch (err) {
                                      setAuthError(
                                        err instanceof Error
                                          ? err.message
                                          : 'Could not read logo image.'
                                      );
                                    }
                                  }}
                                  className="sr-only"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setAuthError('');
                                  void updateAirline(a.id, aDraft)
                                    .then(() =>
                                      setActionNotice(`Updated airline ${aDraft.name}.`)
                                    )
                                    .catch((err) =>
                                      setAuthError(
                                        err instanceof Error
                                          ? err.message
                                          : 'Unable to update airline.'
                                      )
                                    );
                                }}
                                className="px-2.5 py-1.5 font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateAirline(a.id, { isActive: !a.isActive })
                                }
                                className="px-2.5 py-1.5 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                              >
                                {a.isActive ? 'Hide' : 'Show'}
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${a.name}`}
                                onClick={() =>
                                  void deleteAirline(a.id)
                                    .then(() =>
                                      setActionNotice(`Deleted airline ${a.name}.`)
                                    )
                                    .catch((err) =>
                                      setAuthError(
                                        err instanceof Error
                                          ? err.message
                                          : 'Unable to delete airline.'
                                      )
                                    )
                                }
                                className="p-1.5 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ADMIN: MANAGE UMRAH PACKAGES */}
              {isAdmin && activeTab === 'admin_umrah' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-600">
                      Add new Umrah packages, update hotels, nights, or PKR prices, hide packages, or delete them.
                    </p>
                    <div className="flex items-center gap-2">
                      {!isUmrahSeeded && (
                        <button
                          type="button"
                          onClick={() => void seedStarterUmrahPackages()}
                          className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          Publish 3 Starter Packages
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAddUmrah((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        {showAddUmrah ? 'Close Form' : 'Add Umrah Package'}
                      </button>
                    </div>
                  </div>

                  {showAddUmrah && (
                    <form
                      onSubmit={handleCreateUmrah}
                      className="p-4 border border-slate-200 rounded-xl bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-3"
                    >
                      <input
                        type="text"
                        placeholder="Package Name (e.g. 14-Night Economy Umrah)"
                        value={newUmrah.name}
                        onChange={(e) => setNewUmrah({ ...newUmrah, name: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Duration (e.g. 14 Nights · 7 Makkah / 7 Madinah)"
                        value={newUmrah.duration}
                        onChange={(e) => setNewUmrah({ ...newUmrah, duration: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Makkah Hotel"
                        value={newUmrah.makkahHotel}
                        onChange={(e) => setNewUmrah({ ...newUmrah, makkahHotel: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Madinah Hotel"
                        value={newUmrah.madinahHotel}
                        onChange={(e) => setNewUmrah({ ...newUmrah, madinahHotel: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Haram Distance / Access (e.g. 450m Walking)"
                        value={newUmrah.distanceMakkah}
                        onChange={(e) => setNewUmrah({ ...newUmrah, distanceMakkah: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Sharing Type (Quad / Triple / Double)"
                        value={newUmrah.sharingType}
                        onChange={(e) => setNewUmrah({ ...newUmrah, sharingType: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Includes (Ticket · Visa · Transport · Ziyarat)"
                        value={newUmrah.includes}
                        onChange={(e) => setNewUmrah({ ...newUmrah, includes: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <input
                        type="number"
                        min={1000}
                        max={10000000}
                        placeholder="Price PKR (e.g. 215000)"
                        value={newUmrah.pricePkr}
                        onChange={(e) => setNewUmrah({ ...newUmrah, pricePkr: Number(e.target.value) })}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular"
                      />
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                        >
                          Save Umrah Package
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-3">
                    {umrahPackages.map((pkg) => {
                      const draft = umrahDrafts[pkg.id] || {
                        name: pkg.name,
                        duration: pkg.duration,
                        makkahHotel: pkg.makkahHotel,
                        madinahHotel: pkg.madinahHotel,
                        distanceMakkah: pkg.distanceMakkah,
                        sharingType: pkg.sharingType,
                        includes: pkg.includes,
                        pricePkr: pkg.pricePkr,
                      };
                      return (
                        <div
                          key={pkg.id}
                          className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-semibold text-sm text-slate-900">
                              {pkg.name} ·{' '}
                              <span className="font-mono-tabular text-blue-700">
                                PKR {pkg.pricePkr.toLocaleString()}
                              </span>
                            </div>
                            {isUmrahSeeded && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAuthError('');
                                    void updateUmrahPackage(pkg.id, {
                                      isActive: !pkg.isActive,
                                    }).catch((err) =>
                                      setAuthError(err instanceof Error ? err.message : 'Unable to update visibility.')
                                    );
                                  }}
                                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
                                >
                                  {pkg.isActive ? 'Hide' : 'Show'}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${pkg.name}`}
                                  onClick={() => {
                                    setAuthError('');
                                    void deleteUmrahPackage(pkg.id)
                                      .then(() =>
                                        setActionNotice(`Deleted Umrah package "${pkg.name}".`)
                                      )
                                      .catch((err) =>
                                        setAuthError(err instanceof Error ? err.message : 'Unable to delete package.')
                                      );
                                  }}
                                  className="p-1.5 text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>

                          {isUmrahSeeded && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-200">
                              <input
                                type="text"
                                value={draft.name}
                                onChange={(e) =>
                                  setUmrahDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...draft, name: e.target.value },
                                  }))
                                }
                                placeholder="Package Name"
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                value={draft.duration}
                                onChange={(e) =>
                                  setUmrahDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...draft, duration: e.target.value },
                                  }))
                                }
                                placeholder="Duration"
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                value={draft.makkahHotel}
                                onChange={(e) =>
                                  setUmrahDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...draft, makkahHotel: e.target.value },
                                  }))
                                }
                                placeholder="Makkah Hotel"
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                value={draft.madinahHotel}
                                onChange={(e) =>
                                  setUmrahDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...draft, madinahHotel: e.target.value },
                                  }))
                                }
                                placeholder="Madinah Hotel"
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                value={draft.distanceMakkah}
                                onChange={(e) =>
                                  setUmrahDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...draft, distanceMakkah: e.target.value },
                                  }))
                                }
                                placeholder="Haram Access"
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                value={draft.sharingType}
                                onChange={(e) =>
                                  setUmrahDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...draft, sharingType: e.target.value },
                                  }))
                                }
                                placeholder="Sharing Type"
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="text"
                                value={draft.includes}
                                onChange={(e) =>
                                  setUmrahDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...draft, includes: e.target.value },
                                  }))
                                }
                                placeholder="Included Services"
                                className="sm:col-span-2 px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                              />
                              <input
                                type="number"
                                min={1000}
                                max={10000000}
                                value={draft.pricePkr}
                                onChange={(e) =>
                                  setUmrahDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...draft, pricePkr: Number(e.target.value) },
                                  }))
                                }
                                placeholder="Price PKR"
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono-tabular"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setAuthError('');
                                  if (
                                    draft.name.trim().length < 2 ||
                                    draft.makkahHotel.trim().length < 2 ||
                                    draft.madinahHotel.trim().length < 2
                                  ) {
                                    setAuthError('Package name, Makkah hotel, and Madinah hotel must be at least 2 characters.');
                                    return;
                                  }
                                  void updateUmrahPackage(pkg.id, draft)
                                    .then(() => setActionNotice(`Updated "${draft.name}".`))
                                    .catch((err) =>
                                      setAuthError(err instanceof Error ? err.message : 'Unable to update package.')
                                    );
                                }}
                                className="px-3 py-1.5 font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer"
                              >
                                Update Package
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ADMIN: B2B AGENTS */}
              {isAdmin && activeTab === 'admin_agents' && (
                <div className="space-y-3">
                  {allAgents.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 rounded-xl bg-slate-50 text-sm text-slate-600">
                      No partner travel agencies registered yet.
                    </div>
                  ) : (
                    allAgents.map((agent) => (
                      <div
                        key={agent.uid}
                        className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3">
                          {agent.logoUrl && (
                            <img
                              src={agent.logoUrl}
                              alt={`${agent.agencyName} logo`}
                              className="w-10 h-10 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                            />
                          )}
                          <div>
                            <div className="font-semibold text-sm text-slate-900">
                              {agent.agencyName} ({agent.city})
                            </div>
                            <div className="text-xs text-slate-600 mt-0.5">
                              Owner: {agent.ownerName} · {agent.phone} · {agent.email}
                            </div>
                            {agent.address && (
                              <div className="text-xs text-slate-500 mt-0.5">
                                Address: {agent.address}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={agent.status}
                            onChange={(e) => {
                              void updateAgentStatusByAdmin(
                                agent.uid,
                                e.target.value as AgentStatus
                              ).then(() =>
                                setActionNotice(
                                  `Updated ${agent.agencyName} to ${e.target.value}.`
                                )
                              );
                            }}
                            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="suspended">Suspended</option>
                          </select>

                          <button
                            type="button"
                            aria-label={`Delete ${agent.agencyName}`}
                            onClick={() => {
                              void deleteAgent(agent.uid).then(() =>
                                setActionNotice(`Deleted agent ${agent.agencyName}.`)
                              );
                            }}
                            className="p-2 text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>

    <TicketPrintModal
      booking={printingBooking}
      onClose={() => setPrintingBooking(null)}
    />
    </>
  );
};
