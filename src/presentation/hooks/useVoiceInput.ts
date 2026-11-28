import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface UseVoiceInputResult {
  supported: boolean;
  listening: boolean;
  error: string | null;
  start: () => void;
  stop: () => void;
}

/**
 * Lightweight zero-dependency Web Speech API hook (`es-PE`) for quick movement entry.
 * Degrades cleanly offline or when unsupported/denied without blocking manual typing (Principio XII).
 */
export function useVoiceInput(onTranscript: (text: string, isFinal: boolean) => void): UseVoiceInputResult {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  useEffect(() => {
    setSupported(getSpeechRecognitionCtor() !== null);
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors.
      }
      recognitionRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors.
    }
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError('Tu navegador no soporta dictado por voz.');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError('El dictado por voz requiere conexión; puedes escribir la frase directo aquí.');
      return;
    }

    setError(null);
    try {
      recognitionRef.current?.abort();
      const recognition = new Ctor();
      recognition.lang = 'es-PE';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        let combined = '';
        let isFinal = false;
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          combined += res[0]?.transcript ?? '';
          if (res.isFinal) isFinal = true;
        }
        if (combined.trim()) {
          onTranscriptRef.current(combined.trim(), isFinal);
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setError('Permiso de micrófono denegado. Puedes escribir tu gasto sin problema.');
        } else if (event.error === 'network') {
          setError('No se pudo conectar el dictado por voz. Escribe tu gasto directamente.');
        } else if (event.error === 'no-speech') {
          setError('No se detectó voz. Intenta hablar más cerca o escribe tu gasto.');
        } else if (event.error !== 'aborted') {
          setError('No se pudo completar el dictado por voz.');
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setError('No se pudo iniciar el micrófono.');
    }
  }, []);

  return { supported, listening, error, start, stop };
}
