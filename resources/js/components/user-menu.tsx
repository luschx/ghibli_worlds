import { Link, usePage } from '@inertiajs/react';
import { Heart, LogOut, Settings } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import UserAvatar from './user-avatar';

type AuthUser = { name: string; email: string; avatar_url: string | null } | null;

const itemClass = 'flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition hover:bg-slate-100 dark:hover:bg-white/10';

/** Profile avatar with a pop-out menu (collection, settings, log out), or Log in / Register. */
export default function UserMenu() {
    const { auth } = usePage<{ auth: { user: AuthUser } }>().props;
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const user = auth?.user;

    if (!user) {
        return (
            <>
                <Link href="/login" className="transition hover:text-emerald-600 dark:hover:text-emerald-400">
                    Log in
                </Link>
                <Link href="/register" className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-600">
                    Register
                </Link>
            </>
        );
    }

    const close = () => setOpen(false);

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="Account menu"
                className="rounded-full ring-offset-2 ring-offset-white transition hover:ring-2 hover:ring-emerald-400 dark:ring-offset-slate-950"
            >
                <UserAvatar name={user.name} src={user.avatar_url} className="h-8 w-8 text-sm" />
            </button>

            {open && (
                <div
                    role="menu"
                    className="absolute right-0 z-50 mt-4 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-white/10 dark:bg-slate-900 dark:text-white"
                >
                    <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/10">
                        <UserAvatar name={user.name} src={user.avatar_url} className="h-9 w-9" />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{user.name}</p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                        </div>
                    </div>

                    <Link href="/favorites" role="menuitem" onClick={close} className={itemClass}>
                        <Heart className="h-4 w-4" />
                        My Collection
                    </Link>

                    <Link href="/settings/profile" role="menuitem" onClick={close} className={itemClass}>
                        <Settings className="h-4 w-4" />
                        Settings
                    </Link>

                    <div className="border-t border-slate-200 dark:border-white/10">
                        <Link href="/logout" method="post" as="button" role="menuitem" className={itemClass}>
                            <LogOut className="h-4 w-4" />
                            Log out
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}