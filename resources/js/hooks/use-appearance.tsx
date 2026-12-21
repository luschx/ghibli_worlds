import { useState } from 'react';

export type Appearance = 'light' | 'dark';

// New key on purpose: older saved values (like "light" or "system" from the previous toggle) are ignored.
const STORAGE_KEY = 'ghibli-theme';

// Dark is the default. Light is used only when it was explicitly chosen.
const readSaved = (): Appearance => {
    if (typeof window === 'undefined') return 'dark';

    try {
        return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
        return 'dark';
    }
};

const applyTheme = (appearance: Appearance) => {
    document.documentElement.classList.toggle('dark', appearance === 'dark');
    document.documentElement.style.colorScheme = appearance;
};

export function initializeTheme() {
    applyTheme(readSaved());
}

export function useAppearance() {
    const [appearance, setAppearance] = useState<Appearance>(readSaved);

    const updateAppearance = (mode: Appearance) => {
        setAppearance(mode);
        try {
            localStorage.setItem(STORAGE_KEY, mode);
        } catch {
            // storage unavailable: the theme still applies for this visit
        }
        applyTheme(mode);
    };

    return { appearance, updateAppearance };
}