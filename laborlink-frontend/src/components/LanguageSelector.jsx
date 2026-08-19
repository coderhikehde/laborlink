import { useState } from 'react';

const LANGUAGES = [
  { code: 'hi', label: 'हिन्दी', native: 'Hindi' },
  { code: 'en', label: 'English', native: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ', native: 'Kannada' },
  { code: 'ta', label: 'தமிழ்', native: 'Tamil' },
  { code: 'te', label: 'తెలుగు', native: 'Telugu' },
  { code: 'mr', label: 'मराठी', native: 'Marathi' },
  { code: 'bn', label: 'বাংলা', native: 'Bengali' },
];

const CONSENT_TEXTS = {
  hi: 'मैं अपनी स्वेच्छा से अपना डेटा LaborLink को देता/देती हूँ। मैं समझता/समझती हूँ कि मेरा डेटा BOCW योजनाओं के लिए सरकार के साथ साझा किया जा सकता है। मेरा डेटा सुरक्षित रहेगा।',
  en: 'I voluntarily provide my data to LaborLink. I understand my data may be shared with the government for BOCW scheme benefits. My data will be kept secure as per DPDP Act 2023.',
  kn: 'ನಾನು ನನ್ನ ಡೇಟಾವನ್ನು LaborLink ಗೆ ಸ್ವಯಂಪ್ರೇರಿತವಾಗಿ ನೀಡುತ್ತೇನೆ. BOCW ಯೋಜನೆಗಳಿಗಾಗಿ ನನ್ನ ಡೇಟಾವನ್ನು ಸರ್ಕಾರದೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಬಹುದು ಎಂದು ನಾನು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ.',
  ta: 'நான் எனது தரவை தன்னார்வமாக LaborLink க்கு வழங்குகிறேன். BOCW திட்டங்களுக்காக எனது தரவு அரசாங்கத்துடன் பகிரப்படலாம் என்பதை நான் புரிந்துகொள்கிறேன்.',
  te: 'నేను నా డేటాను స్వచ్ఛంగా LaborLink కి అందిస్తున్నాను. BOCW పథకాల కోసం నా డేటా ప్రభుత్వంతో పంచుకోబడవచ్చు అని నేను అర్థం చేసుకున్నాను.',
  mr: 'मी माझा डेटा स्वतःच्या इच्छेने LaborLink ला देतो/देते. BOCW योजनांसाठी माझा डेटा सरकारशी शेअर केला जाऊ शकतो हे मी समजतो/समजते.',
  bn: 'আমি স্বেচ্ছায় আমার ডেটা LaborLink কে দিচ্ছি। BOCW প্রকল্পের জন্য আমার ডেটা সরকারের সাথে শেয়ার করা হতে পারে তা আমি বুঝেছি।',
};

const AUDIO_CONSENT_TEXTS = {
  hi: 'मैं, अपना नाम और फोन नंबर देकर, अपनी स्वेच्छा से LaborLink में रजिस्टर करने के लिए सहमति देता/देती हूँ।',
  en: 'I, by providing my name and phone number, consent to register with LaborLink voluntarily.',
  kn: 'ನಾನು, ನನ್ನ ಹೆಸರು ಮತ್ತು ಫೋನ್ ನಂಬರ್ ನೀಡುವ ಮೂಲಕ, LaborLink ನಲ್ಲಿ ಸ್ವಯಂಪ್ರೇರಿತವಾಗಿ ನೋಂದಾಯಿಸಲು ಒಪ್ಪುತ್ತೇನೆ.',
  ta: 'நான், எனது பெயர் மற்றும் தொலைபேசி எண்ணை வழங்குவதன் மூலம், LaborLink இல் தன்னார்வமாக பதிவு செய்ய ஒப்புக்கொள்கிறேன்.',
  te: 'నేను, నా పేరు మరియు ఫోన్ నంబర్ అందించడం ద్వారా, LaborLink లో స్వచ్ఛంగా నమోదు చేసుకోవడానికి అంగీకరిస్తున్నాను.',
  mr: 'मी, माझे नाव आणि फोन नंबर देऊन, LaborLink मध्ये स्वतःच्या इच्छेने नोंदणी करण्यास सहमत देतो/देते.',
  bn: 'আমি, আমার নাম এবং ফোন নম্বর প্রদান করে, LaborLink এ স্বেচ্ছায় নিবন্ধন করতে সম্মতি দিচ্ছি।',
};

export default function LanguageSelector({ language, onChange }) {
  const [showConsent, setShowConsent] = useState(false);
  const [audioConsentGiven, setAudioConsentGiven] = useState(false);
  const [playingConsent, setPlayingConsent] = useState(false);

  function playAudioConsent() {
    const text = AUDIO_CONSENT_TEXTS[language] || AUDIO_CONSENT_TEXTS.en;
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'hi' ? 'hi-IN' : language === 'kn' ? 'kn-IN' : language === 'ta' ? 'ta-IN' : language === 'te' ? 'te-IN' : language === 'mr' ? 'mr-IN' : language === 'bn' ? 'bn-IN' : 'en-IN';
      utterance.rate = 0.8;
      utterance.onend = () => { setPlayingConsent(false); setAudioConsentGiven(true); };
      utterance.onerror = () => { setPlayingConsent(false); setAudioConsentGiven(true); };
      window.speechSynthesis.speak(utterance);
      setPlayingConsent(true);
    } else {
      setAudioConsentGiven(true);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">Language *</label>
        <div className="grid grid-cols-4 gap-2">
          {LANGUAGES.map(l => (
            <button key={l.code} onClick={() => { onChange(l.code); setShowConsent(true); }}
              className={`p-2 rounded-xl text-center text-xs font-semibold transition border-2 ${
                language === l.code ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:border-gray-300 text-gray-600'
              }`}>
              <p className="text-sm">{l.label}</p>
              <p className="text-xs text-gray-400">{l.native}</p>
            </button>
          ))}
        </div>
      </div>

      {showConsent && language && (
        <div className="bg-yellow-50 rounded-xl p-3 border border-yellow-200">
          <p className="text-xs font-semibold text-gray-700 mb-2">DPDP Act 2023 — Data Consent</p>
          <p className="text-xs text-gray-600 mb-3">{CONSENT_TEXTS[language] || CONSENT_TEXTS.en}</p>

          <div className="flex gap-2">
            <button onClick={playAudioConsent} disabled={playingConsent}
              className="flex-1 bg-blue-100 text-blue-700 py-2 rounded-lg text-xs font-semibold hover:bg-blue-200 transition disabled:opacity-50">
              {playingConsent ? '🔊 Playing...' : '🔊 Audio Consent Suno'}
            </button>
          </div>

          {(audioConsentGiven || !('speechSynthesis' in window)) && (
            <p className="text-xs text-green-600 mt-2 text-center">
              {audioConsentGiven ? '✅ Audio consent recorded' : '✅ Consent acknowledged'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
