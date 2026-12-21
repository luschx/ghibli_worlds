import GhibliLayout from '@/layouts/ghibli-layout';
import { Link, usePage } from '@inertiajs/react';
import { KeyRound, Palette, User } from 'lucide-react';
import type { PropsWithChildren } from 'react';

const tabs = [
    { href: '/settings/profile', label: 'Profile', icon: User },
    { href: '/settings/password', label: 'Password', icon: KeyRound },
    { href: '/settings/appearance', label: 'Appearance', icon: Palette },
];

type Props = PropsWithChildren<{ title: string; description: string }>;

/** Page frame shared by Profile, Password and Appearance: header, tab list and a card for the form. */
export default function SettingsShell({ title, description, children }: Props) {
    const { url } = usePage();
    const path = url.split('?')[0];

    return (
        <GhibliLayout fullWidth>
            <h1 className="text-3xl font-semibold">Settings</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">Manage your profile and your account.</p>

            <div className="mt-8 flex flex-col gap-6 md:flex-row md:gap-10">
                <nav aria-label="Settings" className="flex shrink-0 gap-1 overflow-x-auto md:w-52 md:flex-col">
                    {tabs.map(({ href, label, icon: Icon }) => {
                        const active = path === href;

                        return (
                            <Link
                                key={href}
                                href={href}
                                aria-current={active ? 'page' : undefined}
                                className={`inline-flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition ${
                                    active
                                        ? 'bg-slate-200 font-medium text-emerald-700 dark:bg-white/10 dark:text-emerald-400'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                                }`}
                            >
                                <Icon className="h-4 w-4" />
                                {label}
                            </Link>
                        );
                    })}
                </nav>

                <section className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm sm:p-8 dark:border-white/10 dark:bg-slate-900/80 dark:text-white dark:shadow-none">
                    <h2 className="text-xl font-semibold">{title}</h2>
                    <p className="mt-1 mb-6 text-sm text-slate-500 dark:text-slate-400">{description}</p>
                    {children}
                </section>
            </div>
        </GhibliLayout>
    );
}