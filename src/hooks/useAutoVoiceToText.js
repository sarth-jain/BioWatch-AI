import { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const MAX_RECORDING_SECONDS = 60;
const MIN_AUDIO_BYTES = 800;

function pickSupportedMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg',
    ];
    for (const mime of candidates) {
        if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
            return mime;
        }
    }
    return '';
}

function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = typeof reader.result === 'string' ? reader.result : '';
            const commaIdx = result.indexOf(',');
            resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Failed to read audio blob'));
        reader.readAsDataURL(blob);
    });
}

function mapMediaError(err) {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        return 'notAllowed';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return 'audioCapture';
    }
    return 'generic';
}

export function useAutoVoiceToText({ onTranscript } = {}) {
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [detectedLanguage, setDetectedLanguage] = useState(null);
    const [errorKey, setErrorKey] = useState(null);

    const mediaRecorderRef = useRef(null);
    const streamRef = useRef(null);
    const chunksRef = useRef([]);
    const timerRef = useRef(null);
    const cancelledRef = useRef(false);
    const onTranscriptRef = useRef(onTranscript);

    useEffect(() => {
        onTranscriptRef.current = onTranscript;
    }, [onTranscript]);

    const isSupported =
        typeof window !== 'undefined' &&
        typeof MediaRecorder !== 'undefined' &&
        Boolean(navigator.mediaDevices?.getUserMedia);

    const cleanupMedia = useCallback(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        mediaRecorderRef.current = null;
    }, []);

    const stopRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            try {
                mediaRecorderRef.current.stop();
            } catch {
                cleanupMedia();
                setIsRecording(false);
            }
        }
    }, [cleanupMedia]);

    const cancelRecording = useCallback(() => {
        cancelledRef.current = true;
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            try {
                mediaRecorderRef.current.stop();
            } catch {
                // Ignore
            }
        }
        cleanupMedia();
        setIsRecording(false);
        setElapsedSeconds(0);
    }, [cleanupMedia]);

    const startRecording = useCallback(async () => {
        if (!isSupported) {
            setErrorKey('unsupported');
            return;
        }

        setErrorKey(null);
        setElapsedSeconds(0);
        cancelledRef.current = false;
        chunksRef.current = [];

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            const preferredMime = pickSupportedMimeType();
            const recorder = preferredMime
                ? new MediaRecorder(stream, { mimeType: preferredMime })
                : new MediaRecorder(stream);

            mediaRecorderRef.current = recorder;

            recorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    chunksRef.current.push(event.data);
                }
            };

            recorder.onstop = async () => {
                const recordedMime = recorder.mimeType || preferredMime || 'audio/webm';
                const chunks = chunksRef.current;
                chunksRef.current = [];
                cleanupMedia();
                setIsRecording(false);

                if (cancelledRef.current) {
                    return;
                }

                const audioBlob = new Blob(chunks, { type: recordedMime });
                if (audioBlob.size < MIN_AUDIO_BYTES) {
                    setErrorKey('emptyAudio');
                    return;
                }

                setIsTranscribing(true);
                try {
                    const audioBase64 = await blobToBase64(audioBlob);
                    const { data, error } = await supabase.functions.invoke('transcribe-voice', {
                        body: {
                            audioBase64,
                            mimeType: recordedMime,
                        },
                    });

                    if (error) {
                        let serverErrorCode = '';
                        let statusCode = error?.context?.status || 0;
                        try {
                            if (error?.context && typeof error.context.json === 'function') {
                                const errBody = await error.context.json();
                                serverErrorCode = errBody?.error || '';
                            }
                        } catch {
                            // Ignore parse failure
                        }

                        if (
                            serverErrorCode === 'GEMINI_NOT_CONFIGURED' ||
                            statusCode === 503 ||
                            statusCode === 404 ||
                            error.name === 'FunctionsFetchError'
                        ) {
                            setErrorKey('serviceNotConfigured');
                        } else {
                            setErrorKey('transcriptionFailed');
                        }
                        return;
                    }

                    const transcript = typeof data?.transcript === 'string' ? data.transcript.trim() : '';
                    const detected = data?.detectedLanguage || 'unknown';

                    if (!transcript || detected === 'unknown') {
                        setErrorKey('noSpeech');
                        return;
                    }

                    setDetectedLanguage(detected);
                    if (onTranscriptRef.current) {
                        onTranscriptRef.current({ text: transcript, detectedLanguage: detected });
                    }
                } catch {
                    setErrorKey('transcriptionFailed');
                } finally {
                    setIsTranscribing(false);
                }
            };

            recorder.onerror = () => {
                cleanupMedia();
                setIsRecording(false);
                setErrorKey('generic');
            };

            recorder.start(250);
            setIsRecording(true);

            const startedAt = Date.now();
            timerRef.current = setInterval(() => {
                const secs = Math.floor((Date.now() - startedAt) / 1000);
                setElapsedSeconds(secs);
                if (secs >= MAX_RECORDING_SECONDS) {
                    stopRecording();
                }
            }, 250);
        } catch (err) {
            cleanupMedia();
            setIsRecording(false);
            setErrorKey(mapMediaError(err));
        }
    }, [isSupported, cleanupMedia, stopRecording]);

    const toggleRecording = useCallback(() => {
        if (isTranscribing) return;
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    }, [isRecording, isTranscribing, startRecording, stopRecording]);

    const clearError = useCallback(() => {
        setErrorKey(null);
    }, []);

    const clearDetectedLanguage = useCallback(() => {
        setDetectedLanguage(null);
    }, []);

    useEffect(() => {
        return () => {
            cancelledRef.current = true;
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                try {
                    mediaRecorderRef.current.stop();
                } catch {
                    // Ignore
                }
            }
            cleanupMedia();
        };
    }, [cleanupMedia]);

    return {
        isSupported,
        isRecording,
        isTranscribing,
        elapsedSeconds,
        maxSeconds: MAX_RECORDING_SECONDS,
        detectedLanguage,
        errorKey,
        startRecording,
        stopRecording,
        cancelRecording,
        toggleRecording,
        clearError,
        clearDetectedLanguage,
    };
}
