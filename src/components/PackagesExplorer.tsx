import React, { useMemo, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { AGENCY_CONTACT, VISA_MEDICAL_SERVICES } from '../data/travelData';
import { useFirebase } from '../context/FirebaseContext';

interface PackagesExplorerProps {
  onRequestService: (subject: string) => void;
}

type ExplorerTab = 'umrah' | 'visas' | 'workflow';

export const PackagesExplorer: React.FC<PackagesExplorerProps> = ({
  onRequestService,
}) => {
  const { umrahPackages, loadingUmrah } = useFirebase();
  const [activeTab, setActiveTab] = useState<ExplorerTab>('umrah');

  const visiblePackages = useMemo(
    () => umrahPackages.filter((pkg) => pkg.isActive),
    [umrahPackages]
  );

  return (
    <section id="packages" className="py-16 sm:py-24 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-blue-700 mb-2">
              Umrah, Visas &amp; Travel Assistance
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Clear packages with everything itemized upfront
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Service categories"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
          >
            {[
              { id: 'umrah', label: 'Umrah Packages' },
              { id: 'visas', label: 'Visas, Medical & Hotels' },
              { id: 'workflow', label: 'How Booking Works' },
            ].map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id as ExplorerTab)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'umrah' && (
          loadingUmrah ? (
            <div className="p-8 text-center text-sm text-slate-500 border border-slate-200 rounded-xl">
              Loading Umrah packages...
            </div>
          ) : visiblePackages.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600 border border-slate-200 rounded-xl bg-slate-50">
              No Umrah packages currently listed. Contact us on WhatsApp ({AGENCY_CONTACT.phoneDisplay}) for custom family quotes.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {visiblePackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="border border-slate-200 rounded-xl p-6 flex flex-col justify-between bg-slate-50/50"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      {pkg.duration} · {pkg.sharingType}
                    </div>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-slate-900">
                      {pkg.name}
                    </h3>

                    <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5 text-sm">
                      <div>
                        <span className="font-semibold text-slate-900">Makkah: </span>
                        <span className="text-slate-600">{pkg.makkahHotel}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900">Madinah: </span>
                        <span className="text-slate-600">{pkg.madinahHotel}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900">Haram Access: </span>
                        <span className="text-slate-600">{pkg.distanceMakkah}</span>
                      </div>
                      <p className="text-xs text-slate-500 pt-1 leading-relaxed">
                        Includes: {pkg.includes}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">Starting per adult</div>
                      <div className="font-mono-tabular text-xl font-bold text-slate-900">
                        PKR {pkg.pricePkr.toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRequestService(`Umrah Inquiry: ${pkg.name}`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Inquire
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {activeTab === 'visas' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {VISA_MEDICAL_SERVICES.map((item) => (
              <div
                key={item.id}
                className="border border-slate-200 rounded-xl p-6 bg-slate-50/50 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    {item.category} · {item.turnaround}
                  </div>
                  <h3 className="mt-1.5 font-display text-xl font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">Required documents: </span>
                    {item.requirements}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onRequestService(`Service Request: ${item.title}`)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-blue-700 bg-white border border-slate-300 hover:border-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                  >
                    Request Service
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href={`${AGENCY_CONTACT.whatsappUrl}?text=${encodeURIComponent(
                      `Assalam-o-Alaikum Al-Naman International Travels, I need details for: ${item.title}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'workflow' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: 'Step 01',
                title: 'Select Route, Umrah or Visa',
                desc: 'Browse group flight availability from Pakistani airports above or compare our Umrah, Saudi/UAE Visa, GAMCA, and hotel options.',
              },
              {
                step: 'Step 02',
                title: 'Hold Seat or Message on WhatsApp',
                desc: 'Click Hold Seat or submit your details. Partner agents and families can also connect directly via 03082111004 anytime, 24/7.',
              },
              {
                step: 'Step 03',
                title: 'Receive PNR, Visa or Voucher',
                desc: 'Our Haroonabad ticketing desk confirms your airline PNR, e-visa, hotel booking voucher, or GAMCA/Etimad appointment slip right away.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="border border-slate-200 rounded-xl p-6 bg-slate-50/50"
              >
                <div className="font-mono-tabular text-xs font-semibold text-blue-700">
                  {item.step}
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
