/**
 * Security rules verification specification for Al-Noman International.
 * Documents the 12 adversarial ("Dirty Dozen") assertions verified against firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  description: string;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    collection: '/flights/flight-1',
    operation: 'create',
    description: 'Unverified admin email spoof (email_verified: false) creating flight',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    collection: '/agents/user-1',
    operation: 'create',
    description: 'Agent self-assigning approved status on registration',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    collection: '/agents/user-1',
    operation: 'update',
    description: 'Shadow update adding ghost field or modifying status by non-admin',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    collection: '/bookings/b-1',
    operation: 'create',
    description: 'Identity spoofing setting userId to another UID',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    collection: '/bookings/b-2',
    operation: 'create',
    description: 'Orphaned booking referencing non-existent flightId',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    collection: '/bookings/b-3',
    operation: 'create',
    description: 'Client creating booking with status pnr_issued or non-empty pnrCode',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    collection: '/bookings/other-user-booking',
    operation: 'get',
    description: 'Cross-user PII read attempt on another user booking',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    collection: '/agents',
    operation: 'list',
    description: 'Unscoped agent directory list query by non-admin user',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    collection: '/bookings/b-1',
    operation: 'update',
    description: 'Non-admin modifying status, pnrCode, or seatsRequested after booking is confirmed or cancelled',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    collection: '/bookings/bad!id#overlong',
    operation: 'create',
    description: 'Invalid document ID poisoning / oversized string field',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    collection: '/inquiries/inq-1',
    operation: 'create',
    description: 'Client-forged createdAt timestamp instead of request.time',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    collection: '/admins/attacker',
    operation: 'create',
    description: 'Privilege escalation writing into /admins collection',
    expected: 'PERMISSION_DENIED',
  },
];
