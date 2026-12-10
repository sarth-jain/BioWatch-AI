import { useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from './languageContextValue';
import {
    DEFAULT_LANGUAGE,
    SUPPORTED_LANGUAGES,
    TRANSLATIONS,
    translate,
} from '../i18n';

const STORAGE_KEY = 'biowatch_language';

function getInitialLanguage() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && TRANSLATIONS[saved]) {
            return saved;
        }
    } catch {
        // Ignore storage access errors (e.g. private browsing restrictions)
    }
    return DEFAULT_LANGUAGE;
}

export function LanguageProvider({ children }) {
    const [language, setLanguageState] = useState(getInitialLanguage);

    const setLanguage = useCallback((nextLang) => {
        if (!TRANSLATIONS[nextLang]) return;
        setLanguageState(nextLang);
        try {
            localStorage.setItem(STORAGE_KEY, nextLang);
        } catch {
            // Ignore storage write errors
        }
    }, []);

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    const t = useCallback(
        (key, params) => translate(language, key, params),
        [language]
    );

    const currentLanguageMeta = useMemo(
        () => SUPPORTED_LANGUAGES.find((item) => item.code === language) || SUPPORTED_LANGUAGES[0],
        [language]
    );

    const value = useMemo(
        () => ({
            language,
            setLanguage,
            t,
            supportedLanguages: SUPPORTED_LANGUAGES,
            speechLang: currentLanguageMeta.speechLang,
            languageMeta: currentLanguageMeta,
        }),
        [language, setLanguage, t, currentLanguageMeta]
    );

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
}
