import React, { useState } from 'react';
import { Plane } from 'lucide-react';
import airportLoungeImg from '../assets/images/card_airport_lounge_1795677563676.jpg';
import umrahMakkahImg from '../assets/images/card_umrah_makkah_1795677561901.jpg';
import gulfDubaiImg from '../assets/images/card_gulf_dubai_1795677562950.jpg';

interface MediaCardImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
}

const MediaCardImage: React.FC<MediaCardImageProps> = ({
  src,
  alt,
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full min-h-[220px] bg-gradient-to-br from-slate-800 to-slate-900 flex flex-col items-center justify-center p-6 text-center text-white">
        <Plane className="w-8 h-8 text-blue-400 mb-2" />
        <span className="font-display text-sm font-semibold">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
};

export const ServicesSection: React.FC = () => {
  return (
    <section id="services" className="py-16 sm:py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold tracking-wide text-blue-700 mb-2">
            Core Travel Services
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Trusted by travel agents and families across Pakistan, 24/7
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Al-Naman International Travels handles airline group tickets, Umrah packages, Saudi Arabia and UAE visas, GAMCA/Etimad appointments, hotel bookings, and travel insurance under one roof.
          </p>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 01. Marquee col-span-2 card */}
          <article className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row">
            <div className="sm:w-1/2 aspect-4/3 sm:aspect-auto shrink-0 bg-slate-100">
              <MediaCardImage
                src={airportLoungeImg}
                alt="International airport departure concourse at sunrise"
                fallbackTitle="Group Airline Ticketing"
              />
            </div>
            <div className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  01. Group Flights &amp; Worldwide Ticketing
                </h3>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  Confirmed one-way and return group allocations on PIA, SereneAir, Saudia, Emirates, Airblue, SalamAir, and Gulf Air departing from all major Pakistani airports.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 text-xs sm:text-sm text-slate-600 space-y-1">
                <p className="font-medium text-slate-900">Active Sectors</p>
                <p>Saudi Arabia · UAE · Muscat · Bahrain · Kuwait · Qatar · UK</p>
              </div>
            </div>
          </article>

          {/* 02. Umrah card */}
          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-4/3 bg-slate-100">
              <MediaCardImage
                src={umrahMakkahImg}
                alt="Courtyard and marble arches of Masjid al-Haram in Makkah at dawn"
                fallbackTitle="Umrah Pilgrimage Packages"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  02. Complete Umrah Packages
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  14, 15, and 21-night Umrah packages combining verified Makkah and Madinah hotels, Umrah visa stamping, Ziyarat, and ground transport.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
                Economy shuttle · Walking distance · Close-to-Haram family stays
              </div>
            </div>
          </article>

          {/* 03. Visas, Hotels & Medical card */}
          <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-4/3 bg-slate-100">
              <MediaCardImage
                src={gulfDubaiImg}
                alt="Modern Gulf city skyline at twilight"
                fallbackTitle="Saudi & UAE Visas, Hotels & Medicals"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  03. Visas, GAMCA, Hotels &amp; Insurance
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Saudi Arabia and UAE visit/work visa assistance, same-day GAMCA/Wafid medical slips, Etimad biometric slots, worldwide hotel bookings, and travel insurance.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
                KSA &amp; UAE Visas · Etimad · GAMCA · Worldwide Hotels
              </div>
            </div>
          </article>

          {/* 04. 24/7 B2B & Direct Family Desk col-span-2 card */}
          <article className="lg:col-span-2 bg-slate-900 text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="max-w-2xl">
              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                04. 24/7 Desk for Partner Travel Agents &amp; Direct Families
              </h3>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Whether you are a sub-agent booking group seats for clients or a family planning Umrah or a Gulf trip from Haroonabad and surrounding cities, our desk stays open 24/7 with instant WhatsApp and phone support.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <div className="font-mono-tabular text-2xl font-bold text-white">24/7</div>
                <div className="text-xs text-slate-400 mt-1">Round-the-clock phone &amp; WhatsApp desk</div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-bold text-white">5 Airports</div>
                <div className="text-xs text-slate-400 mt-1">LHE, ISB, KHI, MUX &amp; SKT departures</div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-bold text-white">B2B + Direct</div>
                <div className="text-xs text-slate-400 mt-1">Agent net fares &amp; family travel care</div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
