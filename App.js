import React, { useState, useEffect } from 'react';
import { Search, MapPin, Calendar, Users, CreditCard, Check, X, Loader, Plane, Clock, DollarSign } from 'lucide-react';

// ============================================================================
// CONFIGURATION - Update these!
// ============================================================================
const SUPABASE_URL = 'https://yccugvtpajwztkzogefr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InljY3VndnRwYWp3enRrem9nZWZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0NDgzMzksImV4cCI6MjA4NjAyNDMzOX0.TYMV6B6GiD-c-r4YTcbAZ-iR0BaS4LSB8R_JmUIDRBg';
const STRIPE_PUBLISHABLE_KEY = 'pk_test_51S2xXLHA6P4Dvi6fnlUcypqp7oeg1dbNd7vzS17DSB4NjiE4uooQs2UQqTpfi1bjfuRviFtRoKJXPN1kqowi9PKM00USejfVvy';
const PAYMENT_HANDLER_URL = 'https://air-mobility-services.com/process-payment-simple.php';

export default function FlyingTaxiApp() {
  const [step, setStep] = useState('search'); // search, flights, details, payment, success
  const [vertiports, setVertiports] = useState([]);
  const [flights, setFlights] = useState([]);
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Search params
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [passengers, setPassengers] = useState(1);
  
  // Booking details
  const [passengerName, setPassengerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bookingResult, setBookingResult] = useState(null);

  // Load vertiports on mount
  useEffect(() => {
    loadVertiports();
  }, []);

  const loadVertiports = async () => {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/vertiports?is_active=eq.true&select=*`, {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
      });
      const data = await response.json();
      setVertiports(data);
    } catch (err) {
      setError('Failed to load locations');
    }
  };

  const searchFlights = async () => {
    if (!origin || !destination) {
      setError('Please select origin and destination');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/flights?` +
        `select=*,route!inner(id,origin_vertiport_id,destination_vertiport_id,operator!inner(name),origin:origin_vertiport_id(name,city,country_name),destination:destination_vertiport_id(name,city,country_name))` +
        `&route.origin_vertiport_id=eq.${origin.id}` +
        `&route.destination_vertiport_id=eq.${destination.id}` +
        `&departure_time=gte.${date}T00:00:00` +
        `&departure_time=lt.${date}T23:59:59` +
        `&seats_available=gte.${passengers}` +
        `&order=departure_time.asc`,
        {
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
          }
        }
      );
      
      const data = await response.json();
      setFlights(data);
      setStep('flights');
    } catch (err) {
      setError('Failed to search flights');
    } finally {
      setLoading(false);
    }
  };

  const selectFlight = (flight) => {
    setSelectedFlight(flight);
    setStep('details');
  };

  const handlePayment = async () => {
    if (!passengerName || !email || !phone) {
      setError('Please fill in all details');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // For demo: simulate successful payment
      const bookingRef = 'AMS-' + Math.random().toString(36).substr(2, 6).toUpperCase();
      
      setBookingResult({
        reference: bookingRef,
        flight: selectedFlight,
        passenger: passengerName,
        email: email,
        amount: (selectedFlight.current_price_cents * passengers / 100).toFixed(2)
      });
      
      setStep('success');
    } catch (err) {
      setError('Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', { 
      weekday: 'short',
      month: 'short', 
      day: 'numeric' 
    });
  };

  // ============================================================================
  // RENDER: Search Step
  // ============================================================================
  if (step === 'search') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 p-4">
        <div className="max-w-md mx-auto pt-8">
          {/* Header */}
          <div className="text-center mb-8">
            <Plane className="w-16 h-16 text-white mx-auto mb-4" />
            <h1 className="text-4xl font-bold text-white mb-2">Flying Taxi</h1>
            <p className="text-blue-100">Book your eVTOL flight</p>
          </div>

          {/* Search Card */}
          <div className="bg-white rounded-3xl shadow-2xl p-6 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Origin */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                <MapPin className="w-4 h-4 mr-1" />
                From
              </label>
              <select
                value={origin?.id || ''}
                onChange={(e) => setOrigin(vertiports.find(v => v.id === e.target.value))}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
              >
                <option value="">Select origin...</option>
                {vertiports.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name}, {v.city}
                  </option>
                ))}
              </select>
            </div>

            {/* Destination */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                <MapPin className="w-4 h-4 mr-1" />
                To
              </label>
              <select
                value={destination?.id || ''}
                onChange={(e) => setDestination(vertiports.find(v => v.id === e.target.value))}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
              >
                <option value="">Select destination...</option>
                {vertiports.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name}, {v.city}
                  </option>
                ))}
              </select>
            </div>

            {/* Date & Passengers */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Calendar className="w-4 h-4 mr-1" />
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  Pax
                </label>
                <select
                  value={passengers}
                  onChange={(e) => setPassengers(parseInt(e.target.value))}
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                >
                  {[1, 2, 3, 4].map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Search Button */}
            <button
              onClick={searchFlights}
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold py-4 rounded-xl flex items-center justify-center space-x-2 hover:shadow-lg transition disabled:opacity-50"
            >
              {loading ? (
                <Loader className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  <span>Search Flights</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: Flights List
  // ============================================================================
  if (step === 'flights') {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6 pt-4">
            <button onClick={() => setStep('search')} className="text-gray-600">
              <X className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-bold text-gray-800">Available Flights</h2>
            <div className="w-6" />
          </div>

          {/* Route Info */}
          <div className="bg-white rounded-2xl p-4 mb-4 shadow-sm">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-gray-700">{origin.city}</span>
              <Plane className="w-4 h-4 text-blue-500" />
              <span className="font-semibold text-gray-700">{destination.city}</span>
            </div>
            <div className="text-center text-xs text-gray-500 mt-1">
              {formatDate(date)} · {passengers} passenger{passengers > 1 ? 's' : ''}
            </div>
          </div>

          {/* Flights */}
          {flights.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No flights found</p>
              <button onClick={() => setStep('search')} className="text-blue-500 mt-2">
                Try different dates
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {flights.map(flight => {
                const price = (flight.current_price_cents * passengers / 100).toFixed(2);
                const surge = flight.surge_multiplier;
                
                return (
                  <div
                    key={flight.id}
                    onClick={() => selectFlight(flight)}
                    className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-medium text-gray-500">
                        {flight.route.operator.name}
                      </span>
                      {surge > 1.0 && (
                        <span className="text-xs font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded-full">
                          {surge}x Surge
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="text-2xl font-bold text-gray-800">
                          {formatTime(flight.departure_time)}
                        </div>
                        <div className="text-xs text-gray-500">{flight.route.origin.city}</div>
                      </div>

                      <div className="flex-1 flex flex-col items-center px-2">
                        <Clock className="w-4 h-4 text-gray-400 mb-1" />
                        <div className="text-xs text-gray-500">
                          {Math.round((new Date(flight.arrival_time) - new Date(flight.departure_time)) / 60000)} min
                        </div>
                      </div>

                      <div className="flex-1 text-right">
                        <div className="text-2xl font-bold text-gray-800">
                          {formatTime(flight.arrival_time)}
                        </div>
                        <div className="text-xs text-gray-500">{flight.route.destination.city}</div>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        {flight.seats_available} seats available
                      </span>
                      <span className="text-xl font-bold text-blue-600">
                        ${price}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: Booking Details
  // ============================================================================
  if (step === 'details') {
    const price = (selectedFlight.current_price_cents * passengers / 100).toFixed(2);

    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6 pt-4">
            <button onClick={() => setStep('flights')} className="text-gray-600">
              <X className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-bold text-gray-800">Booking Details</h2>
            <div className="w-6" />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm mb-4">
              {error}
            </div>
          )}

          {/* Flight Summary */}
          <div className="bg-white rounded-2xl p-4 mb-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500">{selectedFlight.route.operator.name}</span>
              <span className="text-sm font-semibold text-blue-600">${price}</span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-bold">{formatTime(selectedFlight.departure_time)}</div>
                <div className="text-xs text-gray-500">{selectedFlight.route.origin.name}</div>
              </div>
              <Plane className="w-5 h-5 text-gray-400" />
              <div className="text-right">
                <div className="text-lg font-bold">{formatTime(selectedFlight.arrival_time)}</div>
                <div className="text-xs text-gray-500">{selectedFlight.route.destination.name}</div>
              </div>
            </div>
          </div>

          {/* Passenger Info */}
          <div className="bg-white rounded-2xl p-4 mb-4 shadow-sm space-y-4">
            <h3 className="font-semibold text-gray-800">Passenger Information</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
                placeholder="John Doe"
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Button */}
          <button
            onClick={handlePayment}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold py-4 rounded-xl flex items-center justify-center space-x-2 hover:shadow-lg transition disabled:opacity-50"
          >
            {loading ? (
              <Loader className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CreditCard className="w-5 h-5" />
                <span>Pay ${price}</span>
              </>
            )}
          </button>

          <p className="text-xs text-gray-500 text-center mt-3">
            Test mode • Use card 4242 4242 4242 4242
          </p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: Success
  // ============================================================================
  if (step === 'success' && bookingResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-400 to-blue-500 p-4 flex items-center justify-center">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-3xl p-8 shadow-2xl text-center">
            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="w-12 h-12 text-white" />
            </div>

            <h1 className="text-3xl font-bold text-gray-800 mb-2">Booking Confirmed!</h1>
            <p className="text-gray-600 mb-6">Your flight is booked</p>

            <div className="bg-blue-50 rounded-2xl p-4 mb-6">
              <div className="text-sm text-gray-500 mb-1">Booking Reference</div>
              <div className="text-2xl font-bold text-blue-600">{bookingResult.reference}</div>
            </div>

            <div className="space-y-3 mb-6 text-left">
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600">Passenger</span>
                <span className="font-semibold">{bookingResult.passenger}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600">Route</span>
                <span className="font-semibold">
                  {bookingResult.flight.route.origin.city} → {bookingResult.flight.route.destination.city}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600">Departure</span>
                <span className="font-semibold">{formatTime(bookingResult.flight.departure_time)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-600">Total Paid</span>
                <span className="font-bold text-green-600 text-xl">${bookingResult.amount}</span>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 text-sm text-left">
              <p className="font-semibold text-yellow-800 mb-2">📧 Confirmation Sent</p>
              <p className="text-yellow-700">
                Booking details sent to {bookingResult.email}
              </p>
            </div>

            <button
              onClick={() => {
                setStep('search');
                setSelectedFlight(null);
                setPassengerName('');
                setEmail('');
                setPhone('');
                setBookingResult(null);
              }}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold py-4 rounded-xl hover:shadow-lg transition"
            >
              Book Another Flight
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
