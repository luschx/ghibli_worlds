import { Link } from '@inertiajs/react';
import { motion } from 'framer-motion';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
    /** Where the link under the card goes. Defaults to the journey. */
    backHref?: string;
    backLabel?: string;
}

/**
 * Shared by login, register and the password pages.
 * Follows the light / dark setting (dark is the default).
 */
export default function AuthSimpleLayout({ children, title, description, backHref, backLabel }: AuthLayoutProps) {
    return (
        <div className="auth-page relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-slate-50 p-6 text-slate-900 md:p-10 dark:bg-slate-950 dark:text-white">
            {/* Chrome paints autofilled fields light blue: keep them matching the theme */}
            <style>{`
                .auth-page input:-webkit-autofill,
                .auth-page input:-webkit-autofill:hover,
                .auth-page input:-webkit-autofill:focus,
                .auth-page input:-webkit-autofill:active {
                    -webkit-text-fill-color: #0f172a !important;
                    caret-color: #0f172a;
                    box-shadow: 0 0 0 1000px #ffffff inset !important;
                    transition: background-color 600000s 0s;
                }
                .dark .auth-page input:-webkit-autofill,
                .dark .auth-page input:-webkit-autofill:hover,
                .dark .auth-page input:-webkit-autofill:focus,
                .dark .auth-page input:-webkit-autofill:active {
                    -webkit-text-fill-color: #ffffff !important;
                    caret-color: #ffffff;
                    box-shadow: 0 0 0 1000px #0f172a inset !important;
                }
            `}</style>

            {/* Soft glows in the journey's colours */}
            <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 h-[28rem] w-[28rem] rounded-full bg-emerald-500/15 blur-3xl dark:bg-emerald-500/20" />
            <div aria-hidden className="pointer-events-none absolute -right-40 -bottom-40 h-[28rem] w-[28rem] rounded-full bg-indigo-500/15 blur-3xl dark:bg-indigo-500/25" />

            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 w-full max-w-sm"
            >
                <div className="mb-8 text-center">
                    <Link href={route('home')} className="text-2xl font-bold tracking-wide transition hover:text-emerald-600 dark:hover:text-emerald-400">
                        Ghibli Worlds
                    </Link>
                    <p className="mt-1 text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400">A journey through the studio's films</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-xl backdrop-blur sm:p-8 dark:border-white/10 dark:bg-slate-900/80 dark:shadow-2xl">
                    <div className="mb-6 space-y-2 text-center">
                        <h1 className="text-xl font-semibold">{title}</h1>
                        <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>
                    </div>
                    {children}
                </div>

                <p className="mt-6 text-center text-xs text-slate-500">
                    <Link href={backHref ?? route('home')} className="transition hover:text-emerald-600 dark:hover:text-emerald-400">
                        ← {backLabel ?? 'Back to the journey'}
                    </Link>
                </p>
            </motion.div>
        </div>
    );
}