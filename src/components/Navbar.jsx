import { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { countWithFallback } from '../lib/publicQueries';
import { useLanguage } from '../hooks/useLanguage';
import LanguageSwitcher from './LanguageSwitcher';

const navLinks = [
    { to: '/', labelKey: 'nav.home', icon: '🏠' },
    { to: '/report', labelKey: 'nav.report', icon: '📢' },
    { to: '/map', labelKey: 'nav.map', icon: '🗺️' },
    { to: '/biodiversity', labelKey: 'nav.biodiversity', icon: '🌿' },
    { to: '/volunteer', labelKey: 'nav.volunteer', icon: '🤝' },
    { to: '/volunteer-proof', labelKey: 'nav.submitProof', icon: '📸' },
    { to: '/official-resources', labelKey: 'nav.officialResources', icon: '🏛️' },
];

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [hasCritical, setHasCritical] = useState(false);
    const { t } = useLanguage();

    useEffect(() => {
        let active = true;
        async function checkCritical() {
            try {
                const count = await countWithFallback('public_reports', 'reports', (q) =>
                    q.eq('severity_level', 'Critical').neq('status', 'Closed')
                );
                if (active) setHasCritical(count > 0);
            } catch {
                // silently fail — don't break nav
            }
        }
        checkCritical();
        return () => {
            active = false;
        };
    }, []);

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-eco-900/95 backdrop-blur-lg border-b border-eco-700/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 group shrink-0">
                        <span className="text-2xl group-hover:animate-float">🌱</span>
                        <span className="text-xl font-bold text-white tracking-tight">
                            Bio<span className="text-eco-400">Watch</span>
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <div className="hidden md:flex items-center gap-1">
                        {navLinks.map(link => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === '/'}
                                className={({ isActive }) =>
                                    `px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap ${isActive
                                        ? 'bg-eco-600 text-white shadow-lg shadow-eco-600/30'
                                        : 'text-eco-100 hover:bg-eco-800 hover:text-white'
                                    }`
                                }
                            >
                                <span className="text-base">{link.icon}</span>
                                {t(link.labelKey)}
                            </NavLink>
                        ))}

                        {/* Conditional Critical Alerts link */}
                        {hasCritical && (
                            <NavLink
                                to="/high-priority"
                                className={({ isActive }) =>
                                    `px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1.5 animate-pulse whitespace-nowrap ${isActive
                                        ? 'bg-red-600 text-white shadow-lg shadow-red-600/40'
                                        : 'bg-red-600/20 text-red-300 hover:bg-red-600/40 hover:text-white border border-red-500/50'
                                    }`
                                }
                            >
                                <span className="text-base">🚨</span>
                                {t('nav.alerts')}
                            </NavLink>
                        )}

                        <div className="ml-1">
                            <LanguageSwitcher variant="compact" />
                        </div>

                        <Link
                            to="/admin/login"
                            className="ml-1 px-3 py-2 rounded-lg text-sm font-medium text-eco-200 hover:bg-eco-800/50 hover:text-white transition-all duration-200 border border-eco-700 hover:border-eco-500 whitespace-nowrap"
                        >
                            🔐 {t('nav.admin')}
                        </Link>
                    </div>

                    {/* Mobile controls */}
                    <div className="md:hidden flex items-center gap-2">
                        <LanguageSwitcher variant="compact" />
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="p-2 rounded-lg text-eco-200 hover:bg-eco-800 transition-colors"
                            aria-label={t('nav.toggleMenu')}
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {isOpen ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile menu */}
            {isOpen && (
                <div className="md:hidden bg-eco-900/98 backdrop-blur-lg border-t border-eco-700/50 animate-fade-in">
                    <div className="px-4 py-3 space-y-1">
                        {navLinks.map(link => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === '/'}
                                onClick={() => setIsOpen(false)}
                                className={({ isActive }) =>
                                    `block px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                                        ? 'bg-eco-600 text-white'
                                        : 'text-eco-100 hover:bg-eco-800'
                                    }`
                                }
                            >
                                <span className="mr-2">{link.icon}</span>
                                {t(link.labelKey)}
                            </NavLink>
                        ))}
                        {hasCritical && (
                            <NavLink
                                to="/high-priority"
                                onClick={() => setIsOpen(false)}
                                className={({ isActive }) =>
                                    `block px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                                        ? 'bg-red-600 text-white'
                                        : 'bg-red-600/20 text-red-300 border border-red-500/50'
                                    }`
                                }
                            >
                                <span className="mr-2">🚨</span>
                                {t('nav.criticalAlerts')}
                            </NavLink>
                        )}
                        <div className="pt-2 border-t border-eco-800 mt-2">
                            <LanguageSwitcher variant="full" />
                        </div>
                        <Link
                            to="/admin/login"
                            onClick={() => setIsOpen(false)}
                            className="block px-4 py-3 rounded-lg text-sm font-medium text-eco-200 hover:bg-eco-800 border border-eco-700 mt-2"
                        >
                            🔐 {t('nav.adminDashboard')}
                        </Link>
                    </div>
                </div>
            )}
        </nav>
    );
}
