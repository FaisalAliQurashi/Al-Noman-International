import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ACCREDITATIONS, AGENCY_CONTACT } from '../data/travelData';
import { useFirebase } from '../context/FirebaseContext';

interface ContactOfficesSectionProps {
  prefilledSubject: string;
}

export const ContactOfficesSection: React.FC<ContactOfficesSectionProps> = ({
  prefilledSubject,
}) => {
  const { user, isAdmin, myAgentProfile, signInWithGoogle, createInquiry } = useFirebase();
  const activeAgent = !isAdmin && myAgentProfile?.agencyName ? myAgentProfile : null;

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceType, setServiceType] = useState('Group Air Tickets');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submittedWhatsAppText, setSubmittedWhatsAppText] = useState('');

  useEffect(() => {
    if (user?.displayName && !name) {
      setName(user.displayName);
    }
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [user, name, email]);

  useEffect(() => {
    if (prefilledSubject) {
      setMessage(prefilledSubject);
      const lower = prefilledSubject.toLowerCase();
      if (lower.includes('umrah')) {
        setServiceType('Umrah Package');
      } else if (
        lower.includes('visa') ||
        lower.includes('gamca') ||
        lower.includes('etimad')
      ) {
        setServiceType('Saudi & UAE Visa / GAMCA');
      } else if (lower.includes('hotel') || lower.includes('insurance')) {
        setServiceType('Hotel Booking & Insurance');
      }
      setSubmittedRef(null);
    }
  }, [prefilledSubject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name or agency name.');
      return;
    }
    if (!/^[+\d\s-]{9,30}$/.test(phone.trim())) {
      setError('Please provide a valid phone or WhatsApp number (e.g. 03082111004).');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please briefly describe your route, travel dates, visa, or inquiry.');
      return;
    }

    const waText = `Assalam-o-Alaikum Al-Naman International Travels - Name: ${name.trim()}, Phone: ${phone.trim()}, Service: ${serviceType}, Details: ${message.trim()}`;

    if (!user) {
      try {
        const signedInUser = await signInWithGoogle();
        if (!signedInUser) return;
      } catch {
        setError(
          'Google sign-in is required to save inquiries to your portal, or you can send directly on WhatsApp.'
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const docId = await createInquiry({
        customerName: name.trim(),
        phone: phone.trim(),
        serviceType,
        message: message.trim(),
      });
      setSubmittedWhatsAppText(`Ref ${docId} | ${waText}`);
      setSubmittedRef(docId);
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save inquiry right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-16 sm:py-24 bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Accreditations Strip */}
        <div className="mb-14 pb-10 border-b border-slate-200">
          <p className="text-xs font-semibold tracking-wide text-slate-500 mb-4">
            Registrations &amp; Industry Standards
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {ACCREDITATIONS.map((item) => (
              <div
                key={item.name}
                className="bg-white border border-slate-200 rounded-lg px-4 py-3.5"
              >
                <div className="font-display font-bold text-slate-900 text-sm">
                  {item.name}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 leading-snug">
                  {item.detail}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Haroonabad Office & Direct 24/7 Helpline */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-wide text-blue-700 mb-2">
                24/7 Support &amp; Office
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Contact {activeAgent ? activeAgent.agencyName : AGENCY_CONTACT.name} anytime
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                Visit our Haroonabad office or message us directly on WhatsApp for group fares, Umrah quotes, Saudi/UAE visas, and partner agent registration.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                {activeAgent?.logoUrl && (
                  <img
                    src={activeAgent.logoUrl}
                    alt={`${activeAgent.agencyName} logo`}
                    className="w-12 h-12 rounded-lg object-contain border border-slate-200 bg-white p-1 shrink-0"
                  />
                )}
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900">
                    {activeAgent ? activeAgent.agencyName : AGENCY_CONTACT.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeAgent
                      ? `${activeAgent.city || 'Partner Agency'} · B2B Partner Office`
                      : 'Haroonabad Head Office'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-sm text-slate-700">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  {activeAgent
                    ? activeAgent.address || activeAgent.city
                    : AGENCY_CONTACT.address}
                </span>
              </div>

              <div className="flex items-start gap-2.5 text-sm text-slate-700">
                <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <a
                  href={`tel:${
                    activeAgent
                      ? activeAgent.phone.replace(/[^\d+]/g, '')
                      : AGENCY_CONTACT.phoneHref
                  }`}
                  className="font-mono-tabular text-blue-700 hover:underline font-semibold"
                >
                  {activeAgent ? activeAgent.phone : AGENCY_CONTACT.phoneDisplay}
                </a>
              </div>

              <div className="flex items-start gap-2.5 text-sm text-slate-700">
                <Mail className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <a
                  href={`mailto:${activeAgent ? activeAgent.email : AGENCY_CONTACT.email}`}
                  className="text-slate-900 hover:text-blue-700 font-medium break-all"
                >
                  {activeAgent ? activeAgent.email : AGENCY_CONTACT.email}
                </a>
              </div>

              <div className="flex items-start gap-2.5 text-sm text-slate-700">
                <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>{AGENCY_CONTACT.hours}</span>
              </div>

              <div className="pt-2">
                <a
                  href={`${AGENCY_CONTACT.whatsappUrl}?text=${encodeURIComponent(
                    'Assalam-o-Alaikum Al-Naman International Travels, I would like information about flights, Umrah, or visa services.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp ({AGENCY_CONTACT.phoneDisplay})
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Validated Inquiry Form */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h3 className="font-display text-xl font-bold text-slate-900">
              Send a Booking, Visa, or Agent Inquiry
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {user
                ? 'Your inquiry will be saved to your account and visible immediately in our 24/7 desk dashboard.'
                : 'Sign in with Google when submitting to track your inquiry status online, or send straight to WhatsApp.'}
            </p>

            {submittedRef ? (
              <div className="mt-6 p-5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-sm text-emerald-950">
                    <p className="font-semibold">Inquiry Saved — Reference {submittedRef}</p>
                    <p className="mt-1">
                      Your inquiry is now logged in Al-Naman International Travels&apos; database. You can track replies in My Portal or forward it to WhatsApp now.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`${AGENCY_CONTACT.whatsappUrl}?text=${encodeURIComponent(
                      submittedWhatsAppText
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Forward to WhatsApp Now
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedRef(null)}
                    className="text-sm font-semibold text-emerald-800 hover:underline cursor-pointer"
                  >
                    Send another inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Full Name or Agency Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name or travel agency"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Mobile / WhatsApp Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="03082111004"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Email Address (Optional)
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-service" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Service Needed
                    </label>
                    <select
                      id="contact-service"
                      value={serviceType}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-2 focus:outline-blue-700"
                    >
                      <option value="Group Air Tickets">Group Air Tickets</option>
                      <option value="Umrah Package">Umrah Package</option>
                      <option value="Saudi & UAE Visa / GAMCA">Saudi &amp; UAE Visa / GAMCA</option>
                      <option value="Hotel Booking & Insurance">Hotel Booking &amp; Insurance</option>
                      <option value="B2B Agent Registration">B2B Agent Registration</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Route, Dates, Visa or Passenger Details
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Example: 4 seats Lahore to Jeddah, Saudi Visit Visa, or 15-night Umrah family quote..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? 'Saving Inquiry...'
                      : user
                        ? 'Submit Inquiry'
                        : 'Sign in with Google & Submit'}
                  </button>

                  <a
                    href={`${AGENCY_CONTACT.whatsappUrl}?text=${encodeURIComponent(
                      `Assalam-o-Alaikum Al-Naman International Travels (${serviceType}): ${message.trim() || 'I need travel assistance.'}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Quick Send via WhatsApp
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
