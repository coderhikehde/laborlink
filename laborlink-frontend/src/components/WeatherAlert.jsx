import { useState, useEffect } from 'react';

const ALERT_MESSAGES = {
  heat: '⚠️ HEAT ALERT: Temperature exceeds 40°C. Shaded rest areas mandatory. Water breaks every 30 minutes. Heavy work should be paused.',
  rain: '🌧️ RAIN ALERT: Heavy rainfall expected. Outdoor electrical work must be paused. Secure loose materials.',
  storm: '⛈️ STORM WARNING: High winds expected. Suspend all crane and elevated work. Workers should move to shelter.',
};

export default function WeatherAlert({ siteLocation }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [showAckForm, setShowAckForm] = useState(false);
  const [supervisorName, setSupervisorName] = useState('');

  useEffect(() => {
    if (siteLocation?.lat && siteLocation?.lng) fetchWeather();
  }, [siteLocation]);

  async function fetchWeather() {
    setLoading(true);
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${siteLocation.lat}&longitude=${siteLocation.lng}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode,windspeed_10m_max&timezone=Asia%2FKolkata`
      );
      const data = await res.json();
      setWeather(data);
    } catch {} finally { setLoading(false); }
  }

  function handleAcknowledge() {
    if (!supervisorName.trim()) return;
    setAcknowledged(true);
    setShowAckForm(false);
    // In production, this would POST to backend
    console.log('Weather alert acknowledged by:', supervisorName, 'at', new Date().toISOString());
  }

  if (loading) return (
    <div className="bg-blue-50 rounded-2xl p-3 text-center text-xs text-blue-600 animate-pulse">
      Loading weather...
    </div>
  );

  if (!weather?.current_weather) return null;

  const current = weather.current_weather;
  const temp = current.temperature;
  const maxTemp = weather.daily?.temperature_2m_max?.[0] || temp;
  const precipitation = weather.daily?.precipitation_sum?.[0] || 0;
  const windSpeed = current.windspeed;
  const weatherCode = current.weathercode;

  const weatherIcon = weatherCode <= 1 ? '☀️' : weatherCode <= 3 ? '⛅' : weatherCode <= 49 ? '🌫️' :
    weatherCode <= 69 ? '🌧️' : weatherCode <= 79 ? '❄️' : weatherCode <= 99 ? '⛈️' : '🌤️';

  const isHeat = temp >= 40 || maxTemp >= 42;
  const isRain = precipitation > 5;
  const isStorm = weatherCode >= 95 || windSpeed > 40;
  const isAlert = isHeat || isRain || isStorm;

  return (
    <div className={`rounded-2xl p-4 border ${
      isAlert ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'
    }`}>
      <div className="flex items-center gap-3">
        <span className="text-3xl">{weatherIcon}</span>
        <div className="flex-1">
          <p className="font-bold text-gray-800">{temp}°C {isHeat && '(Max: ' + maxTemp + '°C)'}</p>
          <p className="text-xs text-gray-500">
            Wind: {windSpeed} km/h
            {precipitation > 0 && ` · Rain: ${precipitation}mm`}
          </p>
        </div>
      </div>

      {isHeat && (
        <div className="mt-3 bg-orange-100 rounded-xl p-3 border border-orange-200">
          <p className="text-xs font-semibold text-orange-800 mb-1">🔥 {ALERT_MESSAGES.heat}</p>
          {!acknowledged ? (
            <div className="mt-2">
              {!showAckForm ? (
                <button onClick={() => setShowAckForm(true)}
                  className="w-full bg-orange-500 text-white py-2 rounded-lg text-xs font-semibold hover:bg-orange-600 transition">
                  👷 Acknowledge Alert
                </button>
              ) : (
                <div className="space-y-2">
                  <input type="text" value={supervisorName} onChange={e => setSupervisorName(e.target.value)}
                    placeholder="Supervisor name" className="w-full border border-orange-300 rounded-lg p-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-400" />
                  <button onClick={handleAcknowledge} disabled={!supervisorName.trim()}
                    className="w-full bg-orange-500 text-white py-2 rounded-lg text-xs font-semibold disabled:opacity-50">
                    ✅ Confirm Acknowledgment
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-orange-600 mt-2 text-center font-semibold">
              ✅ Alert acknowledged by {supervisorName}
            </p>
          )}
        </div>
      )}

      {isRain && !isHeat && (
        <div className="mt-3 bg-blue-100 rounded-xl p-3 border border-blue-200">
          <p className="text-xs font-semibold text-blue-800">{ALERT_MESSAGES.rain}</p>
        </div>
      )}

      {isStorm && (
        <div className="mt-3 bg-purple-100 rounded-xl p-3 border border-purple-200">
          <p className="text-xs font-semibold text-purple-800">{ALERT_MESSAGES.storm}</p>
        </div>
      )}
    </div>
  );
}
