/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ArrowDown, MessageCircle } from 'lucide-react';
import heroAviationImg from './assets/images/hero_aviation_skyline_1795677562087.jpg';
import { BookingModal } from './components/BookingModal';
import { ContactOfficesSection } from './components/ContactOfficesSection';
import { Footer } from './components/Footer';
import { GroupFlightFinder } from './components/GroupFlightFinder';
import { Header } from './components/Header';
import { PackagesExplorer } from './components/PackagesExplorer';
import { PortalDashboardModal } from './components/PortalDashboardModal';
import { ServicesSection } from './components/ServicesSection';
import { FirestoreFlight, useFirebase } from './context/FirebaseContext';
import { AGENCY_CONTACT } from './data/travelData';

export default function App() {
  const { isAdmin, myAgentProfile } = useFirebase();
  const [portalOpen, setPortalOpen] = useState(false);
  const [selectedFlight, setSelectedFlight] = useState<FirestoreFlight | null>(null);
  const [prefilledSubject, setPrefilledSubject] = useState('');
  const [heroImageError, setHeroImageError] = useState(false);

  const activeAgent = !isAdmin && myAgentProfile?.agencyName ? myAgentProfile : null;

  const handleOpenPortal = () => {
    setSelectedFlight(null);
    setPortalOpen(true);
  };

  const handleHoldFlight = (flight: FirestoreFlight) => {
    setPortalOpen(false);
    setSelectedFlight(flight);
  };

  const handleRequestService = (subject: string) => {
    setPrefilledSubject(subject);
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header onOpenPortal={handleOpenPortal} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative bg-slate-950 text-white overflow-hidden">
          {!heroImageError ? (
            <img
              src={heroAviationImg}
              alt="Commercial passenger aircraft flying above sunlit clouds at golden hour"
              referrerPolicy="no-referrer"
              onError={() => setHeroImageError(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950" />
          )}

          {/* Measured contrast scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/75 to-slate-950/40"
          />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
            <div className="max-w-2xl space-y-6">
              <div className="flex items-center gap-3">
                {activeAgent?.logoUrl && (
                  <img
                    src={activeAgent.logoUrl}
                    alt={`${activeAgent.agencyName} logo`}
                    className="w-10 h-10 rounded-lg object-contain bg-white p-1 shrink-0"
                  />
                )}
                <p className="text-xs sm:text-sm font-medium text-blue-200 tracking-wide">
                  {activeAgent
                    ? `${activeAgent.agencyName} · ${activeAgent.address || activeAgent.city} · 24/7 B2B Partner Desk`
                    : 'Al-Naman International Travels · Haroonabad · 24/7 B2B & Family Travel Desk'}
                </p>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-white text-balance leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)' }}
              >
                Group flights, Umrah packages, and Gulf visas made simple.
              </h1>

              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
                Search Pakistani departure group fares to Saudi Arabia, UAE, Muscat, and the UK—plus Umrah packages, Saudi &amp; UAE visas, GAMCA/Etimad, hotel bookings, and travel insurance.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="#group-flights"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors duration-150 whitespace-nowrap"
                >
                  Search Group Fares
                  <ArrowDown className="w-4 h-4" />
                </a>

                <a
                  href={`${AGENCY_CONTACT.whatsappUrl}?text=${encodeURIComponent(
                    'Assalam-o-Alaikum Al-Naman International Travels, I would like to inquire about tickets, Umrah, or visa services.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm sm:text-base font-medium text-slate-100 hover:text-white underline underline-offset-4 decoration-slate-400 hover:decoration-white transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp 24/7 Desk
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Live Group Flight Search & Fare Inventory */}
        <GroupFlightFinder onHoldFlight={handleHoldFlight} />

        {/* Core Capabilities Bento Grid */}
        <ServicesSection />

        {/* Umrah Packages, Saudi/UAE Visas, Hotels & Booking Steps */}
        <PackagesExplorer onRequestService={handleRequestService} />

        {/* Accreditations, Haroonabad Office & Validated Inquiry Form */}
        <ContactOfficesSection prefilledSubject={prefilledSubject} />
      </main>

      <Footer />

      <BookingModal
        selectedFlight={selectedFlight}
        onClose={() => setSelectedFlight(null)}
      />

      <PortalDashboardModal
        open={portalOpen}
        onClose={() => setPortalOpen(false)}
      />
    </div>
  );
}
