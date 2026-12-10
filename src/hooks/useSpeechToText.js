import { useState, useEffect, useRef, useCallback } from 'react';

function getSpeechRecognitionConstructor() {
    if (typeof window === 'undefined') return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function mapSpeechError(code) {
    switch (code) {
        case 'not-allowed':
        case 'service-not-allowed':
            return 'notAllowed';
        case 'no-speech':
            return 'noSpeech';
        case 'audio-capture':
            return 'audioCapture';
        case 'network':
            return 'network';
        default:
            return 'generic';
    }
}

export function useSpeechToText({ lang = 'en-IN', onFinalTranscript } = {}) {
    const [isListening, setIsListening] = useState(false);
    const [interimTranscript, setInterimTranscript] = useState('');
    const [errorKey, setErrorKey] = useState(null);

    const recognitionRef = useRef(null);
    const onFinalRef = useRef(onFinalTranscript);
    const manualStopRef = useRef(false);

    useEffect(() => {
        onFinalRef.current = onFinalTranscript;
    }, [onFinalTranscript]);

    const isSupported = Boolean(getSpeechRecognitionConstructor());

    const stopListening = useCallback(() => {
        manualStopRef.current = true;
        if (recognitionRef.current) {
            try {
                recognitionRef.current.stop();
            } catch {
                // Ignore if already stopped
            }
        }
        setIsListening(false);
        setInterimTranscript('');
    }, []);

    const startListening = useCallback(
        (overrideLang) => {
            const SpeechRecognition = getSpeechRecognitionConstructor();
            if (!SpeechRecognition) {
                setErrorKey('unsupported');
                return;
            }

            // Stop any existing instance before starting a new one
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.abort();
                } catch {
                    // Ignore
                }
            }

            setErrorKey(null);
            setInterimTranscript('');
            manualStopRef.current = false;

            const recognition = new SpeechRecognition();
            recognition.lang = overrideLang || lang;
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.maxAlternatives = 1;

            recognition.onstart = () => {
                setIsListening(true);
            };

            recognition.onresult = (event) => {
                let finalChunk = '';
                let interimChunk = '';

                for (let i = event.resultIndex; i < event.results.length; i += 1) {
                    const result = event.results[i];
                    const transcript = result[0]?.transcript || '';
                    if (result.isFinal) {
                        finalChunk += transcript;
                    } else {
                        interimChunk += transcript;
                    }
                }

                setInterimTranscript(interimChunk.trim());

                if (finalChunk.trim() && onFinalRef.current) {
                    onFinalRef.current(finalChunk.trim());
                }
            };

            recognition.onerror = (event) => {
                if (event.error === 'aborted' && manualStopRef.current) {
                    return;
                }
                setErrorKey(mapSpeechError(event.error));
                setIsListening(false);
                setInterimTranscript('');
            };

            recognition.onend = () => {
                setIsListening(false);
                setInterimTranscript('');
                recognitionRef.current = null;
            };

            recognitionRef.current = recognition;

            try {
                recognition.start();
            } catch {
                setErrorKey('generic');
                setIsListening(false);
                recognitionRef.current = null;
            }
        },
        [lang]
    );

    const toggleListening = useCallback(
        (overrideLang) => {
            if (isListening) {
                stopListening();
            } else {
                startListening(overrideLang);
            }
        },
        [isListening, startListening, stopListening]
    );

    const clearError = useCallback(() => {
        setErrorKey(null);
    }, []);

    // Stop active recognition if component unmounts
    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                manualStopRef.current = true;
                try {
                    recognitionRef.current.abort();
                } catch {
                    // Ignore
                }
            }
        };
    }, []);

    return {
        isSupported,
        isListening,
        interimTranscript,
        errorKey,
        startListening,
        stopListening,
        toggleListening,
        clearError,
    };
}
