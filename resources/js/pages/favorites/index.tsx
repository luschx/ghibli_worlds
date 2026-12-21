import FavoriteToggle from '@/components/favorite-toggle';
import GhibliLayout from '@/layouts/ghibli-layout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, Bookmark, Check, Heart, LoaderCircle, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';

type Favorite = {
    id: number;
    resource_type: string;
    resource_id: string;
    title: string;
    image_url: string | null;
    note: string | null;
    rating: number | null;
    is_saved: boolean;
    is_favorite: boolean;
    available: boolean;
};

const NOTE_LIMIT = 500;

const surface = 'border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900 dark:shadow-none';

/** Your private 1-5 rating. Click a star to rate; click the same star again to clear it. */
function MyRating({ fav }: { fav: Favorite }) {
    const [hover, setHover] = useState<number | null>(null);
    const shown = hover ?? fav.rating ?? 0;

    const rate = (value: number) =>
        router.patch(`/favorites/${fav.id}/rating`, { rating: fav.rating === value ? null : value }, { preserveScroll: true });

    return (
        <div className="mt-2 flex items-center justify-between gap-1 sm:mt-3 sm:gap-2">
            <div role="group" aria-label={`My rating for ${fav.title}`} className="flex items-center sm:gap-0.5" onMouseLeave={() => setHover(null)}>
                {[1, 2, 3, 4, 5].map((n) => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => rate(n)}
                        onMouseEnter={() => setHover(n)}
                        aria-label={fav.rating === n ? `Clear rating (${n} out of 5)` : `Rate ${n} out of 5`}
                        aria-pressed={fav.rating === n}
                        className="rounded p-px transition hover:scale-110 sm:p-0.5"
                    >
                        <Star className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${n <= shown ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'}`} />
                    </button>
                ))}
            </div>
            <span className="text-[10px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                <span className="hidden sm:inline">{fav.rating ? `My rating: ${fav.rating}/5` : 'Not rated yet'}</span>
                <span className="sm:hidden">{fav.rating ? `${fav.rating}/5` : ''}</span>
            </span>
        </div>
    );
}

function Card({ fav }: { fav: Favorite }) {
    const { data, setData, patch, processing, errors, isDirty, recentlySuccessful, setDefaults } = useForm({ note: fav.note ?? '' });

    const saveNote = () =>
        patch(`/favorites/${fav.id}`, {
            preserveScroll: true,
            // The saved text becomes the new starting point, so the button turns gray again
            onSuccess: () => setDefaults(),
        });

    // A favorited item that is also saved gets a "Saved" badge (everything in the Saved section is saved anyway)
    const showSavedBadge = fav.is_favorite && fav.is_saved;

    return (
        <article className={`overflow-hidden rounded-xl ${surface}`}>
            <div className="relative">
                {fav.image_url ? (
                    <img src={fav.image_url} alt={fav.title} loading="lazy" referrerPolicy="no-referrer" className="h-20 w-full object-cover sm:h-28" />
                ) : (
                    <div className="flex h-20 w-full items-center justify-center bg-gradient-to-br from-indigo-900 to-emerald-900 text-2xl font-bold text-white sm:h-28 sm:text-3xl">
                        {fav.title.charAt(0)}
                    </div>
                )}

                {showSavedBadge && (
                    <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow sm:top-2 sm:left-2 sm:px-2.5 sm:py-1 sm:text-[11px]">
                        <Bookmark className="h-3 w-3 fill-current" />
                        Saved
                    </span>
                )}

                <div className="absolute top-1.5 right-1.5 rounded-full bg-white/80 backdrop-blur sm:top-2 sm:right-2 dark:bg-slate-950/70">
                    <FavoriteToggle type={fav.resource_type} id={fav.resource_id} title={fav.title} imageUrl={fav.image_url} starred={fav.is_favorite} />
                </div>
            </div>

            <div className="p-2.5 sm:p-3">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-xs font-semibold sm:text-sm">{fav.title}</h3>
                    <span className="hidden shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700 capitalize sm:inline dark:bg-black/40 dark:text-white">
                        {fav.resource_type}
                    </span>
                </div>

                {!fav.available && (
                    <p className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-amber-600 sm:text-[11px] dark:text-amber-400">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        No longer available from the API
                    </p>
                )}

                <MyRating fav={fav} />

                <textarea
                    value={data.note}
                    onChange={(e) => setData('note', e.target.value)}
                    placeholder="Write your note..."
                    aria-label={`Note for ${fav.title}`}
                    maxLength={NOTE_LIMIT}
                    rows={2}
                    className="mt-2 w-full resize-none rounded-lg border border-slate-300 bg-white p-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none sm:p-2 dark:border-white/15 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-400"
                />
                <div className="flex items-center justify-between text-[10px]">
                    <span className="text-red-600 dark:text-red-400">{errors.note}</span>
                    <span className="text-slate-500 dark:text-slate-400">
                        {data.note.length}/{NOTE_LIMIT}
                    </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-1.5 sm:mt-1.5 sm:gap-2">
                    <button
                        disabled={processing || !isDirty}
                        onClick={saveNote}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-white transition enabled:hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 sm:px-3 sm:text-xs dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
                    >
                        {processing && <LoaderCircle className="h-3 w-3 animate-spin" />}
                        {processing ? 'Saving...' : 'Save note'}
                    </button>
                    <button
                        onClick={() => confirm(`Remove "${fav.title}" from your collection?`) && router.delete(`/favorites/${fav.id}`, { preserveScroll: true })}
                        aria-label={`Remove ${fav.title}`}
                        title="Remove"
                        className="inline-flex items-center gap-1 rounded-full border border-slate-300 p-1.5 text-xs transition hover:bg-red-50 hover:text-red-600 sm:px-2.5 sm:py-1 dark:border-white/30 dark:hover:bg-red-500/20 dark:hover:text-red-300"
                    >
                        <Trash2 className="h-3 w-3" />
                        <span className="hidden sm:inline">Remove</span>
                    </button>
                    {recentlySuccessful && (
                        <span role="status" className="inline-flex items-center gap-1 text-[10px] text-emerald-600 sm:text-[11px] dark:text-emerald-400">
                            <Check className="h-3 w-3" />
                            Note saved
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
}

function Section({ title, icon, count, empty, items }: { title: string; icon: React.ReactNode; count: number; empty: string; items: Favorite[] }) {
    return (
        <section className="mt-6 sm:mt-8">
            <h2 className="flex items-center gap-2 text-lg font-semibold sm:text-xl">
                {icon}
                {title}
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">{count}</span>
            </h2>

            {items.length === 0 ? (
                <p className={`mt-3 rounded-xl px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400 ${surface}`}>{empty}</p>
            ) : (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] sm:gap-4">
                    {items.map((f) => (
                        <Card key={f.id} fav={f} />
                    ))}
                </div>
            )}
        </section>
    );
}

export default function FavoritesIndex({ favorites }: { favorites: Favorite[] }) {
    // Favorites: everything starred (saved or not). Saved: saved items that are not starred.
    const starred = favorites.filter((f) => f.is_favorite);
    const saved = favorites.filter((f) => f.is_saved && !f.is_favorite);

    return (
        <GhibliLayout fullWidth>
            <Head title="My Collection" />

            <h1 className="text-2xl font-semibold sm:text-3xl">My Collection</h1>

            {favorites.length === 0 ? (
                <div className={`mt-8 rounded-xl px-6 py-12 text-center sm:mt-10 sm:py-16 ${surface}`}>
                    <Heart className="mx-auto h-8 w-8 text-emerald-500 dark:text-emerald-400" />
                    <p className="mt-4 text-slate-600 dark:text-slate-300">Nothing saved yet.</p>
                    <Link href="/" className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-600">
                        Explore the journey
                    </Link>
                </div>
            ) : (
                <>
                    <Section
                        title="Favorites"
                        icon={<Star className="h-5 w-5 fill-amber-400 text-amber-400" />}
                        count={starred.length}
                        items={starred}
                        empty="No favorites yet. Tap the star on a card to add one."
                    />
                    <Section
                        title="Saved"
                        icon={<Heart className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />}
                        count={saved.length}
                        items={saved}
                        empty="Nothing else saved. Items you save and don't star appear here."
                    />
                </>
            )}
        </GhibliLayout>
    );
}