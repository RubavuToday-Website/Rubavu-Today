import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import rw from "../i18n/rw.json";
import en from "../i18n/en.json";
import fr from "../i18n/fr.json";
import sw from "../i18n/sw.json";
import AuthContext from "./AuthContext";
import {
    getStoredUser,
    getToken,
    updateLanguage as persistLanguage,
} from "../services/api";
import {
    TRANSLATE_LANGUAGES,
    isSupportedLanguage,
    translateText,
    translateBatch,
} from "../services/translation";

/* Multilingual site (Kinyarwanda, English, French, Kiswahili).
   Posts are authored in Kinyarwanda (rw). When another language is selected:
   - the site UI dictionary (rw.json) is machine-translated and cached;
   - article titles, summaries and bodies are translated on demand.
   The provider keeps the same public surface (useLanguage, t, setLanguage,
   flags, translateCategory) so every existing component keeps working. */

const STORAGE_KEY = "selectedLanguage";
const DICTIONARIES = { rw, en, fr, sw };

const LanguageContext = createContext();

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error("useLanguage must be used within LanguageProvider");
    }
    return context;
};

const getNestedValue = (obj, key) => {
    if (!obj) return undefined;
    if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key];
    return key
        .split(".")
        .reduce(
            (acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined),
            obj
        );
};

const CATEGORY_MAP = {
    Amakuru: { en: "News", fr: "Actualités", sw: "Habari" },
    Ubukungu: { en: "Economy", fr: "Économie", sw: "Uchumi" },
    Imikino: { en: "Sports", fr: "Sports", sw: "Michezo" },
    Imyidagaduro: { en: "Entertainment", fr: "Divertissement", sw: "Burudani" },
    Uburezi: { en: "Education", fr: "Éducation", sw: "Elimu" },
};

/* Category labels are stored on posts in Kinyarwanda. */
export const translateCategory = (category, language = "rw") => {
    const value = String(category || "").trim();
    const entry = CATEGORY_MAP[value];
    if (!entry) return category;
    return entry[language] || category;
};

export const LanguageProvider = ({ children }) => {
    const auth = useContext(AuthContext);
    const accountUser = auth?.user || getStoredUser();

    const [language, setLanguageState] = useState(() => {
        /* A signed-in account's saved language wins so the reader's choice
           follows them to any device, not just the one they picked it on. */
        const accountLanguage = (auth?.user || getStoredUser())?.language;
        if (isSupportedLanguage(accountLanguage)) return accountLanguage;

        try {
            const stored = window.localStorage.getItem(STORAGE_KEY);
            return isSupportedLanguage(stored) ? stored : "rw";
        } catch {
            return "rw";
        }
    });
    const dictionary = useMemo(() => DICTIONARIES[language] || rw, [language]);

    /* Adopt the account language once the session is restored/logged in. */
    useEffect(() => {
        if (!isSupportedLanguage(accountUser?.language)) return;
        setLanguageState((current) =>
            current === accountUser.language ? current : accountUser.language
        );
    }, [accountUser?.language]);

    useEffect(() => {
        try {
            window.localStorage.setItem(STORAGE_KEY, language);
        } catch {
            /* ignore storage errors */
        }
    }, [language]);

    const t = useCallback(
        (key) => {
            const value = getNestedValue(dictionary, key);
            if (value !== undefined) return value;
            return getNestedValue(rw, key) || getNestedValue(en, key) || key;
        },
        [dictionary]
    );

    const setLanguage = useCallback((next) => {
        if (!isSupportedLanguage(next)) return;

        setLanguageState(next);

        /* Mirror the choice onto the account so it is available online on
           other devices. Anonymous visitors simply keep localStorage. */
        if (getToken()) {
            persistLanguage(next).catch(() => {
                /* offline or endpoint unavailable: keep the local choice */
            });
        }
    }, []);

    const translate = useCallback(
        (text) => translateText(text, language, "rw"),
        [language]
    );

    const translateMany = useCallback(
        (texts) => translateBatch(texts, language, "rw"),
        [language]
    );

    const value = useMemo(
        () => ({
            language,
            setLanguage,
            translating: false,
            setTranslating: () => {},
            translationUnavailable: false,
            setTranslationUnavailable: () => {},
            translationUnavailableCode: null,
            t,
            translate,
            translateMany,
            translateCategory: (category) => translateCategory(category, language),
            LANGUAGES: TRANSLATE_LANGUAGES.reduce((acc, entry) => {
                acc[entry.code] = { name: entry.name, flag: entry.flag };
                return acc;
            }, {}),
            availableLanguages: TRANSLATE_LANGUAGES,
        }),
        [language, setLanguage, t, translate, translateMany]
    );

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
};

export default LanguageContext;
