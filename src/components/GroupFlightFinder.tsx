import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Search } from 'lucide-react';
import { FlightStopType, SectorCategory, TripType } from '../data/travelData';
import { FirestoreFlight, useFirebase } from '../context/FirebaseContext';
import { AirlineLogo } from './AirlineLogo';
import { FlightLoader } from './FlightLoader';

interface GroupFlightFinderProps {
  onHoldFlight: (flight: FirestoreFlight) => void;
}

const SECTOR_TABS: { id: SectorCategory; label: string }[] = [
  { id: 'all', label: 'All Sectors' },
  { id: 'ksa', label: 'Saudi Arabia' },
  { id: 'uae', label: 'UAE' },
  { id: 'gulf', label: 'Oman & Gulf' },
  { id: 'uk', label: 'United Kingdom' },
];

export const GroupFlightFinder: React.FC<GroupFlightFinderProps> = ({
  onHoldFlight,
}) => {
  const { flights, loadingFlights } = useFirebase();
  const [sector, setSector] = useState<SectorCategory>('all');
  const [tripType, setTripType] = useState<'all' | TripType>('all');
  const [stopType, setStopType] = useState<'all' | FlightStopType>('all');
  const [originCity, setOriginCity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const visibleFlights = useMemo(
    () => flights.filter((f) => f.isActive && f.seatsAvailable > 0),
    [flights]
  );

  const filteredFlights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleFlights.filter((flight) => {
      if (sector !== 'all' && flight.sector !== sector) return false;
      if (tripType !== 'all' && flight.tripType !== tripType) return false;
      const flightStop: FlightStopType =
        flight.stopType === 'indirect' ? 'indirect' : 'direct';
      if (stopType !== 'all' && flightStop !== stopType) return false;
      if (originCity !== 'all' && flight.originCode !== originCity) return false;
      if (q) {
        const haystack =
          `${flight.airline} ${flight.flightNumber} ${flight.originCity} ${flight.originCode} ${flight.destinationCity} ${flight.destinationCode}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [visibleFlights, sector, tripType, stopType, originCity, searchQuery]);

  const resetFilters = () => {
    setSector('all');
    setTripType('all');
    setStopType('all');
    setOriginCity('all');
    setSearchQuery('');
  };

  return (
    <section id="group-flights" className="py-16 sm:py-20 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-blue-700 mb-2">
              Live Group Fare Inventory
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Search One-Way &amp; Return Group Tickets
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Filter verified group seat allocations by destination sector, Pakistani departure airport, or airline and hold seats immediately.
            </p>
          </div>
          <div className="text-sm text-slate-500 font-mono-tabular">
            {loadingFlights
              ? 'Loading fares...'
              : `Showing ${filteredFlights.length} of ${visibleFlights.length} group sectors`}
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 mb-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Interactive Sector Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter by destination sector"
              className="flex flex-wrap items-center gap-1.5 bg-slate-200/70 p-1 rounded-lg"
            >
              {SECTOR_TABS.map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={sector === tab.id}
                  onClick={() => setSector(tab.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sector === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Trip Type Segmented Control */}
            <div
              role="group"
              aria-label="Filter by trip type"
              className="inline-flex items-center gap-1 bg-slate-200/70 p-1 rounded-lg self-start lg:self-auto"
            >
              {[
                { id: 'all', label: 'All Trips' },
                { id: 'oneway', label: 'One-Way' },
                { id: 'return', label: 'Return' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTripType(item.id as 'all' | TripType)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tripType === item.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search, Direct/Indirect & Departure Airport Row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="flight-search" className="sr-only">
                Search airline, flight number, or city
              </label>
              <input
                id="flight-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, airport code (JED, DXB, LHR), or airline..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="stop-filter" className="sr-only">
                Direct or Indirect Flight
              </label>
              <select
                id="stop-filter"
                value={stopType}
                onChange={(e) => setStopType(e.target.value as 'all' | FlightStopType)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
              >
                <option value="all">Direct &amp; Indirect</option>
                <option value="direct">Direct Only</option>
                <option value="indirect">Indirect Only</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="origin-filter" className="sr-only">
                Departure Airport
              </label>
              <select
                id="origin-filter"
                value={originCity}
                onChange={(e) => setOriginCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700"
              >
                <option value="all">All Departure Airports</option>
                <option value="LHE">Lahore (LHE)</option>
                <option value="ISB">Islamabad (ISB)</option>
                <option value="KHI">Karachi (KHI)</option>
                <option value="MUX">Multan (MUX)</option>
                <option value="SKT">Sialkot (SKT)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full h-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Flights Table / List */}
        {loadingFlights ? (
          <FlightLoader />
        ) : filteredFlights.length === 0 ? (
          <div className="border border-slate-200 rounded-xl p-10 text-center bg-slate-50">
            <p className="font-display text-lg font-semibold text-slate-900">
              No group flights match your current filters
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Try clearing your search keyword or switching back to All Sectors.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              Show All Available Flights
            </button>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-5">Route &amp; Trip</th>
                    <th className="py-3.5 px-4">Airline &amp; Flight</th>
                    <th className="py-3.5 px-4">Departure</th>
                    <th className="py-3.5 px-4">Baggage</th>
                    <th className="py-3.5 px-4 text-right">Seats Left</th>
                    <th className="py-3.5 px-4 text-right">Group Fare</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredFlights.map((flight) => {
                    const isIndirect = flight.stopType === 'indirect';
                    const viaLabel = flight.viaCode || flight.viaCity || 'VIA';
                    return (
                    <tr
                      key={flight.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                          <span>
                            {flight.originCity} ({flight.originCode})
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {isIndirect && (flight.viaCode || flight.viaCity) && (
                            <>
                              <span className="text-amber-800">
                                {flight.viaCity || flight.viaCode}
                                {flight.viaCode ? ` (${flight.viaCode})` : ''}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </>
                          )}
                          <span>
                            {flight.destinationCity} ({flight.destinationCode})
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                          <span>
                            {flight.tripType === 'oneway' ? 'One-Way Group' : 'Return Group'}
                          </span>
                          <span>·</span>
                          <span
                            className={`font-semibold ${
                              isIndirect ? 'text-amber-700' : 'text-emerald-700'
                            }`}
                          >
                            {isIndirect
                              ? `Indirect (2 Flights · Via ${viaLabel})`
                              : 'Direct'}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <AirlineLogo
                            airline={flight.airline}
                            airlineCode={flight.airlineCode}
                            size="sm"
                          />
                          <div>
                            <div className="font-medium text-slate-900">{flight.airline}</div>
                            <div className="font-mono-tabular text-xs text-slate-500 mt-0.5">
                              {isIndirect && flight.leg2FlightNumber
                                ? `${flight.flightNumber} + ${flight.leg2FlightNumber}`
                                : flight.flightNumber}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-medium text-slate-900">{flight.departureDate}</div>
                        {isIndirect ? (
                          <div className="font-mono-tabular text-[11px] text-slate-600 mt-0.5 space-y-0.5">
                            <div>
                              1st ({flight.flightNumber}): {flight.originCode}→{viaLabel}{' '}
                              {flight.departureTime}–{flight.arrivalTime}
                            </div>
                            <div>
                              2nd ({flight.leg2FlightNumber || 'Connecting'}): {viaLabel}→
                              {flight.destinationCode}
                              {flight.leg2DepartureDate ? ` · ${flight.leg2DepartureDate}` : ''}{' '}
                              · {flight.leg2DepartureTime || '—'}–
                              {flight.leg2ArrivalTime || '—'}
                            </div>
                          </div>
                        ) : (
                          <div className="font-mono-tabular text-xs text-slate-500 mt-0.5">
                            {flight.departureTime} – {flight.arrivalTime}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-slate-700">{flight.baggage}</td>
                      <td className="py-4 px-4 text-right font-mono-tabular">
                        <span
                          className={
                            flight.seatsAvailable <= 8
                              ? 'text-amber-700 font-semibold'
                              : 'text-slate-700'
                          }
                        >
                          {flight.seatsAvailable} seats
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                        PKR {flight.farePkr.toLocaleString()}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onHoldFlight(flight)}
                          className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-700 hover:text-white border border-blue-200 hover:border-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Hold Seat
                        </button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Clean List */}
            <div className="lg:hidden divide-y divide-slate-200">
              {filteredFlights.map((flight) => {
                const isIndirect = flight.stopType === 'indirect';
                const viaLabel = flight.viaCode || flight.viaCity || 'VIA';
                return (
                <div key={flight.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-2.5">
                      <AirlineLogo
                        airline={flight.airline}
                        airlineCode={flight.airlineCode}
                        size="sm"
                      />
                      <div>
                        <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                          <span>
                            {flight.originCity} ({flight.originCode})
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {isIndirect && (flight.viaCode || flight.viaCity) && (
                            <>
                              <span className="text-amber-800">
                                {flight.viaCity || flight.viaCode}
                                {flight.viaCode ? ` (${flight.viaCode})` : ''}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </>
                          )}
                          <span>
                            {flight.destinationCity} ({flight.destinationCode})
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {flight.airline} ·{' '}
                          {isIndirect && flight.leg2FlightNumber
                            ? `${flight.flightNumber} + ${flight.leg2FlightNumber}`
                            : flight.flightNumber}{' '}
                          · {flight.tripType === 'oneway' ? 'One-Way' : 'Return'} ·{' '}
                          <span
                            className={`font-semibold ${
                              isIndirect ? 'text-amber-700' : 'text-emerald-700'
                            }`}
                          >
                            {isIndirect ? `Indirect (Via ${viaLabel})` : 'Direct'}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-tabular text-base font-bold text-slate-900">
                        PKR {flight.farePkr.toLocaleString()}
                      </div>
                      <div className="font-mono-tabular text-xs text-slate-500">
                        {flight.seatsAvailable} seats left
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
                    {isIndirect ? (
                      <div className="font-mono-tabular space-y-0.5">
                        <div>
                          {flight.departureDate} · {flight.baggage}
                        </div>
                        <div>
                          1st ({flight.flightNumber}): {flight.originCode}→{viaLabel}{' '}
                          {flight.departureTime}–{flight.arrivalTime}
                        </div>
                        <div>
                          2nd ({flight.leg2FlightNumber || 'Connecting'}): {viaLabel}→
                          {flight.destinationCode}
                          {flight.leg2DepartureDate ? ` · ${flight.leg2DepartureDate}` : ''}{' '}
                          · {flight.leg2DepartureTime || '—'}–
                          {flight.leg2ArrivalTime || '—'}
                        </div>
                      </div>
                    ) : (
                      <span>
                        {flight.departureDate} · {flight.departureTime}–{flight.arrivalTime} ·{' '}
                        {flight.baggage}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onHoldFlight(flight)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Hold Seat
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
