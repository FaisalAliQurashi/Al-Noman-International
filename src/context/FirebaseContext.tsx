import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ADMIN_EMAILS,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  AirlineItem,
  FlightStopType,
  GROUP_FLIGHTS,
  GroupFlight,
  POPULAR_AIRLINES,
  SectorCategory,
  TripType,
  UMRAH_PACKAGES,
  UmrahPackage,
} from '../data/travelData';

export type BookingStatus = 'pending' | 'confirmed' | 'pnr_issued' | 'cancelled';
export type InquiryStatus = 'new' | 'in_progress' | 'resolved';
export type AgentStatus = 'pending' | 'approved' | 'suspended';

export interface FirestoreFlight extends GroupFlight {
  isActive: boolean;
}

export interface FirestoreAirline extends AirlineItem {
  isActive: boolean;
}

export type NewAirlineInput = Omit<AirlineItem, 'id'>;

export interface FirestoreUmrahPackage extends UmrahPackage {
  isActive: boolean;
}

export type NewUmrahPackageInput = Omit<UmrahPackage, 'id'>;

export interface SeatBookingRecord {
  id: string;
  userId: string;
  userEmail: string;
  customerName: string;
  phone: string;
  flightId: string;
  flightNumber: string;
  route: string;
  departureDate: string;
  seatsRequested: number;
  farePkr: number;
  status: BookingStatus;
  pnrCode: string;
  leg2PnrCode?: string;
  adminNote: string;
  passengerName?: string;
  passportNumber?: string;
  agentAgencyName?: string;
  agentPhone?: string;
  ticketRemarks?: string;
  passengers?: string[];
}

export interface TravelInquiryRecord {
  id: string;
  userId: string;
  userEmail: string;
  customerName: string;
  phone: string;
  serviceType: string;
  message: string;
  status: InquiryStatus;
  adminNote: string;
}

export interface AgentProfileRecord {
  uid: string;
  email: string;
  agencyName: string;
  ownerName: string;
  phone: string;
  city: string;
  address?: string;
  logoUrl?: string;
  status: AgentStatus;
}

export interface NewFlightInput {
  sector: Exclude<SectorCategory, 'all'>;
  airline: string;
  airlineCode: string;
  flightNumber: string;
  originCity: string;
  originCode: string;
  destinationCity: string;
  destinationCode: string;
  tripType: TripType;
  stopType: FlightStopType;
  viaCity?: string;
  viaCode?: string;
  leg2FlightNumber?: string;
  leg2DepartureDate?: string;
  leg2DepartureTime?: string;
  leg2ArrivalTime?: string;
  pnrCode?: string;
  leg2PnrCode?: string;
  departureDate: string;
  departureTime: string;
  arrivalTime: string;
  baggage: string;
  seatsAvailable: number;
  farePkr: number;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  flights: FirestoreFlight[];
  isFlightsSeeded: boolean;
  loadingFlights: boolean;
  airlines: FirestoreAirline[];
  isAirlinesSeeded: boolean;
  loadingAirlines: boolean;
  umrahPackages: FirestoreUmrahPackage[];
  isUmrahSeeded: boolean;
  loadingUmrah: boolean;
  myBookings: SeatBookingRecord[];
  loadingMyBookings: boolean;
  myInquiries: TravelInquiryRecord[];
  myAgentProfile: AgentProfileRecord | null;
  allBookings: SeatBookingRecord[];
  loadingAllBookings: boolean;
  allInquiries: TravelInquiryRecord[];
  allAgents: AgentProfileRecord[];
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  seedStarterFlights: () => Promise<void>;
  createFlight: (input: NewFlightInput) => Promise<void>;
  updateFlightInventory: (
    flightId: string,
    updates: Partial<
      Pick<
        FirestoreFlight,
        | 'seatsAvailable'
        | 'farePkr'
        | 'isActive'
        | 'stopType'
        | 'viaCity'
        | 'viaCode'
        | 'leg2FlightNumber'
        | 'leg2DepartureDate'
        | 'leg2DepartureTime'
        | 'leg2ArrivalTime'
        | 'pnrCode'
        | 'leg2PnrCode'
        | 'departureDate'
        | 'departureTime'
        | 'arrivalTime'
      >
    >
  ) => Promise<void>;
  deleteFlight: (flightId: string) => Promise<void>;
  seedStarterAirlines: () => Promise<void>;
  createAirline: (input: NewAirlineInput) => Promise<void>;
  updateAirline: (
    airlineId: string,
    updates: Partial<Omit<FirestoreAirline, 'id'>>
  ) => Promise<void>;
  deleteAirline: (airlineId: string) => Promise<void>;
  seedStarterUmrahPackages: () => Promise<void>;
  createUmrahPackage: (input: NewUmrahPackageInput) => Promise<void>;
  updateUmrahPackage: (
    packageId: string,
    updates: Partial<Omit<FirestoreUmrahPackage, 'id'>>
  ) => Promise<void>;
  deleteUmrahPackage: (packageId: string) => Promise<void>;
  createSeatBooking: (params: {
    flight: FirestoreFlight;
    customerName: string;
    phone: string;
    seatsRequested: number;
    passengerName?: string;
    passportNumber?: string;
    agentAgencyName?: string;
    agentPhone?: string;
    ticketRemarks?: string;
    passengers?: string[];
  }) => Promise<string>;
  saveBookingPassengerDetails: (
    bookingId: string,
    details: {
      passengerName: string;
      passportNumber: string;
      agentAgencyName: string;
      agentPhone: string;
      ticketRemarks: string;
      passengers: string[];
    }
  ) => Promise<void>;
  cancelMyBooking: (bookingId: string) => Promise<void>;
  updateBookingByAdmin: (
    bookingId: string,
    updates: {
      status: BookingStatus;
      pnrCode: string;
      leg2PnrCode?: string;
      adminNote: string;
    }
  ) => Promise<void>;
  deleteBooking: (bookingId: string) => Promise<void>;
  createInquiry: (params: {
    customerName: string;
    phone: string;
    serviceType: string;
    message: string;
  }) => Promise<string>;
  updateInquiryByAdmin: (
    inquiryId: string,
    updates: { status: InquiryStatus; adminNote: string }
  ) => Promise<void>;
  deleteInquiry: (inquiryId: string) => Promise<void>;
  saveAgentProfile: (params: {
    agencyName: string;
    ownerName: string;
    phone: string;
    city: string;
    address?: string;
    logoUrl?: string;
  }) => Promise<void>;
  updateAgentStatusByAdmin: (agentUid: string, status: AgentStatus) => Promise<void>;
  deleteAgent: (agentUid: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

const sanitizeText = (val: string, maxLen: number) =>
  val.trim().slice(0, maxLen);

const sanitizePhone = (val: string) =>
  val.trim().replace(/[^\d+\s-]/g, '').slice(0, 30);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [firestoreFlights, setFirestoreFlights] = useState<FirestoreFlight[]>([]);
  const [loadingFlights, setLoadingFlights] = useState(true);

  const [firestoreAirlines, setFirestoreAirlines] = useState<FirestoreAirline[]>([]);
  const [loadingAirlines, setLoadingAirlines] = useState(true);

  const [firestoreUmrah, setFirestoreUmrah] = useState<FirestoreUmrahPackage[]>([]);
  const [loadingUmrah, setLoadingUmrah] = useState(true);

  const [myBookings, setMyBookings] = useState<SeatBookingRecord[]>([]);
  const [loadingMyBookings, setLoadingMyBookings] = useState(false);
  const [myInquiries, setMyInquiries] = useState<TravelInquiryRecord[]>([]);
  const [myAgentProfile, setMyAgentProfile] = useState<AgentProfileRecord | null>(null);

  const [allBookings, setAllBookings] = useState<SeatBookingRecord[]>([]);
  const [loadingAllBookings, setLoadingAllBookings] = useState(false);
  const [allInquiries, setAllInquiries] = useState<TravelInquiryRecord[]>([]);
  const [allAgents, setAllAgents] = useState<AgentProfileRecord[]>([]);

  // Auth listener & admin check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const emailLower = (currentUser.email || '').toLowerCase();
      if (currentUser.emailVerified && ADMIN_EMAILS.includes(emailLower)) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdmin(adminSnap.exists() && currentUser.emailVerified);
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  // Public Flights listener
  useEffect(() => {
    const q = query(collection(db, 'flights'), orderBy('departureDate', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: FirestoreFlight[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            sector: data.sector,
            airline: data.airline,
            airlineCode: data.airlineCode,
            flightNumber: data.flightNumber,
            originCity: data.originCity,
            originCode: data.originCode,
            destinationCity: data.destinationCity,
            destinationCode: data.destinationCode,
            tripType: data.tripType,
            stopType: data.stopType === 'indirect' ? 'indirect' : 'direct',
            viaCity: data.viaCity || '',
            viaCode: data.viaCode || '',
            leg2FlightNumber: data.leg2FlightNumber || '',
            leg2DepartureDate: data.leg2DepartureDate || '',
            leg2DepartureTime: data.leg2DepartureTime || '',
            leg2ArrivalTime: data.leg2ArrivalTime || '',
            pnrCode: data.pnrCode || '',
            leg2PnrCode: data.leg2PnrCode || '',
            departureDate: data.departureDate,
            departureTime: data.departureTime,
            arrivalTime: data.arrivalTime,
            baggage: data.baggage,
            seatsAvailable: Number(data.seatsAvailable ?? 0),
            farePkr: Number(data.farePkr ?? 0),
            isActive: Boolean(data.isActive ?? true),
          };
        });
        setFirestoreFlights(list);
        setLoadingFlights(false);
      },
      (error) => {
        setLoadingFlights(false);
        handleFirestoreError(error, OperationType.LIST, 'flights');
      }
    );
    return () => unsub();
  }, []);

  // Public Airlines listener
  useEffect(() => {
    const q = query(collection(db, 'airlines'), orderBy('name', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: FirestoreAirline[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name,
            code: data.code,
            logoUrl: data.logoUrl || '',
            isActive: Boolean(data.isActive ?? true),
          };
        });
        setFirestoreAirlines(list);
        setLoadingAirlines(false);
      },
      (error) => {
        setLoadingAirlines(false);
        handleFirestoreError(error, OperationType.LIST, 'airlines');
      }
    );
    return () => unsub();
  }, []);

  // Public Umrah Packages listener
  useEffect(() => {
    const q = query(collection(db, 'umrahPackages'), orderBy('pricePkr', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: FirestoreUmrahPackage[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name,
            duration: data.duration,
            makkahHotel: data.makkahHotel,
            madinahHotel: data.madinahHotel,
            distanceMakkah: data.distanceMakkah,
            sharingType: data.sharingType,
            includes: data.includes,
            pricePkr: Number(data.pricePkr ?? 0),
            isActive: Boolean(data.isActive ?? true),
          };
        });
        setFirestoreUmrah(list);
        setLoadingUmrah(false);
      },
      (error) => {
        setLoadingUmrah(false);
        handleFirestoreError(error, OperationType.LIST, 'umrahPackages');
      }
    );
    return () => unsub();
  }, []);

  // User-scoped Bookings, Inquiries, and Agent Profile listeners
  useEffect(() => {
    if (!authReady || !user) {
      setMyBookings([]);
      setMyInquiries([]);
      setMyAgentProfile(null);
      setLoadingMyBookings(false);
      return;
    }

    setLoadingMyBookings(true);
    const bookingsQuery = query(
      collection(db, 'bookings'),
      where('userId', '==', user.uid)
    );
    const unsubBookings = onSnapshot(
      bookingsQuery,
      (snap) => {
        setMyBookings(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              userEmail: data.userEmail,
              customerName: data.customerName,
              phone: data.phone,
              flightId: data.flightId,
              flightNumber: data.flightNumber,
              route: data.route,
              departureDate: data.departureDate,
              seatsRequested: Number(data.seatsRequested ?? 1),
              farePkr: Number(data.farePkr ?? 0),
              status: data.status,
              pnrCode: data.pnrCode || '',
              leg2PnrCode: data.leg2PnrCode || '',
              adminNote: data.adminNote || '',
              passengerName: data.passengerName || '',
              passportNumber: data.passportNumber || '',
              agentAgencyName: data.agentAgencyName || '',
              agentPhone: data.agentPhone || '',
              ticketRemarks: data.ticketRemarks || '',
              passengers: Array.isArray(data.passengers) ? data.passengers : [],
            };
          })
        );
        setLoadingMyBookings(false);
      },
      (error) => {
        setLoadingMyBookings(false);
        handleFirestoreError(error, OperationType.LIST, 'bookings');
      }
    );

    const inquiriesQuery = query(
      collection(db, 'inquiries'),
      where('userId', '==', user.uid)
    );
    const unsubInquiries = onSnapshot(
      inquiriesQuery,
      (snap) => {
        setMyInquiries(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              userEmail: data.userEmail,
              customerName: data.customerName,
              phone: data.phone,
              serviceType: data.serviceType,
              message: data.message,
              status: data.status,
              adminNote: data.adminNote || '',
            };
          })
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'inquiries');
      }
    );

    const unsubAgent = onSnapshot(
      doc(db, 'agents', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setMyAgentProfile({
            uid: data.uid,
            email: data.email,
            agencyName: data.agencyName,
            ownerName: data.ownerName,
            phone: data.phone,
            city: data.city,
            address: data.address || '',
            logoUrl: data.logoUrl || '',
            status: data.status,
          });
        } else {
          setMyAgentProfile(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `agents/${user.uid}`);
      }
    );

    return () => {
      unsubBookings();
      unsubInquiries();
      unsubAgent();
    };
  }, [authReady, user]);

  // Admin-scoped listeners (all bookings, inquiries, agents)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setAllBookings([]);
      setAllInquiries([]);
      setAllAgents([]);
      setLoadingAllBookings(false);
      return;
    }

    setLoadingAllBookings(true);
    const unsubAllBookings = onSnapshot(
      collection(db, 'bookings'),
      (snap) => {
        setAllBookings(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              userEmail: data.userEmail,
              customerName: data.customerName,
              phone: data.phone,
              flightId: data.flightId,
              flightNumber: data.flightNumber,
              route: data.route,
              departureDate: data.departureDate,
              seatsRequested: Number(data.seatsRequested ?? 1),
              farePkr: Number(data.farePkr ?? 0),
              status: data.status,
              pnrCode: data.pnrCode || '',
              leg2PnrCode: data.leg2PnrCode || '',
              adminNote: data.adminNote || '',
              passengerName: data.passengerName || '',
              passportNumber: data.passportNumber || '',
              agentAgencyName: data.agentAgencyName || '',
              agentPhone: data.agentPhone || '',
              ticketRemarks: data.ticketRemarks || '',
              passengers: Array.isArray(data.passengers) ? data.passengers : [],
            };
          })
        );
        setLoadingAllBookings(false);
      },
      (error) => {
        setLoadingAllBookings(false);
        handleFirestoreError(error, OperationType.LIST, 'bookings');
      }
    );

    const unsubAllInquiries = onSnapshot(
      collection(db, 'inquiries'),
      (snap) => {
        setAllInquiries(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              userEmail: data.userEmail,
              customerName: data.customerName,
              phone: data.phone,
              serviceType: data.serviceType,
              message: data.message,
              status: data.status,
              adminNote: data.adminNote || '',
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'inquiries')
    );

    const unsubAllAgents = onSnapshot(
      collection(db, 'agents'),
      (snap) => {
        setAllAgents(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              uid: data.uid,
              email: data.email,
              agencyName: data.agencyName,
              ownerName: data.ownerName,
              phone: data.phone,
              city: data.city,
              address: data.address || '',
              logoUrl: data.logoUrl || '',
              status: data.status,
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'agents')
    );

    return () => {
      unsubAllBookings();
      unsubAllInquiries();
      unsubAllAgents();
    };
  }, [authReady, user, isAdmin]);

  const signInWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        throw new Error(
          `Domain "${host}" is not authorized in Firebase Authentication. Add "${host}" in Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      }
      throw error;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const seedStarterFlights = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Sign in required.');
    for (const flight of GROUP_FLIGHTS) {
      try {
        await setDoc(doc(db, 'flights', flight.id), {
          sector: flight.sector,
          airline: sanitizeText(flight.airline, 80),
          airlineCode: sanitizeText(flight.airlineCode, 10),
          flightNumber: sanitizeText(flight.flightNumber, 20),
          originCity: sanitizeText(flight.originCity, 50),
          originCode: sanitizeText(flight.originCode, 10),
          destinationCity: sanitizeText(flight.destinationCity, 50),
          destinationCode: sanitizeText(flight.destinationCode, 10),
          tripType: flight.tripType,
          stopType: flight.stopType === 'indirect' ? 'indirect' : 'direct',
          departureDate: sanitizeText(flight.departureDate, 40),
          departureTime: sanitizeText(flight.departureTime, 20),
          arrivalTime: sanitizeText(flight.arrivalTime, 20),
          baggage: sanitizeText(flight.baggage, 60),
          seatsAvailable: Math.max(0, Math.min(500, flight.seatsAvailable)),
          farePkr: Math.max(1000, Math.min(5000000, flight.farePkr)),
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `flights/${flight.id}`);
      }
    }
  }, []);

  // Auto-seed starter flights on first Admin visit if database is empty
  useEffect(() => {
    if (authReady && isAdmin && !loadingFlights && firestoreFlights.length === 0) {
      void seedStarterFlights();
    }
  }, [authReady, isAdmin, loadingFlights, firestoreFlights.length, seedStarterFlights]);

  const createFlight = useCallback(async (input: NewFlightInput) => {
    const cleanId = `an-${input.sector}-${Date.now()}`;
    const rawSeats = Number(input.seatsAvailable);
    const rawFare = Number(input.farePkr);
    const airlineClean = sanitizeText(input.airline, 80);
    const flightNoClean = sanitizeText(input.flightNumber.toUpperCase(), 20);
    const codeClean =
      sanitizeText(input.airlineCode.toUpperCase(), 10) ||
      airlineClean.slice(0, 2).toUpperCase() ||
      'AN';
    try {
      await setDoc(doc(db, 'flights', cleanId), {
        sector: input.sector,
        airline: airlineClean,
        airlineCode: codeClean.length >= 2 ? codeClean : 'AN',
        flightNumber: flightNoClean,
        originCity: sanitizeText(input.originCity, 50) || 'Lahore',
        originCode: sanitizeText(input.originCode.toUpperCase(), 10) || 'LHE',
        destinationCity: sanitizeText(input.destinationCity, 50) || 'Jeddah',
        destinationCode: sanitizeText(input.destinationCode.toUpperCase(), 10) || 'JED',
        tripType: input.tripType,
        stopType: input.stopType === 'indirect' ? 'indirect' : 'direct',
        viaCity:
          input.stopType === 'indirect'
            ? sanitizeText(input.viaCity || '', 50)
            : '',
        viaCode:
          input.stopType === 'indirect'
            ? sanitizeText((input.viaCode || '').toUpperCase(), 10)
            : '',
        leg2FlightNumber:
          input.stopType === 'indirect'
            ? sanitizeText((input.leg2FlightNumber || '').toUpperCase(), 20)
            : '',
        leg2DepartureDate:
          input.stopType === 'indirect'
            ? sanitizeText(input.leg2DepartureDate || '', 40)
            : '',
        leg2DepartureTime:
          input.stopType === 'indirect'
            ? sanitizeText(input.leg2DepartureTime || '', 20)
            : '',
        leg2ArrivalTime:
          input.stopType === 'indirect'
            ? sanitizeText(input.leg2ArrivalTime || '', 20)
            : '',
        pnrCode: sanitizeText((input.pnrCode || '').toUpperCase(), 30),
        leg2PnrCode:
          input.stopType === 'indirect'
            ? sanitizeText((input.leg2PnrCode || '').toUpperCase(), 30)
            : '',
        departureDate: sanitizeText(input.departureDate, 40),
        departureTime:
          sanitizeText(input.departureTime, 20).length >= 4
            ? sanitizeText(input.departureTime, 20)
            : '09:00',
        arrivalTime:
          sanitizeText(input.arrivalTime, 20).length >= 4
            ? sanitizeText(input.arrivalTime, 20)
            : '12:30',
        baggage: sanitizeText(input.baggage, 60) || '30 kg + 7 kg hand',
        seatsAvailable: Math.max(0, Math.min(500, Number.isFinite(rawSeats) ? rawSeats : 0)),
        farePkr: Math.max(1000, Math.min(5000000, Number.isFinite(rawFare) ? rawFare : 1000)),
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `flights/${cleanId}`);
    }
  }, []);

  const updateFlightInventory = useCallback(
    async (
      flightId: string,
      updates: Partial<
        Pick<
          FirestoreFlight,
          | 'seatsAvailable'
          | 'farePkr'
          | 'isActive'
          | 'stopType'
          | 'viaCity'
          | 'viaCode'
          | 'leg2FlightNumber'
          | 'leg2DepartureDate'
          | 'leg2DepartureTime'
          | 'leg2ArrivalTime'
          | 'pnrCode'
          | 'leg2PnrCode'
          | 'departureDate'
          | 'departureTime'
          | 'arrivalTime'
        >
      >
    ) => {
      try {
        const payload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (updates.seatsAvailable !== undefined) {
          const rawSeats = Number(updates.seatsAvailable);
          payload.seatsAvailable = Math.max(
            0,
            Math.min(500, Number.isFinite(rawSeats) ? rawSeats : 0)
          );
        }
        if (updates.farePkr !== undefined) {
          const rawFare = Number(updates.farePkr);
          payload.farePkr = Math.max(
            1000,
            Math.min(5000000, Number.isFinite(rawFare) ? rawFare : 1000)
          );
        }
        if (updates.isActive !== undefined) {
          payload.isActive = Boolean(updates.isActive);
        }
        if (updates.stopType !== undefined) {
          payload.stopType = updates.stopType === 'indirect' ? 'indirect' : 'direct';
        }
        if (updates.viaCity !== undefined) {
          payload.viaCity = sanitizeText(updates.viaCity, 50);
        }
        if (updates.viaCode !== undefined) {
          payload.viaCode = sanitizeText(updates.viaCode.toUpperCase(), 10);
        }
        if (updates.leg2FlightNumber !== undefined) {
          payload.leg2FlightNumber = sanitizeText(
            updates.leg2FlightNumber.toUpperCase(),
            20
          );
        }
        if (updates.leg2DepartureDate !== undefined) {
          payload.leg2DepartureDate = sanitizeText(updates.leg2DepartureDate, 40);
        }
        if (updates.leg2DepartureTime !== undefined) {
          payload.leg2DepartureTime = sanitizeText(updates.leg2DepartureTime, 20);
        }
        if (updates.leg2ArrivalTime !== undefined) {
          payload.leg2ArrivalTime = sanitizeText(updates.leg2ArrivalTime, 20);
        }
        if (updates.pnrCode !== undefined) {
          payload.pnrCode = sanitizeText(updates.pnrCode.toUpperCase(), 30);
        }
        if (updates.leg2PnrCode !== undefined) {
          payload.leg2PnrCode = sanitizeText(updates.leg2PnrCode.toUpperCase(), 30);
        }
        if (updates.departureDate !== undefined) {
          const cleanDate = sanitizeText(updates.departureDate, 40);
          if (cleanDate.length >= 4) {
            payload.departureDate = cleanDate;
          }
        }
        if (updates.departureTime !== undefined) {
          const cleanDep = sanitizeText(updates.departureTime, 20);
          if (cleanDep.length >= 4) {
            payload.departureTime = cleanDep;
          }
        }
        if (updates.arrivalTime !== undefined) {
          const cleanArr = sanitizeText(updates.arrivalTime, 20);
          if (cleanArr.length >= 4) {
            payload.arrivalTime = cleanArr;
          }
        }
        await updateDoc(doc(db, 'flights', flightId), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `flights/${flightId}`);
      }
    },
    []
  );

  const deleteFlight = useCallback(async (flightId: string) => {
    try {
      await deleteDoc(doc(db, 'flights', flightId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `flights/${flightId}`);
    }
  }, []);

  const seedStarterUmrahPackages = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Sign in required.');
    for (const pkg of UMRAH_PACKAGES) {
      try {
        await setDoc(doc(db, 'umrahPackages', pkg.id), {
          name: sanitizeText(pkg.name, 100),
          duration: sanitizeText(pkg.duration, 80),
          makkahHotel: sanitizeText(pkg.makkahHotel, 100),
          madinahHotel: sanitizeText(pkg.madinahHotel, 100),
          distanceMakkah: sanitizeText(pkg.distanceMakkah, 100),
          sharingType: sanitizeText(pkg.sharingType, 50),
          includes: sanitizeText(pkg.includes, 250),
          pricePkr: Math.max(1000, Math.min(10000000, pkg.pricePkr)),
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `umrahPackages/${pkg.id}`);
      }
    }
  }, []);

  // Auto-seed starter Umrah packages on first Admin visit if database is empty
  useEffect(() => {
    if (authReady && isAdmin && !loadingUmrah && firestoreUmrah.length === 0) {
      void seedStarterUmrahPackages();
    }
  }, [authReady, isAdmin, loadingUmrah, firestoreUmrah.length, seedStarterUmrahPackages]);

  const createUmrahPackage = useCallback(async (input: NewUmrahPackageInput) => {
    const cleanId = `an-umrah-${Date.now()}`;
    const rawPrice = Number(input.pricePkr);
    try {
      await setDoc(doc(db, 'umrahPackages', cleanId), {
        name: sanitizeText(input.name, 100),
        duration: sanitizeText(input.duration, 80) || '14 Nights',
        makkahHotel: sanitizeText(input.makkahHotel, 100),
        madinahHotel: sanitizeText(input.madinahHotel, 100),
        distanceMakkah: sanitizeText(input.distanceMakkah, 100) || 'Shuttle / Near Haram',
        sharingType: sanitizeText(input.sharingType, 50) || 'Quad Sharing',
        includes: sanitizeText(input.includes, 250) || 'Return Ticket · Umrah Visa · Transport',
        pricePkr: Math.max(1000, Math.min(10000000, Number.isFinite(rawPrice) ? rawPrice : 1000)),
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `umrahPackages/${cleanId}`);
    }
  }, []);

  const updateUmrahPackage = useCallback(
    async (
      packageId: string,
      updates: Partial<Omit<FirestoreUmrahPackage, 'id'>>
    ) => {
      try {
        const payload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (updates.name !== undefined) payload.name = sanitizeText(updates.name, 100);
        if (updates.duration !== undefined) {
          payload.duration = sanitizeText(updates.duration, 80) || '14 Nights';
        }
        if (updates.makkahHotel !== undefined) payload.makkahHotel = sanitizeText(updates.makkahHotel, 100);
        if (updates.madinahHotel !== undefined) payload.madinahHotel = sanitizeText(updates.madinahHotel, 100);
        if (updates.distanceMakkah !== undefined) {
          payload.distanceMakkah = sanitizeText(updates.distanceMakkah, 100);
        }
        if (updates.sharingType !== undefined) {
          payload.sharingType = sanitizeText(updates.sharingType, 50) || 'Quad Sharing';
        }
        if (updates.includes !== undefined) payload.includes = sanitizeText(updates.includes, 250);
        if (updates.pricePkr !== undefined) {
          const rawPrice = Number(updates.pricePkr);
          payload.pricePkr = Math.max(
            1000,
            Math.min(10000000, Number.isFinite(rawPrice) ? rawPrice : 1000)
          );
        }
        if (updates.isActive !== undefined) payload.isActive = Boolean(updates.isActive);

        await updateDoc(doc(db, 'umrahPackages', packageId), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `umrahPackages/${packageId}`);
      }
    },
    []
  );

  const deleteUmrahPackage = useCallback(async (packageId: string) => {
    try {
      await deleteDoc(doc(db, 'umrahPackages', packageId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `umrahPackages/${packageId}`);
    }
  }, []);

  const seedStarterAirlines = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Sign in required.');
    for (const airline of POPULAR_AIRLINES) {
      try {
        await setDoc(doc(db, 'airlines', airline.id), {
          name: sanitizeText(airline.name, 80),
          code: sanitizeText(airline.code.toUpperCase(), 10),
          logoUrl: sanitizeText(airline.logoUrl, 50000),
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `airlines/${airline.id}`);
      }
    }
  }, []);

  // Auto-seed starter airlines on first Admin visit if database is empty
  useEffect(() => {
    if (authReady && isAdmin && !loadingAirlines && firestoreAirlines.length === 0) {
      void seedStarterAirlines();
    }
  }, [authReady, isAdmin, loadingAirlines, firestoreAirlines.length, seedStarterAirlines]);

  const createAirline = useCallback(async (input: NewAirlineInput) => {
    const cleanId = `an-airline-${Date.now()}`;
    const cleanName = sanitizeText(input.name, 80);
    const cleanCode = sanitizeText(input.code.toUpperCase(), 10);
    try {
      await setDoc(doc(db, 'airlines', cleanId), {
        name: cleanName,
        code: cleanCode.length >= 2 ? cleanCode : cleanName.slice(0, 2).toUpperCase(),
        logoUrl: sanitizeText(input.logoUrl, 50000),
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `airlines/${cleanId}`);
    }
  }, []);

  const updateAirline = useCallback(
    async (
      airlineId: string,
      updates: Partial<Omit<FirestoreAirline, 'id'>>
    ) => {
      try {
        const payload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (updates.name !== undefined) payload.name = sanitizeText(updates.name, 80);
        if (updates.code !== undefined) payload.code = sanitizeText(updates.code.toUpperCase(), 10);
        if (updates.logoUrl !== undefined) payload.logoUrl = sanitizeText(updates.logoUrl, 50000);
        if (updates.isActive !== undefined) payload.isActive = Boolean(updates.isActive);
        await updateDoc(doc(db, 'airlines', airlineId), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `airlines/${airlineId}`);
      }
    },
    []
  );

  const deleteAirline = useCallback(async (airlineId: string) => {
    try {
      await deleteDoc(doc(db, 'airlines', airlineId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `airlines/${airlineId}`);
    }
  }, []);

  const isFlightsSeeded = firestoreFlights.length > 0;
  const displayedFlights: FirestoreFlight[] = isFlightsSeeded
    ? firestoreFlights
    : GROUP_FLIGHTS.map((f) => ({
        ...f,
        stopType: f.stopType ?? 'direct',
        isActive: true,
      }));

  const isAirlinesSeeded = firestoreAirlines.length > 0;
  const displayedAirlines: FirestoreAirline[] = isAirlinesSeeded
    ? firestoreAirlines
    : POPULAR_AIRLINES.map((a) => ({ ...a, isActive: true }));

  const isUmrahSeeded = firestoreUmrah.length > 0;
  const displayedUmrah: FirestoreUmrahPackage[] = isUmrahSeeded
    ? firestoreUmrah
    : UMRAH_PACKAGES.map((p) => ({ ...p, isActive: true }));

  const createSeatBooking = useCallback(
    async ({
      flight,
      customerName,
      phone,
      seatsRequested,
      passengerName = '',
      passportNumber = '',
      agentAgencyName = '',
      agentPhone = '',
      ticketRemarks = '',
      passengers = [],
    }: {
      flight: FirestoreFlight;
      customerName: string;
      phone: string;
      seatsRequested: number;
      passengerName?: string;
      passportNumber?: string;
      agentAgencyName?: string;
      agentPhone?: string;
      ticketRemarks?: string;
      passengers?: string[];
    }) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Please sign in with Google to submit a booking.');
      }
      const cleanName = sanitizeText(customerName, 100);
      const cleanPhone = sanitizePhone(phone);
      const seats = Math.max(1, Math.min(20, Number(seatsRequested)));
      const cleanPassengers = passengers
        .map((item) => sanitizeText(item, 200))
        .filter(Boolean)
        .slice(0, 20);
      const cleanPassengerName = sanitizeText(passengerName, 120);
      const cleanPassportNumber = sanitizeText(passportNumber.toUpperCase(), 40);
      const cleanAgencyName = sanitizeText(agentAgencyName, 120);
      const cleanAgentPhone = sanitizePhone(agentPhone);
      const cleanRemarks = sanitizeText(ticketRemarks, 300);

      // If /flights hasn't been seeded by an admin yet, save safely as an inquiry
      if (!isFlightsSeeded) {
        try {
          const paxSummary =
            cleanPassengers.length > 0
              ? ` Passengers: ${cleanPassengers.join('; ')}`
              : cleanPassengerName
                ? ` Passenger: ${cleanPassengerName}${cleanPassportNumber ? ` (${cleanPassportNumber})` : ''}`
                : '';
          const ref = await addDoc(collection(db, 'inquiries'), {
            userId: currentUser.uid,
            userEmail: sanitizeText(currentUser.email || 'user@example.com', 120),
            customerName: cleanName,
            phone: cleanPhone,
            serviceType: 'Group Air Tickets',
            message: sanitizeText(
              `Seat Hold Request: ${seats} seat(s) on ${flight.flightNumber} (${flight.originCode} -> ${flight.destinationCode}) departing ${flight.departureDate} at PKR ${flight.farePkr.toLocaleString()}.${paxSummary}`,
              1000
            ),
            status: 'new',
            adminNote: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return ref.id;
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'inquiries');
        }
      }

      try {
        const ref = await addDoc(collection(db, 'bookings'), {
          userId: currentUser.uid,
          userEmail: sanitizeText(currentUser.email || 'user@example.com', 120),
          customerName: cleanName,
          phone: cleanPhone,
          flightId: flight.id,
          flightNumber: sanitizeText(flight.flightNumber, 20),
          route: sanitizeText(
            `${flight.originCity} (${flight.originCode}) -> ${flight.destinationCity} (${flight.destinationCode})`,
            100
          ),
          departureDate: sanitizeText(flight.departureDate, 40),
          seatsRequested: seats,
          farePkr: Math.max(1000, Math.min(5000000, flight.farePkr)),
          status: 'pending',
          pnrCode: '',
          adminNote: '',
          ...(cleanPassengerName ? { passengerName: cleanPassengerName } : {}),
          ...(cleanPassportNumber ? { passportNumber: cleanPassportNumber } : {}),
          ...(cleanAgencyName ? { agentAgencyName: cleanAgencyName } : {}),
          ...(cleanAgentPhone ? { agentPhone: cleanAgentPhone } : {}),
          ...(cleanRemarks ? { ticketRemarks: cleanRemarks } : {}),
          ...(cleanPassengers.length > 0 ? { passengers: cleanPassengers } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return ref.id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'bookings');
      }
    },
    [isFlightsSeeded]
  );

  const saveBookingPassengerDetails = useCallback(
    async (
      bookingId: string,
      details: {
        passengerName: string;
        passportNumber: string;
        agentAgencyName: string;
        agentPhone: string;
        ticketRemarks: string;
        passengers: string[];
      }
    ) => {
      try {
        const cleanPassengers = details.passengers
          .map((item) => sanitizeText(item, 200))
          .filter(Boolean)
          .slice(0, 20);
        await updateDoc(doc(db, 'bookings', bookingId), {
          passengerName: sanitizeText(details.passengerName, 120),
          passportNumber: sanitizeText(details.passportNumber.toUpperCase(), 40),
          agentAgencyName: sanitizeText(details.agentAgencyName, 120),
          agentPhone: sanitizePhone(details.agentPhone),
          ticketRemarks: sanitizeText(details.ticketRemarks, 300),
          passengers: cleanPassengers,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
      }
    },
    []
  );

  const cancelMyBooking = useCallback(async (bookingId: string) => {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  }, []);

  const updateBookingByAdmin = useCallback(
    async (
      bookingId: string,
      updates: {
        status: BookingStatus;
        pnrCode: string;
        leg2PnrCode?: string;
        adminNote: string;
      }
    ) => {
      try {
        await updateDoc(doc(db, 'bookings', bookingId), {
          status: updates.status,
          pnrCode: sanitizeText(updates.pnrCode.toUpperCase(), 30),
          leg2PnrCode: sanitizeText((updates.leg2PnrCode || '').toUpperCase(), 30),
          adminNote: sanitizeText(updates.adminNote, 300),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
      }
    },
    []
  );

  const createInquiry = useCallback(
    async ({
      customerName,
      phone,
      serviceType,
      message,
    }: {
      customerName: string;
      phone: string;
      serviceType: string;
      message: string;
    }) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Please sign in with Google to save your inquiry.');
      }
      try {
        const ref = await addDoc(collection(db, 'inquiries'), {
          userId: currentUser.uid,
          userEmail: sanitizeText(currentUser.email || 'user@example.com', 120),
          customerName: sanitizeText(customerName, 100),
          phone: sanitizePhone(phone),
          serviceType: sanitizeText(serviceType, 60),
          message: sanitizeText(message, 1000),
          status: 'new',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return ref.id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'inquiries');
      }
    },
    []
  );

  const updateInquiryByAdmin = useCallback(
    async (
      inquiryId: string,
      updates: { status: InquiryStatus; adminNote: string }
    ) => {
      try {
        await updateDoc(doc(db, 'inquiries', inquiryId), {
          status: updates.status,
          adminNote: sanitizeText(updates.adminNote, 300),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `inquiries/${inquiryId}`);
      }
    },
    []
  );

  const deleteInquiry = useCallback(async (inquiryId: string) => {
    try {
      await deleteDoc(doc(db, 'inquiries', inquiryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `inquiries/${inquiryId}`);
    }
  }, []);

  const saveAgentProfile = useCallback(
    async ({
      agencyName,
      ownerName,
      phone,
      city,
      address = '',
      logoUrl = '',
    }: {
      agencyName: string;
      ownerName: string;
      phone: string;
      city: string;
      address?: string;
      logoUrl?: string;
    }) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) {
        throw new Error('Please sign in with Google first.');
      }
      const agentRef = doc(db, 'agents', currentUser.uid);
      try {
        const snap = await getDoc(agentRef);
        if (snap.exists()) {
          await updateDoc(agentRef, {
            agencyName: sanitizeText(agencyName, 120),
            ownerName: sanitizeText(ownerName, 100),
            phone: sanitizePhone(phone),
            city: sanitizeText(city, 60),
            address: sanitizeText(address, 200),
            logoUrl: sanitizeText(logoUrl, 50000),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(agentRef, {
            uid: currentUser.uid,
            email: sanitizeText(currentUser.email || 'agent@example.com', 120),
            agencyName: sanitizeText(agencyName, 120),
            ownerName: sanitizeText(ownerName, 100),
            phone: sanitizePhone(phone),
            city: sanitizeText(city, 60),
            address: sanitizeText(address, 200),
            logoUrl: sanitizeText(logoUrl, 50000),
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `agents/${currentUser.uid}`
        );
      }
    },
    []
  );

  const deleteBooking = useCallback(async (bookingId: string) => {
    try {
      await deleteDoc(doc(db, 'bookings', bookingId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `bookings/${bookingId}`);
    }
  }, []);

  const updateAgentStatusByAdmin = useCallback(
    async (agentUid: string, status: AgentStatus) => {
      try {
        await updateDoc(doc(db, 'agents', agentUid), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `agents/${agentUid}`);
      }
    },
    []
  );

  const deleteAgent = useCallback(async (agentUid: string) => {
    try {
      await deleteDoc(doc(db, 'agents', agentUid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `agents/${agentUid}`);
    }
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        flights: loadingFlights ? [] : displayedFlights.filter((f) => f.isActive || isAdmin),
        isFlightsSeeded,
        loadingFlights,
        airlines: displayedAirlines.filter((a) => a.isActive || isAdmin),
        isAirlinesSeeded,
        loadingAirlines,
        umrahPackages: displayedUmrah.filter((p) => p.isActive || isAdmin),
        isUmrahSeeded,
        loadingUmrah,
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
        createSeatBooking,
        saveBookingPassengerDetails,
        cancelMyBooking,
        updateBookingByAdmin,
        deleteBooking,
        createInquiry,
        updateInquiryByAdmin,
        deleteInquiry,
        saveAgentProfile,
        updateAgentStatusByAdmin,
        deleteAgent,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside a FirebaseProvider');
  }
  return ctx;
}
