import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';

/**
 * Chrome paints autofilled fields light blue but keeps the page's text colour,
 * which is white on the dark auth pages (so the text becomes invisible).
 * This keeps autofilled fields dark with white text.
 */
export const autofillFix =
    '[&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#0f172a] [&:-webkit-autofill]:[-webkit-text-fill-color:#ffffff] [&:-webkit-autofill]:caret-white';

/**
 * Explicit colours for the dark auth pages, so the fields don't depend on the theme
 * (they were rendering white, with white text, so typing was invisible).
 */
export const authInput = cn(
    autofillFix,
    'border-white/15 bg-slate-950/60 text-white placeholder:text-slate-500 dark:bg-slate-950/60',
    'focus-visible:border-emerald-400 focus-visible:ring-emerald-400/30',
);

/** Same autofill fix, but following the light / dark theme (used inside Settings). */
const themedAutofill =
    '[&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff] [&:-webkit-autofill]:[-webkit-text-fill-color:#0f172a] ' +
    'dark:[&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#0f172a] dark:[&:-webkit-autofill]:[-webkit-text-fill-color:#ffffff]';

/** Light in light mode, dark in dark mode. */
export const themedInput = cn(
    themedAutofill,
    'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30',
    'dark:border-white/15 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500 dark:focus-visible:border-emerald-400',
);

type Props = Omit<ComponentProps<typeof Input>, 'type'> & {
    /** 'auth' = always dark (login, register, reset). 'themed' = follows light / dark (settings). */
    variant?: 'auth' | 'themed';
};

/** Password field with a show / hide button. */
export default function PasswordInput({ className, variant = 'auth', ...props }: Props) {
    const [visible, setVisible] = useState(false);
    const themed = variant === 'themed';

    return (
        <div className="relative">
            <Input type={visible ? 'text' : 'password'} className={cn('pr-10', themed ? themedInput : authInput, className)} {...props} />
            <button
                type="button"
                tabIndex={-1}
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
                className={cn(
                    'absolute top-1/2 right-2.5 -translate-y-1/2 transition',
                    themed ? 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white' : 'text-slate-400 hover:text-white',
                )}
            >
                {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
        </div>
    );
}