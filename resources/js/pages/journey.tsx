import FavoriteButton from '@/components/favorite-button';
import { Head, Link, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';

type Film = {
    id: string;
    title: string;
    original_title: string;
    image: string;
    movie_banner: string;
    description: string;
    director: string;
    release_date: string;
    rt_score: string;
};
type Person = { id: string; name: string; gender: string; age: string; eye_color: string; hair_color: string };
type Place = { id: string; name: string; climate: string; terrain: string };
type Paginated<T> = { data: T[]; current_page: number; last_page: number; prev_page_url: string | null; next_page_url: string | null };

type Props = {
    eras: Record<string, Film[]>;
    people: Paginated<Person>;
    locations: Paginated<Place>;
    favoriteKeys: string[];
};

const fade = {
    initial: { opacity: 0, y: 40 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.6 },
};

function Pager({ page, only }: { page: Paginated<unknown>; only: string }) {
    return (
        <div className="mt-6 flex items-center justify-center gap-4 text-sm">
            {page.prev_page_url ? (
                <Link href={page.prev_page_url} only={[only]} preserveScroll preserveState className="rounded bg-white/10 px-3 py-1 hover:bg-white/20">
                    ← Prev
                </Link>
            ) : (
                <span className="opacity-40">← Prev</span>
            )}
            <span>
                Page {page.current_page} of {page.last_page}
            </span>
            {page.next_page_url ? (
                <Link href={page.next_page_url} only={[only]} preserveScroll preserveState className="rounded bg-white/10 px-3 py-1 hover:bg-white/20">
                    Next →
                </Link>
            ) : (
                <span className="opacity-40">Next →</span>
            )}
        </div>
    );
}

export default function Journey({ eras, people, locations, favoriteKeys }: Props) {
    const { auth } = usePage<{ auth: { user: unknown } }>().props;
    const saved = new Set(favoriteKeys);

    return (
        <>
            <Head title="Ghibli Worlds" />
            <div className="min-h-screen bg-slate-950 text-white">
                <header className="flex items-center justify-between px-6 py-4">
                    <span className="font-bold tracking-wide">Ghibli Worlds</span>
                    <nav className="flex gap-4 text-sm">
                        {auth?.user ? (
                            <>
                                <Link href="/favorites">My Collection</Link>
                                <Link href="/dashboard">Dashboard</Link>
                            </>
                        ) : (
                            <>
                                <Link href="/login">Log in</Link>
                                <Link href="/register">Register</Link>
                            </>
                        )}
                    </nav>
                </header>

                {/* Chapter 1: Intro */}
                <motion.section {...fade} className="mx-auto max-w-3xl px-6 py-24 text-center">
                    <h1 className="text-5xl font-bold">A Journey Through Ghibli Worlds</h1>
                    <p className="mt-6 text-lg text-slate-300">
                        For decades, one studio has filled our screens with spirits, flying castles, and quiet forests. Travel through its films by decade, meet the
                        people who live in them, and visit the places they call home. Save your favorites and write your own notes along the way.
                    </p>
                </motion.section>

                {/* Chapter 2: Films by era */}
                {Object.entries(eras).map(([era, films]) => (
                    <motion.section key={era} {...fade} className="mx-auto max-w-6xl px-6 py-12">
                        <h2 className="text-3xl font-semibold">The {era}</h2>
                        <p className="mt-1 text-slate-400" title="Films grouped by release decade">
                            {films.length} film{films.length > 1 ? 's' : ''} released this decade
                        </p>
                        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {films.map((film) => (
                                <article key={film.id} className="overflow-hidden rounded-xl bg-slate-900">
                                    <img src={film.movie_banner || film.image} alt={film.title} loading="lazy" className="h-44 w-full object-cover" />
                                    <div className="p-4">
                                        <h3 className="font-semibold">{film.title}</h3>
                                        <p className="text-xs text-slate-400">
                                            {film.original_title} · {film.release_date} · {film.director}
                                        </p>
                                        <p className="mt-2 line-clamp-3 text-sm text-slate-300">{film.description}</p>
                                        <div className="mt-3 flex items-center justify-between">
                                            <span className="text-xs">🍅 {film.rt_score}%</span>
                                            <FavoriteButton type="film" id={film.id} title={film.title} imageUrl={film.image} saved={saved.has(`film:${film.id}`)} />
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </motion.section>
                ))}

                {/* Chapter 3: People */}
                <motion.section {...fade} className="mx-auto max-w-6xl px-6 py-12">
                    <h2 className="text-3xl font-semibold">The People</h2>
                    <p className="mt-1 text-slate-400">The characters who bring each story to life.</p>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {people.data.map((p) => (
                            <article key={p.id} className="rounded-xl bg-gradient-to-br from-indigo-900 to-slate-900 p-4">
                                <h3 className="font-semibold">{p.name}</h3>
                                <p className="text-xs text-slate-300">
                                    {p.gender} · Age {p.age} · {p.eye_color} eyes · {p.hair_color} hair
                                </p>
                                <div className="mt-3">
                                    <FavoriteButton type="person" id={p.id} title={p.name} saved={saved.has(`person:${p.id}`)} />
                                </div>
                            </article>
                        ))}
                    </div>
                    <Pager page={people} only="people" />
                </motion.section>

                {/* Chapter 4: Places */}
                <motion.section {...fade} className="mx-auto max-w-6xl px-6 py-12 pb-24">
                    <h2 className="text-3xl font-semibold">The Places</h2>
                    <p className="mt-1 text-slate-400">Worlds worth visiting.</p>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {locations.data.map((l) => (
                            <article key={l.id} className="rounded-xl bg-gradient-to-br from-emerald-900 to-slate-900 p-4">
                                <h3 className="font-semibold">{l.name}</h3>
                                <p className="text-xs text-slate-300">
                                    {l.climate} · {l.terrain}
                                </p>
                                <div className="mt-3">
                                    <FavoriteButton type="location" id={l.id} title={l.name} saved={saved.has(`location:${l.id}`)} />
                                </div>
                            </article>
                        ))}
                    </div>
                    <Pager page={locations} only="locations" />
                </motion.section>
            </div>
        </>
    );
}