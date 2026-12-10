import { Link } from 'react-router-dom';
import { useLanguage } from '../hooks/useLanguage';

export default function Footer() {
    const { t } = useLanguage();

    return (
        <footer className="bg-eco-950 text-eco-100 border-t border-eco-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div className="md:col-span-1">
                        <Link to="/" className="flex items-center gap-2 mb-4">
                            <span className="text-2xl">🌱</span>
                            <span className="text-xl font-bold text-white">
                                Bio<span className="text-eco-400">Watch</span>
                            </span>
                        </Link>
                        <p className="text-eco-300 text-sm leading-relaxed">
                            {t('footer.tagline')}
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="text-white font-semibold mb-4">{t('footer.quickLinks')}</h3>
                        <ul className="space-y-2">
                            {[
                                { to: '/report', labelKey: 'footer.reportIssue' },
                                { to: '/map', labelKey: 'footer.viewMap' },
                                { to: '/biodiversity', labelKey: 'footer.biodiversity' },
                                { to: '/volunteer', labelKey: 'footer.volunteer' },
                            ].map(link => (
                                <li key={link.to}>
                                    <Link to={link.to} className="text-eco-300 hover:text-eco-400 text-sm transition-colors">
                                        {t(link.labelKey)}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Categories */}
                    <div>
                        <h3 className="text-white font-semibold mb-4">{t('footer.reportCategories')}</h3>
                        <ul className="space-y-2 text-sm text-eco-300">
                            <li>🌳 {t('categories.Illegal Tree Cutting')}</li>
                            <li>🐆 {t('categories.Wildlife Activity')}</li>
                            <li>🗑️ {t('categories.Garbage Dumping')}</li>
                            <li>⛰️ {t('categories.Landslide Risk Zone')}</li>
                            <li>🔥 {t('categories.Forest Fire')}</li>
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="text-white font-semibold mb-4">{t('footer.contact')}</h3>
                        <ul className="space-y-2 text-sm text-eco-300">
                            <li>📍 {t('footer.location')}</li>
                            <li>📧 sarthjain.04@gmail.com</li>
                            <li>📞 +91 8007968524</li>
                        </ul>
                        <div className="flex gap-3 mt-4">
                            <a href="#" className="w-8 h-8 rounded-full bg-eco-800 hover:bg-eco-700 flex items-center justify-center transition-colors text-xs">𝕏</a>
                            <a href="#" className="w-8 h-8 rounded-full bg-eco-800 hover:bg-eco-700 flex items-center justify-center transition-colors text-xs">📘</a>
                            <a href="#" className="w-8 h-8 rounded-full bg-eco-800 hover:bg-eco-700 flex items-center justify-center transition-colors text-xs">📸</a>
                        </div>
                    </div>
                </div>

                <div className="border-t border-eco-800 mt-8 pt-8 text-center text-sm text-eco-400">
                    <p>{t('footer.copyright', { year: new Date().getFullYear() })}</p>
                </div>
            </div>
        </footer>
    );
}
