import { en } from './en';
import { hi } from './hi';
import { mr } from './mr';

export const DEFAULT_LANGUAGE = 'en';

export const TRANSLATIONS = {
    en,
    hi,
    mr,
};

export const SUPPORTED_LANGUAGES = [
    en.meta,
    hi.meta,
    mr.meta,
];

function getByPath(obj, path) {
    return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function translate(lang, key, params = {}) {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS[DEFAULT_LANGUAGE];
    let value = getByPath(dict, key);
    if (value === undefined) {
        value = getByPath(TRANSLATIONS[DEFAULT_LANGUAGE], key);
    }
    if (typeof value !== 'string') {
        return key;
    }
    return value.replace(/\{(\w+)\}/g, (_, name) =>
        params[name] !== undefined ? String(params[name]) : `{${name}}`
    );
}
