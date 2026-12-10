import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB raw audio limit
const SUPPORTED_DETECTED_LANGS = new Set(['en', 'hi', 'mr', 'unknown']);

function jsonResponse(body: Record<string, unknown>, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
}

function normalizeMimeType(rawMime?: string): string {
    const clean = (rawMime || 'audio/webm').split(';')[0].trim().toLowerCase();
    if (clean.startsWith('audio/')) {
        return clean;
    }
    return 'audio/webm';
}

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    if (req.method !== 'POST') {
        return jsonResponse({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' }, 405);
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
        return jsonResponse(
            {
                error: 'GEMINI_NOT_CONFIGURED',
                message: 'GEMINI_API_KEY secret is not configured in Supabase Edge Function.',
            },
            503
        );
    }

    let audioBase64 = '';
    let mimeType = 'audio/webm';

    try {
        const payload = await req.json();
        audioBase64 = typeof payload?.audioBase64 === 'string' ? payload.audioBase64.trim() : '';
        mimeType = normalizeMimeType(typeof payload?.mimeType === 'string' ? payload.mimeType : undefined);
    } catch {
        return jsonResponse({ error: 'INVALID_JSON', message: 'Invalid JSON request body.' }, 400);
    }

    if (!audioBase64) {
        return jsonResponse({ error: 'EMPTY_AUDIO', message: 'No audio data provided.' }, 400);
    }

    if (audioBase64.length > MAX_BASE64_LENGTH) {
        return jsonResponse(
            { error: 'AUDIO_TOO_LARGE', message: 'Audio recording exceeds the maximum size limit.' },
            413
        );
    }

    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const prompt = [
        'You are a precise multilingual Speech-to-Text transcriber for BioWatch Pune (an environmental issue reporting platform).',
        'Listen to the attached audio and automatically detect which language the user is speaking from: English ("en"), Hindi ("hi"), or Marathi ("mr").',
        'Rules:',
        '1. Transcribe the spoken words verbatim in the SAME language and native script that was spoken:',
        '   - If spoken in English, set detectedLanguage to "en" and write transcript in English (Latin script).',
        '   - If spoken in Hindi, set detectedLanguage to "hi" and write transcript in Hindi (Devanagari script).',
        '   - If spoken in Marathi, set detectedLanguage to "mr" and write transcript in Marathi (Devanagari script, preserving Marathi words/grammar accurately).',
        '2. Do NOT translate the speech into another language.',
        '3. If the speaker mixes mostly one language with a few place names (e.g., Pune localities), choose the primary spoken language.',
        '4. If there is only silence, background noise, or no recognizable speech, set detectedLanguage to "unknown" and transcript to "".',
    ].join('\n');

    try {
        const geminiRes = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': geminiApiKey,
            },
            body: JSON.stringify({
                contents: [
                    {
                        role: 'user',
                        parts: [
                            { text: prompt },
                            {
                                inline_data: {
                                    mime_type: mimeType,
                                    data: audioBase64,
                                },
                            },
                        ],
                    },
                ],
                generationConfig: {
                    temperature: 0,
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: 'OBJECT',
                        properties: {
                            detectedLanguage: {
                                type: 'STRING',
                                enum: ['en', 'hi', 'mr', 'unknown'],
                            },
                            transcript: {
                                type: 'STRING',
                            },
                        },
                        required: ['detectedLanguage', 'transcript'],
                    },
                },
            }),
        });

        if (!geminiRes.ok) {
            const errText = await geminiRes.text();
            console.error('Gemini API error:', geminiRes.status, errText);
            return jsonResponse(
                {
                    error: 'GEMINI_API_ERROR',
                    message: 'Failed to transcribe audio with Gemini API.',
                },
                502
            );
        }

        const geminiData = await geminiRes.json();
        const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';

        let parsed: { detectedLanguage?: string; transcript?: string } = {};
        try {
            parsed = JSON.parse(rawText);
        } catch {
            // Fallback if markdown fences ever wrap JSON
            const cleaned = rawText.replace(/^```json\s*|\s*```$/g, '').trim();
            parsed = JSON.parse(cleaned);
        }

        const detectedLanguage = SUPPORTED_DETECTED_LANGS.has(parsed.detectedLanguage || '')
            ? parsed.detectedLanguage!
            : 'unknown';
        const transcript = typeof parsed.transcript === 'string' ? parsed.transcript.trim() : '';

        return jsonResponse({
            detectedLanguage,
            transcript,
        });
    } catch (err) {
        console.error('Transcription error:', err);
        return jsonResponse(
            {
                error: 'TRANSCRIPTION_FAILED',
                message: 'Unexpected error while transcribing audio.',
            },
            500
        );
    }
});
