import UserMenu from '@/components/user-menu';
import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { PropsWithChildren } from 'react';

type Props = PropsWithChildren<{
    /** Use the whole page width (My Collection). Otherwise the page is centred and capped at max-w-6xl (settings). */
    fullWidth?: boolean;
}>;

/**
 * The journey's look (slate with emerald accents, sticky header) for My Collection and settings.
 * Light by default in light mode, dark slate in dark mode.
 * The header and the page always share the same width and side padding, so everything lines up.
 */
export default function GhibliLayout({ children, fullWidth = false }: Props) {
    const { url } = usePage();
    const onCollection = url.split('?')[0] === '/favorites';
    const width = fullWidth ? '' : 'mx-auto max-w-6xl';

    return (
        <div className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-slate-950/80">
                <div className={`${width} flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3`}>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-emerald-600 dark:text-slate-300 dark:hover:text-emerald-400"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span className="sm:hidden">Back</span>
                        <span className="hidden sm:inline">Back to the journey</span>
                    </Link>
                    <nav className="flex items-center gap-3 text-sm sm:gap-4">
                        <Link
                            href="/favorites"
                            className={`transition hover:text-emerald-600 dark:hover:text-emerald-400 ${
                                onCollection ? 'text-emerald-600 dark:text-emerald-400' : ''
                            }`}
                        >
                            My Collection
                        </Link>
                        <UserMenu />
                    </nav>
                </div>
            </header>

            <main className={`${width} px-4 py-6 sm:px-6 sm:py-8`}>{children}</main>
        </div>
    );
}