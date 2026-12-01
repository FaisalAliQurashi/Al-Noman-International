import React from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { AGENCY_CONTACT } from '../data/travelData';

export const Footer: React.FC = () => {
  const { isAdmin, myAgentProfile } = useFirebase();
  const activeAgent = !isAdmin && myAgentProfile?.agencyName ? myAgentProfile : null;

  const brandName = activeAgent ? activeAgent.agencyName : AGENCY_CONTACT.name;
  const officeHeading = activeAgent
    ? `${activeAgent.city || 'Partner'} Office`
    : 'Haroonabad Office (24/7)';
  const officeAddress = activeAgent
    ? activeAgent.address || activeAgent.city
    : AGENCY_CONTACT.address;
  const officePhoneDisplay = activeAgent ? activeAgent.phone : AGENCY_CONTACT.phoneDisplay;
  const officePhoneHref = activeAgent
    ? activeAgent.phone.replace(/[^\d+]/g, '')
    : AGENCY_CONTACT.phoneHref;
  const officeEmail = activeAgent ? activeAgent.email : AGENCY_CONTACT.email;

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between gap-8 pb-8 border-b border-slate-800">
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              {activeAgent?.logoUrl && (
                <img
                  src={activeAgent.logoUrl}
                  alt={`${activeAgent.agencyName} logo`}
                  className="w-10 h-10 rounded-lg object-contain bg-white p-1 shrink-0"
                />
              )}
              <div className="font-display text-lg font-bold text-white">
                {brandName}
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              24/7 B2B and family travel services for group airline tickets, Umrah packages, Saudi &amp; UAE visas, GAMCA/Etimad, hotels, and travel insurance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-sm">
            <div>
              <div className="font-semibold text-white mb-2.5">Navigation</div>
              <ul className="space-y-2 text-slate-400">
                <li>
                  <a href="#group-flights" className="hover:text-white transition-colors">
                    Group Flights
                  </a>
                </li>
                <li>
                  <a href="#services" className="hover:text-white transition-colors">
                    Core Services
                  </a>
                </li>
                <li>
                  <a href="#packages" className="hover:text-white transition-colors">
                    Umrah &amp; Visas
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-white transition-colors">
                    Contact &amp; Office
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <div className="font-semibold text-white mb-2.5">{officeHeading}</div>
              <p className="text-slate-400 leading-relaxed max-w-xs">
                {officeAddress}
                <br />
                <a href={`tel:${officePhoneHref}`} className="hover:text-white">
                  {officePhoneDisplay}
                </a>
                <br />
                <a href={`mailto:${officeEmail}`} className="hover:text-white">
                  {officeEmail}
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {brandName}. All rights reserved.</p>
          <p>IATA · TAAP · DTS · SECP Travel Standards</p>
        </div>
      </div>
    </footer>
  );
};
