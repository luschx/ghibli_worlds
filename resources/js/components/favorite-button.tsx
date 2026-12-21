import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { createPortal } from 'react-dom';

type Props = {
    type: 'film' | 'person' | 'location' | 'character';
    id: string;
    title: string;
    imageUrl?: string | null;
    saved: boolean;
};

export default function FavoriteButton({ type, id, title, imageUrl, saved }: Props) {
    const { auth } = usePage<{ auth: { user: unknown } }>().props;
    const [showPrompt, setShowPrompt] = useState(false);

    const save = () => {
        if (!auth?.user) {
            setShowPrompt(true);
            return;
        }
        router.post(
            '/favorites',
            { resource_type: type, resource_id: id, title, image_url: imageUrl ?? null },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <button
                onClick={save}
                disabled={saved}
                className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-600 disabled:bg-slate-400"
            >
                {saved ? 'Saved ✓' : '♥ Save'}
            </button>

            {showPrompt &&
                createPortal(
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setShowPrompt(false)}>
                        <div
                            className="w-full max-w-sm rounded-xl bg-white p-6 text-center text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h3 className="text-lg font-semibold">Save to your collection</h3>
                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Log in or create an account to save “{title}”.</p>
                            <div className="mt-5 flex justify-center gap-3">
                                <Link href="/login" className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600">
                                    Log in
                                </Link>
                                <Link
                                    href="/register"
                                    className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 dark:border-white/30 dark:hover:bg-white/10"
                                >
                                    Register
                                </Link>
                            </div>
                            <button
                                onClick={() => setShowPrompt(false)}
                                className="mt-4 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                            >
                                Maybe later
                            </button>
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
}