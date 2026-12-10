import { useLanguage } from '../hooks/useLanguage';

export default function LanguageSwitcher({ variant = 'compact' }) {
    const { language, setLanguage, supportedLanguages, t } = useLanguage();

    if (variant === 'full') {
        return (
            <div className="px-2 py-2">
                <p className="text-xs font-semibold text-eco-300 uppercase tracking-wider mb-2 px-2">
                    🌐 {t('nav.selectLanguage')}
                </p>
                <div className="grid grid-cols-3 gap-2">
                    {supportedLanguages.map((lang) => {
                        const active = language === lang.code;
                        return (
                            <button
                                key={lang.code}
                                type="button"
                                onClick={() => setLanguage(lang.code)}
                                aria-pressed={active}
                                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                                    active
                                        ? 'bg-eco-600 text-white shadow-md shadow-eco-600/30'
                                        : 'bg-eco-800/70 text-eco-100 hover:bg-eco-700'
                                }`}
                            >
                                {lang.nativeLabel}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <div
            role="group"
            aria-label={t('nav.selectLanguage')}
            className="inline-flex items-center bg-eco-800/70 border border-eco-700/80 rounded-lg p-0.5"
        >
            {supportedLanguages.map((lang) => {
                const active = language === lang.code;
                return (
                    <button
                        key={lang.code}
                        type="button"
                        onClick={() => setLanguage(lang.code)}
                        title={lang.nativeLabel}
                        aria-pressed={active}
                        className={`px-2 py-1 rounded-md text-xs font-semibold transition-all duration-150 ${
                            active
                                ? 'bg-eco-500 text-white shadow-sm'
                                : 'text-eco-200 hover:text-white hover:bg-eco-700/60'
                        }`}
                    >
                        {lang.shortLabel}
                    </button>
                );
            })}
        </div>
    );
}
