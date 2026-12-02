export type SectorCategory = 'all' | 'ksa' | 'uae' | 'gulf' | 'uk';
export type TripType = 'oneway' | 'return';
export type FlightStopType = 'direct' | 'indirect';

export interface GroupFlight {
  id: string;
  sector: Exclude<SectorCategory, 'all'>;
  airline: string;
  airlineCode: string;
  flightNumber: string;
  originCity: string;
  originCode: string;
  destinationCity: string;
  destinationCode: string;
  tripType: TripType;
  stopType?: FlightStopType;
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

export interface UmrahPackage {
  id: string;
  name: string;
  duration: string;
  makkahHotel: string;
  madinahHotel: string;
  distanceMakkah: string;
  sharingType: string;
  includes: string;
  pricePkr: number;
}

export interface TravelServiceItem {
  id: string;
  title: string;
  category: string;
  turnaround: string;
  description: string;
  requirements: string;
}

export interface AirlineItem {
  id: string;
  name: string;
  code: string;
  logoUrl: string;
}

export const POPULAR_AIRLINES: AirlineItem[] = [
  { id: 'airline-pk', name: 'Pakistan International Airlines', code: 'PK', logoUrl: '' },
  { id: 'airline-sv', name: 'Saudia Airlines', code: 'SV', logoUrl: '' },
  { id: 'airline-er', name: 'SereneAir', code: 'ER', logoUrl: '' },
  { id: 'airline-pa', name: 'Airblue', code: 'PA', logoUrl: '' },
  { id: 'airline-pf', name: 'AirSial', code: 'PF', logoUrl: '' },
  { id: 'airline-ek', name: 'Emirates', code: 'EK', logoUrl: '' },
  { id: 'airline-fz', name: 'flydubai', code: 'FZ', logoUrl: '' },
  { id: 'airline-xy', name: 'flynas', code: 'XY', logoUrl: '' },
  { id: 'airline-ov', name: 'SalamAir', code: 'OV', logoUrl: '' },
  { id: 'airline-gf', name: 'Gulf Air', code: 'GF', logoUrl: '' },
  { id: 'airline-qr', name: 'Qatar Airways', code: 'QR', logoUrl: '' },
  { id: 'airline-ba', name: 'British Airways', code: 'BA', logoUrl: '' },
];

export const AGENCY_CONTACT = {
  name: 'Al-Naman International Travels',
  address: 'Near Nazrana Cinema, Old NADRA Office Wala Bazar, Haroonabad, 62100',
  phoneDisplay: '03082111004',
  phoneHref: '+923082111004',
  whatsappUrl: 'https://wa.me/923082111004',
  email: 'alnomantravels@gmail.com',
  hours: 'Open 24/7 · B2B & Direct Family Desk',
};

export const GROUP_FLIGHTS: GroupFlight[] = [
  {
    id: 'an-ksa-1',
    sector: 'ksa',
    airline: 'Pakistan International Airlines',
    airlineCode: 'PK',
    flightNumber: 'PK-759',
    originCity: 'Lahore',
    originCode: 'LHE',
    destinationCity: 'Jeddah',
    destinationCode: 'JED',
    tripType: 'oneway',
    departureDate: '04 Dec 2026',
    departureTime: '02:15',
    arrivalTime: '06:05',
    baggage: '30 kg + 7 kg hand',
    seatsAvailable: 14,
    farePkr: 98500,
  },
  {
    id: 'an-ksa-2',
    sector: 'ksa',
    airline: 'SereneAir',
    airlineCode: 'ER',
    flightNumber: 'ER-811',
    originCity: 'Islamabad',
    originCode: 'ISB',
    destinationCity: 'Riyadh',
    destinationCode: 'RUH',
    tripType: 'oneway',
    departureDate: '06 Dec 2026',
    departureTime: '11:30',
    arrivalTime: '14:40',
    baggage: '32 kg + 7 kg hand',
    seatsAvailable: 9,
    farePkr: 94000,
  },
  {
    id: 'an-ksa-3',
    sector: 'ksa',
    airline: 'Saudia Airlines',
    airlineCode: 'SV',
    flightNumber: 'SV-735',
    originCity: 'Lahore',
    originCode: 'LHE',
    destinationCity: 'Madinah',
    destinationCode: 'MED',
    tripType: 'return',
    departureDate: '09 Dec 2026',
    departureTime: '18:20',
    arrivalTime: '22:00',
    baggage: '46 kg (2x23 kg)',
    seatsAvailable: 18,
    farePkr: 176000,
  },
  {
    id: 'an-ksa-4',
    sector: 'ksa',
    airline: 'Airblue',
    airlineCode: 'PA',
    flightNumber: 'PA-470',
    originCity: 'Multan',
    originCode: 'MUX',
    destinationCity: 'Jeddah',
    destinationCode: 'JED',
    tripType: 'oneway',
    departureDate: '11 Dec 2026',
    departureTime: '05:45',
    arrivalTime: '09:30',
    baggage: '30 kg + 7 kg hand',
    seatsAvailable: 11,
    farePkr: 96500,
  },
  {
    id: 'an-uae-1',
    sector: 'uae',
    airline: 'SereneAir',
    airlineCode: 'ER',
    flightNumber: 'ER-701',
    originCity: 'Lahore',
    originCode: 'LHE',
    destinationCity: 'Dubai',
    destinationCode: 'DXB',
    tripType: 'oneway',
    departureDate: '05 Dec 2026',
    departureTime: '09:10',
    arrivalTime: '12:00',
    baggage: '30 kg + 7 kg hand',
    seatsAvailable: 16,
    farePkr: 71500,
  },
  {
    id: 'an-uae-2',
    sector: 'uae',
    airline: 'Airblue',
    airlineCode: 'PA',
    flightNumber: 'PA-212',
    originCity: 'Islamabad',
    originCode: 'ISB',
    destinationCity: 'Sharjah',
    destinationCode: 'SHJ',
    tripType: 'oneway',
    departureDate: '07 Dec 2026',
    departureTime: '21:40',
    arrivalTime: '00:25',
    baggage: '20 kg + 7 kg hand',
    seatsAvailable: 7,
    farePkr: 66800,
  },
  {
    id: 'an-uae-3',
    sector: 'uae',
    airline: 'Emirates',
    airlineCode: 'EK',
    flightNumber: 'EK-623',
    originCity: 'Lahore',
    originCode: 'LHE',
    destinationCity: 'Dubai',
    destinationCode: 'DXB',
    tripType: 'return',
    departureDate: '12 Dec 2026',
    departureTime: '03:50',
    arrivalTime: '06:35',
    baggage: '35 kg + 7 kg hand',
    seatsAvailable: 12,
    farePkr: 138000,
  },
  {
    id: 'an-gulf-1',
    sector: 'gulf',
    airline: 'SalamAir',
    airlineCode: 'OV',
    flightNumber: 'OV-562',
    originCity: 'Sialkot',
    originCode: 'SKT',
    destinationCity: 'Muscat',
    destinationCode: 'MCT',
    tripType: 'oneway',
    departureDate: '08 Dec 2026',
    departureTime: '04:30',
    arrivalTime: '06:40',
    baggage: '20 kg + 7 kg hand',
    seatsAvailable: 10,
    farePkr: 62500,
  },
  {
    id: 'an-gulf-2',
    sector: 'gulf',
    airline: 'Gulf Air',
    airlineCode: 'GF',
    flightNumber: 'GF-765',
    originCity: 'Karachi',
    originCode: 'KHI',
    destinationCity: 'Bahrain',
    destinationCode: 'BAH',
    tripType: 'oneway',
    departureDate: '10 Dec 2026',
    departureTime: '14:15',
    arrivalTime: '15:45',
    baggage: '30 kg + 7 kg hand',
    seatsAvailable: 8,
    farePkr: 84000,
  },
  {
    id: 'an-gulf-3',
    sector: 'gulf',
    airline: 'Qatar Airways',
    airlineCode: 'QR',
    flightNumber: 'QR-621',
    originCity: 'Lahore',
    originCode: 'LHE',
    destinationCity: 'Doha',
    destinationCode: 'DOH',
    tripType: 'return',
    departureDate: '14 Dec 2026',
    departureTime: '09:40',
    arrivalTime: '11:55',
    baggage: '30 kg + 7 kg hand',
    seatsAvailable: 15,
    farePkr: 159000,
  },
  {
    id: 'an-uk-1',
    sector: 'uk',
    airline: 'Pakistan International Airlines',
    airlineCode: 'PK',
    flightNumber: 'PK-757',
    originCity: 'Lahore',
    originCode: 'LHE',
    destinationCity: 'London Heathrow',
    destinationCode: 'LHR',
    tripType: 'return',
    departureDate: '15 Dec 2026',
    departureTime: '13:05',
    arrivalTime: '17:50',
    baggage: '40 kg (2x20 kg)',
    seatsAvailable: 6,
    farePkr: 248000,
  },
  {
    id: 'an-uk-2',
    sector: 'uk',
    airline: 'British Airways',
    airlineCode: 'BA',
    flightNumber: 'BA-260',
    originCity: 'Islamabad',
    originCode: 'ISB',
    destinationCity: 'London Heathrow',
    destinationCode: 'LHR',
    tripType: 'oneway',
    departureDate: '18 Dec 2026',
    departureTime: '08:20',
    arrivalTime: '12:55',
    baggage: '23 kg + cabin bag',
    seatsAvailable: 9,
    farePkr: 162000,
  },
];

export const UMRAH_PACKAGES: UmrahPackage[] = [
  {
    id: 'umrah-14-economy',
    name: '14-Night Economy Umrah Group',
    duration: '14 Nights · 7 Makkah / 7 Madinah',
    makkahHotel: 'Al Kiswah Towers / Equivalent',
    madinahHotel: 'Markazia Standard Shuttle Hotel',
    distanceMakkah: '900m with 24/7 Haram Shuttle',
    sharingType: 'Quad Sharing',
    includes: 'Return Group Ticket · Umrah Visa · Ziyarat · AC Coach Transport',
    pricePkr: 215000,
  },
  {
    id: 'umrah-15-comfort',
    name: '15-Night Walking Distance Package',
    duration: '15 Nights · 8 Makkah / 7 Madinah',
    makkahHotel: 'Voco Makkah / Emaar Grand',
    madinahHotel: 'Saja Al Madinah / Markazia',
    distanceMakkah: '450m Walking / Direct Road',
    sharingType: 'Triple Sharing',
    includes: 'Return Direct Group Ticket · Umrah Visa · Full Ground Transport · Ziyarat',
    pricePkr: 279000,
  },
  {
    id: 'umrah-21-haram',
    name: '21-Night Close-to-Haram Family Plan',
    duration: '21 Nights · 11 Makkah / 10 Madinah',
    makkahHotel: 'Swissotel / Pullman Zamzam Tier',
    madinahHotel: 'Anwar Al Madinah Movenpick',
    distanceMakkah: 'Clock Tower / Courtyard Access',
    sharingType: 'Double Sharing',
    includes: 'Return Saudia / PIA Flight · Umrah Visa · Private GMC / Sedan Transfer',
    pricePkr: 385000,
  },
];

export const VISA_MEDICAL_SERVICES: TravelServiceItem[] = [
  {
    id: 'ksa-visa',
    title: 'Saudi Arabia Visit & Work Visa Services',
    category: 'Saudi Arabia Visas',
    turnaround: 'Fast Endorsement & Etimad',
    description:
      'Complete processing support for Saudi Family Visit Visas, Business/Umrah Visas, and Work Visa stamping, including Etimad biometric appointment booking.',
    requirements: 'Original Passport, CNIC, digital photo, and Mofa/Visa invitation number.',
  },
  {
    id: 'uae-visa',
    title: 'UAE Visit & Employment Travel Support',
    category: 'United Arab Emirates Visas',
    turnaround: '48–72 Hours E-Visa',
    description:
      '30-day and 60-day UAE tourist/visit visas for Dubai, Abu Dhabi, and Sharjah along with confirmed return flight itineraries and hotel vouchers.',
    requirements: 'Clear passport front page scan, white-background photo, and CNIC copy.',
  },
  {
    id: 'gamca-etimad',
    title: 'GAMCA / Wafid Medical & Etimad Slips',
    category: 'Medical & Biometrics',
    turnaround: 'Same-Day Slip Issuance',
    description:
      'Authorized GCC medical slip generation (GAMCA/Wafid), Saudi Etimad center slot scheduling, and NAVTTC trade test coordination across Pakistan.',
    requirements: 'Passport scan, CNIC copy, destination country, and nearest city preference.',
  },
  {
    id: 'hotels-insurance',
    title: 'Worldwide Hotel Bookings & Travel Insurance',
    category: 'Hotels & Coverage',
    turnaround: 'Instant Confirmation Voucher',
    description:
      'Confirmed Makkah, Madinah, Dubai, and international hotel reservations alongside embassy-compliant travel medical insurance policies.',
    requirements: 'Traveler names as per passport, check-in/out dates, and destination.',
  },
];

export const ACCREDITATIONS = [
  { name: 'IATA', detail: 'International Air Transport Association Standards' },
  { name: 'TAAP', detail: 'Travel Agents Association of Pakistan' },
  { name: 'DTS', detail: 'Department of Tourist Services Licensed' },
  { name: 'SECP', detail: 'Corporate & Regulatory Compliance' },
];
