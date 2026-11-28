import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  MessageCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AGENCY_CONTACT, SectorCategory, TripType } from '../data/travelData';
import {
  AgentStatus,
  BookingStatus,
  InquiryStatus,
  NewFlightInput,
  NewUmrahPackageInput,
  useFirebase,
} from '../context/FirebaseContext';

interface PortalDashboardModalProps {
  open: boolean;
  onClose: () => void;
}

type PortalSectionTab =
  | 'my_bookings'
  | 'my_inquiries'
  | 'agent_profile'
  | 'admin_flights'
  | 'admin_umrah'
  | 'admin_bookings'
  | 'admin_inquiries'
  | 'admin_agents';

const STATUS_TEXT: Record<string, string> = {
  pending: 'Pending Review',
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
    umrahPackages,
    isUmrahSeeded,
    myBookings,
    myInquiries,
    myAgentProfile,
    allBookings,
    allInquiries,
    allAgents,
    signInWithGoogle,
    signOutUser,
    seedStarterFlights,
    createFlight,
    updateFlightInventory,
    deleteFlight,
    seedStarterUmrahPackages,
    createUmrahPackage,
    updateUmrahPackage,
    deleteUmrahPackage,
    cancelMyBooking,
    updateBookingByAdmin,
    deleteBooking,
    updateInquiryByAdmin,
    saveAgentProfile,
    updateAgentStatusByAdmin,
    deleteAgent,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<PortalSectionTab>('my_bookings');
  const [authError, setAuthError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  // Partner agency form state
  const [agencyName, setAgencyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [agentPhone, setAgentPhone] = useState('');
  const [agentCity, setAgentCity] = useState('');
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
    departureDate: '',
    departureTime: '09:00',
    arrivalTime: '12:30',
    baggage: '30 kg + 7 kg hand',
    seatsAvailable: 12,
    farePkr: 95000,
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

  // Local draft edits for Admin bookings/inquiries/flights/umrah
  const [bookingDrafts, setBookingDrafts] = useState<
    Record<string, { status: BookingStatus; pnrCode: string; adminNote: string }>
  >({});
  const [inquiryDrafts, setInquiryDrafts] = useState<
    Record<string, { status: InquiryStatus; adminNote: string }>
  >({});
  const [flightDrafts, setFlightDrafts] = useState<
    Record<string, { seatsAvailable: number; farePkr: number }>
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
    } else if (user) {
      setOwnerName(user.displayName || '');
    }
  }, [myAgentProfile, user]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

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
      });
      setActionNotice('Partner agency profile saved to database.');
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
      newFlight.departureDate.trim().length < 4
    ) {
      setAuthError(
        'Please fill airline, flight number, 3-letter origin/destination codes, and departure date (at least 4 characters).'
      );
      return;
    }
    try {
      await createFlight(newFlight);
      setShowAddFlight(false);
      setActionNotice(`Added flight ${newFlight.flightNumber.toUpperCase()} to live database.`);
      setNewFlight({
        ...newFlight,
        airline: '',
        airlineCode: '',
        flightNumber: '',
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-xs"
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
                ? 'Al-Noman Admin & Agent Dashboard'
                : 'Al-Noman Agent & Client Portal'}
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
                  Sign in to track your seat holds, view PNR updates, register as a B2B partner travel agency, or manage flights and bookings if you are an Al-Noman administrator.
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
                  {myBookings.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 rounded-xl bg-slate-50 text-sm text-slate-600">
                      You have no seat hold bookings yet. Select any flight in Group Flights and click Hold Seat.
                    </div>
                  ) : (
                    myBookings.map((b) => (
                      <div
                        key={b.id}
                        className="p-4 border border-slate-200 rounded-xl bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="font-semibold text-slate-900 text-sm">
                            {b.route} · {b.flightNumber}
                          </div>
                          <div className="text-xs text-slate-600 font-mono-tabular">
                            {b.departureDate} · {b.seatsRequested} seat(s) · PKR{' '}
                            {b.farePkr.toLocaleString()}
                          </div>
                          <div className="text-xs text-slate-700">
                            Status:{' '}
                            <span className="font-semibold">
                              {STATUS_TEXT[b.status] || b.status}
                            </span>
                            {b.pnrCode ? ` · PNR: ${b.pnrCode}` : ''}
                          </div>
                          {b.adminNote && (
                            <p className="text-xs text-blue-800">
                              Desk Note: {b.adminNote}
                            </p>
                          )}
                        </div>
                        {b.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => void cancelMyBooking(b.id)}
                            className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors self-start sm:self-center cursor-pointer"
                          >
                            Cancel Hold
                          </button>
                        )}
                      </div>
                    ))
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
                            Al-Noman Reply: {inq.adminNote}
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
                        placeholder="+92 308 2182010"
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
                  {allBookings.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 rounded-xl bg-slate-50 text-sm text-slate-600">
                      No seat hold requests submitted yet.
                    </div>
                  ) : (
                    allBookings.map((b) => {
                      const draft = bookingDrafts[b.id] || {
                        status: b.status,
                        pnrCode: b.pnrCode,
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
                                {b.route} ({b.flightNumber}) · {b.departureDate} ·{' '}
                                {b.seatsRequested} seat(s) · PKR{' '}
                                {b.farePkr.toLocaleString()}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                Account: {b.userEmail}
                              </div>
                            </div>
                            <a
                              href={`https://wa.me/${b.phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                                `Assalam-o-Alaikum ${b.customerName}, regarding your Al-Noman International booking for ${b.route} (${b.flightNumber}).`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp Client
                            </a>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-200">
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
                              className="sm:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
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
                              placeholder="PNR Code (e.g. X7K9PQ)"
                              className="sm:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular"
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
                              className="sm:col-span-7 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                            />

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
                      {!isFlightsSeeded && (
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
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="oneway">One-Way Group</option>
                        <option value="return">Return Group</option>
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
                        placeholder="Flight # (e.g. ER-811)"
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

                      <div className="sm:col-span-4 flex justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                        >
                          Save New Flight
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                    {flights.map((f) => {
                      const fDraft = flightDrafts[f.id] || {
                        seatsAvailable: f.seatsAvailable,
                        farePkr: f.farePkr,
                      };
                      return (
                        <div
                          key={f.id}
                          className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white text-xs"
                        >
                          <div>
                            <div className="font-semibold text-slate-900">
                              {f.originCode} → {f.destinationCode} · {f.flightNumber} (
                              {f.airline})
                            </div>
                            <div className="text-slate-500 mt-0.5 font-mono-tabular">
                              {f.departureDate} · {f.seatsAvailable} seats · PKR{' '}
                              {f.farePkr.toLocaleString()}
                            </div>
                          </div>

                          {isFlightsSeeded && (
                            <div className="flex flex-wrap items-center gap-2">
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
                                onClick={() =>
                                  void updateFlightInventory(f.id, {
                                    seatsAvailable: fDraft.seatsAvailable,
                                    farePkr: fDraft.farePkr,
                                  }).then(() =>
                                    setActionNotice(`Saved seats and fare for ${f.flightNumber}.`)
                                  )
                                }
                                className="px-2.5 py-1.5 font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer"
                              >
                                Update
                              </button>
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
                        <div>
                          <div className="font-semibold text-sm text-slate-900">
                            {agent.agencyName} ({agent.city})
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            Owner: {agent.ownerName} · {agent.phone} · {agent.email}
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
  );
};
