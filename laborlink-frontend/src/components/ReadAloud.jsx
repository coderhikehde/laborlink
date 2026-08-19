import { useState } from 'react';

export default function ReadAloud({ text, lang = 'hi-IN' }) {
  const [speaking, setSpeaking] = useState(false);

  function speak() {
    if (!window.speechSynthesis) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  }

  return (
    <button onClick={speak}
      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 transition"
      title="Sunao (Read Aloud)">
      {speaking ? '🔊 Speaking...' : '🔊 Sunao'}
    </button>
  );
}
