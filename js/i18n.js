class I18n {
    constructor() {
        this.translations = {};
        this.supportedLanguages = ['ko', 'en', 'ja', 'zh', 'es', 'pt', 'id', 'tr', 'de', 'fr', 'hi', 'ru'];
        this.currentLang = this.detectLanguage();
        this.isLoading = false;
    }

    detectLanguage() {
        const params = new URLSearchParams(window.location.search);
        const urlLang = params.get('lang');
        if (urlLang && this.supportedLanguages.includes(urlLang)) return urlLang;

        const stored = localStorage.getItem('blood-type-lang');
        if (stored && this.supportedLanguages.includes(stored)) return stored;

        const browserLang = (navigator.language || navigator.userLanguage || 'en').split('-')[0];
        if (this.supportedLanguages.includes(browserLang)) return browserLang;

        return 'en';
    }

    async loadTranslations(lang) {
        if (this.translations[lang]) return this.translations[lang];

        try {
            const response = await fetch(`js/locales/${lang}.json`);
            if (!response.ok) throw new Error(`Failed to load ${lang}`);
            this.translations[lang] = await response.json();
            return this.translations[lang];
        } catch (error) {
            console.error(`Error loading language ${lang}:`, error);
            if (lang !== 'en') {
                return this.loadTranslations('en');
            }
            return {};
        }
    }

    t(key) {
        const keys = key.split('.');
        let value = this.translations[this.currentLang];

        for (const segment of keys) {
            if (value && typeof value === 'object' && value[segment] !== undefined) {
                value = value[segment];
            } else {
                return key;
            }
        }

        return typeof value === 'string' ? value : key;
    }

    getSeoHref(lang) {
        const links = document.querySelectorAll('link[rel="alternate"][hreflang]');
        const hrefMap = {};

        links.forEach((link) => {
            const hreflang = link.getAttribute('hreflang');
            if (hreflang) hrefMap[hreflang] = link.href;
        });

        return hrefMap[lang] || hrefMap['x-default'] || (document.querySelector('link[rel="canonical"]') || {}).href || window.location.href;
    }

    syncSeoState(lang, updateHistory = false) {
        const currentUrl = new URL(window.location.href);
        const currentHasLangParam = currentUrl.searchParams.has('lang');
        const targetHref = this.getSeoHref(updateHistory || currentHasLangParam ? lang : 'x-default');

        if (targetHref) {
            const canonical = document.querySelector('link[rel="canonical"]');
            if (canonical) canonical.href = targetHref;

            const ogUrl = document.querySelector('meta[property="og:url"]');
            if (ogUrl) ogUrl.content = targetHref;

            const twitterUrl = document.querySelector('meta[name="twitter:url"]');
            if (twitterUrl) twitterUrl.content = targetHref;
        }

        if (updateHistory && targetHref) {
            const nextUrl = new URL(targetHref);
            nextUrl.hash = currentUrl.hash;
            if (currentUrl.pathname !== nextUrl.pathname || currentUrl.search !== nextUrl.search || currentUrl.hash !== nextUrl.hash) {
                window.history.replaceState({}, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
            }
        }
    }

    async init() {
        if (this.isLoading) return;
        this.isLoading = true;

        try {
            await this.loadTranslations(this.currentLang);
            this.updateUI();
            this.syncSeoState(this.currentLang);
        } catch (error) {
            console.error('Failed to initialize i18n:', error);
        }

        this.isLoading = false;
    }

    async setLanguage(lang) {
        if (!this.supportedLanguages.includes(lang)) return;

        this.currentLang = lang;
        localStorage.setItem('blood-type-lang', lang);

        await this.loadTranslations(lang);
        this.updateUI();
        this.syncSeoState(lang, true);
    }

    updateUI() {
        document.documentElement.lang = this.currentLang;

        document.querySelectorAll('[data-i18n]').forEach((element) => {
            const key = element.getAttribute('data-i18n');
            const translated = this.t(key);
            if (translated === key) return;

            if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                element.placeholder = translated;
            } else {
                element.textContent = translated;
            }
        });

        const title = this.t('meta.title') !== 'meta.title' ? this.t('meta.title') : document.title;
        if (title) document.title = title;

        const description = this.t('meta.description');
        const metaDescription = document.querySelector('meta[name="description"]');
        if (metaDescription && description !== 'meta.description') metaDescription.content = description;

        const ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle && title) ogTitle.content = title;

        const ogDescription = document.querySelector('meta[property="og:description"]');
        if (ogDescription && description !== 'meta.description') ogDescription.content = description;

        const twitterTitle = document.querySelector('meta[name="twitter:title"]');
        if (twitterTitle && title) twitterTitle.content = title;

        const twitterDescription = document.querySelector('meta[name="twitter:description"]');
        if (twitterDescription && description !== 'meta.description') twitterDescription.content = description;

        this.syncSeoState(this.currentLang);
    }

    getCurrentLanguage() {
        return this.currentLang;
    }

    getLanguageName(lang) {
        const names = {
            ko: '\uD55C\uAD6D\uC5B4',
            en: 'English',
            ja: '\u65E5\u672C\u8A9E',
            zh: '\u4E2D\u6587',
            es: 'Espa\u00F1ol',
            pt: 'Portugu\u00EAs',
            id: 'Bahasa Indonesia',
            tr: 'T\u00FCrk\u00E7e',
            de: 'Deutsch',
            fr: 'Fran\u00E7ais',
            hi: '\u0939\u093F\u0928\u094D\u0926\u0940',
            ru: '\u0420\u0443\u0441\u0441\u043A\u0438\u0439'
        };
        return names[lang] || lang;
    }
}

let i18n;
try {
    i18n = new I18n();
} catch (error) {
    console.warn('i18n init failed:', error);
    i18n = {
        init: async () => {},
        setLanguage: async () => {},
        t: (key) => key,
        getCurrentLanguage: () => 'en'
    };
}

window.i18n = i18n;
