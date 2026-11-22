'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mic, MicOff, Search, X } from 'lucide-react';
import { useT } from './LanguageProvider';

// Minimal Web Speech API typing (not in TypeScript's DOM lib yet).
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface SearchBoxProps {
  // Limit results to this taluk slug; omit to search all launched taluks.
  taluk?: string;
  placeholder?: string;
  initialQuery?: string;
  // Viewer's rounded position, kept so search results are sorted by distance too.
  near?: string;
}

export default function SearchBox({ taluk, placeholder, initialQuery = '', near }: SearchBoxProps) {
  const router = useRouter();
  const { lang, t } = useT();
  const [query, setQuery] = useState(initialQuery);
  const [isListening, setIsListening] = useState(false);

  const go = (q: string) => {
    const text = q.trim();
    if (!text) return;
    const params = new URLSearchParams({ q: text });
    if (taluk) params.set('taluk', taluk);
    if (near) params.set('near', near);
    router.push(`/search?${params}`);
  };

  const startVoiceSearch = () => {
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(t('search.voiceUnsupported'));
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'en' ? 'en-IN' : 'kn-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      setQuery(spoken);
      setIsListening(false);
      go(spoken);
    };
    recognition.start();
  };

  return (
    <form
      className="relative w-full my-3"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go(query);
      }}
    >
      <div className="relative flex items-center bg-white rounded-2xl shadow-sm border border-slate-200 focus-within:border-malnad-600 focus-within:ring-2 focus-within:ring-malnad-100 transition">
        <Search className="w-5 h-5 ml-3.5 text-slate-400 shrink-0" />
        <input
          type="search"
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder ?? t('search.placeholder')}
          className="w-full py-3.5 px-3 text-base text-slate-800 placeholder-slate-400 rounded-2xl focus:outline-none bg-transparent"
          aria-label={t('search.label')}
        />

        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="p-1.5 mr-1 text-slate-400 hover:text-slate-600 rounded-full"
            aria-label={t('search.clear')}
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={startVoiceSearch}
          className={`mr-2 p-2.5 rounded-xl transition flex items-center justify-center ${
            isListening ? 'bg-red-500 text-white animate-pulse shadow-md' : 'bg-malnad-50 text-malnad-700 hover:bg-malnad-100'
          }`}
          aria-label={t('search.voice')}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
      </div>

      {isListening && (
        <p className="text-center text-xs text-red-600 font-semibold animate-pulse mt-1.5">
          {t('search.listening')}
        </p>
      )}
    </form>
  );
}
