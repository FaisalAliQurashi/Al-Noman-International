import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';

interface HeaderProps {
  onOpenPortal: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenPortal }) => {
  const { user, isAdmin, myAgentProfile } = useFirebase();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeAgent = !isAdmin && myAgentProfile?.agencyName ? myAgentProfile : null;

  const portalLabel = !user
    ? 'Agent Portal'
    : isAdmin
      ? 'Admin Panel'
      : 'My Portal';

  const navLinks = [
    { label: 'Group Flights', href: '#group-flights' },
    { label: 'Services', href: '#services' },
    { label: 'Umrah & Visas', href: '#packages' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark (shows logged-in Agent logo, name & address) */}
        <a
          href="#top"
          className="flex items-center gap-2.5 min-w-0 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 rounded-sm"
        >
          {activeAgent?.logoUrl && (
            <img
              src={activeAgent.logoUrl}
              alt={`${activeAgent.agencyName} logo`}
              className="w-9 h-9 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0"
            />
          )}
          <div className="min-w-0">
            <span className="block font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap truncate max-w-[260px] sm:max-w-sm">
              {activeAgent ? activeAgent.agencyName : 'Al-Naman International Travels'}
            </span>
            {activeAgent && (activeAgent.address || activeAgent.city) && (
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 whitespace-nowrap truncate max-w-[260px]">
                {activeAgent.address || activeAgent.city}
              </span>
            )}
          </div>
        </a>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-slate-950 transition-colors duration-150 whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4 decoration-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenPortal}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {portalLabel}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 text-base font-medium text-slate-700 hover:text-slate-950 hover:bg-slate-50 rounded-lg"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenPortal();
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              {portalLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
