import Carousel from '@/components/carousel';
import DetailModal, { type DetailItem } from '@/components/detail-modal';
import FavoriteButton from '@/components/favorite-button';
import FavoriteToggle from '@/components/favorite-toggle';
import ThemeToggle from '@/components/theme-toggle';
import UserMenu from '@/components/user-menu';
import { awardsFor } from '@/data/awards';
import type { Character, Director, Film } from '@/types/ghibli';
import { Head, Link, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Search, Shuffle, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Props = {
    films: Film[];
    directors: Director[];
    characters: Character[];
    favoriteKeys: string[];
    starredKeys: string[];
};

const fade = {
    initial: { opacity: 0, y: 40 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.1 },
    transition: { duration: 0.6 },
};

const decadeOf = (film: Film) => Math.floor(Number(film.release_date) / 10) * 10;

// Shared light/dark styles
const card = 'border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900 dark:shadow-none';
const outlineBtn = 'border border-slate-300 hover:bg-slate-100 dark:border-white/30 dark:hover:bg-white/10';
const chipOn = 'bg-emerald-500 text-white';
const chipOff = 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20';
const muted = 'text-sm text-slate-600 sm:text-base dark:text-slate-400';

// True when the screen matches a CSS media query (used to switch between the phone and desktop film layouts)
function useMediaQuery(query: string) {
    const [matches, setMatches] = useState(() => (typeof window === 'undefined' ? false : window.matchMedia(query).matches));

    useEffect(() => {
        const mql = window.matchMedia(query);
        const onChange = () => setMatches(mql.matches);
        onChange();
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, [query]);

    return matches;
}

function FilmCard({
    film,
    awards,
    saved,
    starred,
    onOpen,
}: {
    film: Film;
    awards: string[];
    saved: boolean;
    starred: boolean;
    onOpen: () => void;
}) {
    return (
        <article className={`w-full overflow-hidden rounded-xl ${card}`}>
            <button onClick={onOpen} aria-label={`Details for ${film.title}`} className="relative block h-28 w-full overflow-hidden text-left sm:h-44">
                <img
                    src={film.movie_banner || film.image || undefined}
                    alt={film.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                />
                <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white sm:px-2.5 sm:text-xs">
                    {decadeOf(film)}s
                </span>
            </button>
            <div className="p-3 sm:p-4">
                <h3 className="truncate text-sm font-semibold sm:text-base">{film.title}</h3>
                <p className="truncate text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                    {film.release_date} · {film.director}
                    {film.rt_score ? ` · 🍅 ${film.rt_score}%` : ''}
                </p>
                {awards.length > 0 && (
                    <p className="mt-1.5 flex items-start gap-1 text-[11px] text-amber-600 sm:mt-2 sm:text-xs dark:text-amber-400">
                        <Award className="mt-0.5 h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                        <span className="line-clamp-1 sm:line-clamp-2">{awards[0]}</span>
                    </p>
                )}
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 sm:mt-2 sm:text-sm dark:text-slate-300">{film.description}</p>
                <div className="mt-2.5 flex items-center justify-between gap-2 sm:mt-3">
                    <button onClick={onOpen} className={`rounded-full px-3 py-1 text-xs ${outlineBtn}`}>
                        Details
                    </button>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <FavoriteToggle type="film" id={film.id} title={film.title} imageUrl={film.image} starred={starred} />
                        <FavoriteButton type="film" id={film.id} title={film.title} imageUrl={film.image ?? ''} saved={saved} />
                    </div>
                </div>
            </div>
        </article>
    );
}

function DirectorCard({ director, active, onSelect }: { director: Director; active: boolean; onSelect: () => void }) {
    return (
        <button
            onClick={onSelect}
            aria-label={`Details for ${director.name}`}
            className={`flex w-[calc(33.333%-0.5rem)] flex-col items-center rounded-xl p-2 text-center transition sm:w-36 sm:p-3 ${
                active
                    ? 'border border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500 dark:border-emerald-400 dark:bg-emerald-500/20 dark:ring-emerald-400'
                    : `${card} hover:bg-slate-100 dark:hover:bg-slate-800`
            }`}
        >
            {director.image ? (
                <img
                    src={director.image}
                    alt={director.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 rounded-full object-cover object-top sm:h-24 sm:w-24"
                />
            ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo-900 to-emerald-900 text-xl font-bold text-white sm:h-24 sm:w-24 sm:text-2xl">
                    {director.name.charAt(0)}
                </div>
            )}
            <h3 className="mt-2 line-clamp-2 text-xs font-semibold sm:mt-3 sm:text-sm">{director.name}</h3>
            <p className="text-[10px] text-slate-500 sm:text-xs dark:text-slate-400">
                {director.film_count} film{director.film_count !== 1 ? 's' : ''}
            </p>
        </button>
    );
}

export default function Journey({ films, directors, characters, favoriteKeys, starredKeys }: Props) {
    const { auth } = usePage<{ auth: { user: { name: string } | null } }>().props;
    const saved = useMemo(() => new Set(favoriteKeys), [favoriteKeys]);
    const starred = useMemo(() => new Set(starredKeys), [starredKeys]);
    const isWide = useMediaQuery('(min-width: 640px)');

    const [query, setQuery] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [order, setOrder] = useState<'asc' | 'desc'>('asc');
    // 'all' | 'awards' | 'decade:2020' | 'year:2023' | 'director:Hayao Miyazaki'
    const [filter, setFilter] = useState('all');
    const [selected, setSelected] = useState<DetailItem | null>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const closeDetail = useCallback(() => setSelected(null), []);

    const q = query.trim().toLowerCase();
    const searching = q.length > 0;

    // Hero slideshow: banners of the 5 highest-rated films (films without a score are skipped)
    const heroFilms = useMemo(
        () =>
            films
                .filter((f) => f.movie_banner && f.rt_score)
                .sort((a, b) => Number(b.rt_score) - Number(a.rt_score))
                .slice(0, 5),
        [films],
    );
    const [heroIndex, setHeroIndex] = useState(0);

    useEffect(() => {
        if (heroFilms.length < 2) return;
        const timer = setInterval(() => setHeroIndex((i) => (i + 1) % heroFilms.length), 5000);
        return () => clearInterval(timer);
    }, [heroFilms.length]);

    useEffect(() => {
        if (searchOpen) searchRef.current?.focus();
    }, [searchOpen]);

    useEffect(() => {
        // The intro is hidden while searching, so results start at the top
        if (query.trim()) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [query]);

    const closeSearch = () => {
        setQuery('');
        setSearchOpen(false);
    };

    // Back to a clean main view (used by the "Ghibli Worlds" logo)
    const resetJourney = () => {
        setQuery('');
        setSearchOpen(false);
        setFilter('all');
        setOrder('asc');
        setSelected(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Films that have a character matching the search text
    const characterFilmIds = useMemo(
        () =>
            searching
                ? new Set(
                      characters.filter((c) => c.name.toLowerCase().includes(q) || (c.native_name ?? '').toLowerCase().includes(q)).map((c) => c.film_id),
                  )
                : new Set<string>(),
        [characters, q, searching],
    );

    // 1) Films matching the search text (title, director, year or a character name)
    const searchedFilms = useMemo(
        () =>
            searching
                ? films.filter(
                      (f) =>
                          [f.title, f.original_title, f.original_title_romanised, f.director, f.release_date].some((v) => (v ?? '').toLowerCase().includes(q)) ||
                          characterFilmIds.has(f.id),
                  )
                : films,
        [films, q, searching, characterFilmIds],
    );

    // 2) ...then narrowed by the filter chip / year / director, then sorted.
    //    While searching, the chips and sort buttons are hidden, so the filter is ignored
    //    and results stay oldest to recent.
    const visibleFilms = useMemo(() => {
        const active = searching ? 'all' : filter;
        const list = searchedFilms.filter((f) => {
            if (active === 'all') return true;
            if (active === 'awards') return awardsFor(f.title).length > 0;
            if (active.startsWith('decade:')) return decadeOf(f) === Number(active.slice(7));
            if (active.startsWith('year:')) return Number(f.release_date) === Number(active.slice(5));
            if (active.startsWith('director:')) return f.director === active.slice(9);
            return true;
        });
        return order === 'asc' || searching ? list : [...list].reverse();
    }, [searchedFilms, filter, order, searching]);

    // Desktop: 3 or fewer films sit side by side in one row, more films use two rows.
    // Phone: always one row you swipe through.
    // (each carousel slide is a column holding one or two film cards)
    const filmColumns = useMemo(() => {
        const perColumn = isWide && visibleFilms.length > 3 ? 2 : 1;
        const cols: Film[][] = [];
        for (let i = 0; i < visibleFilms.length; i += perColumn) cols.push(visibleFilms.slice(i, i + perColumn));
        return cols;
    }, [visibleFilms, isWide]);

    const decades = useMemo(() => [...new Set(films.map(decadeOf))].filter((d) => !Number.isNaN(d)).sort((a, b) => a - b), [films]);
    const activeDirector = filter.startsWith('director:') ? filter.slice(9) : null;

    // The decade being browsed (either a decade chip or one of its years is selected)
    const activeDecade = useMemo(() => {
        if (filter.startsWith('decade:')) return Number(filter.slice(7));
        if (filter.startsWith('year:')) return Math.floor(Number(filter.slice(5)) / 10) * 10;
        return null;
    }, [filter]);

    // Only years that actually have a film
    const yearsInDecade = useMemo(
        () =>
            activeDecade === null
                ? []
                : [...new Set(films.filter((f) => decadeOf(f) === activeDecade).map((f) => Number(f.release_date)))].sort((a, b) => a - b),
        [films, activeDecade],
    );

    const chips: { key: string; label: string }[] = [
        { key: 'all', label: 'All' },
        { key: 'awards', label: 'Award-winning' },
        ...decades.map((d) => ({ key: `decade:${d}`, label: `${d}s` })),
    ];

    const noResults = searching && searchedFilms.length === 0;

    // --- Popup helpers ---
    const filmItem = (film: Film, back?: DetailItem): DetailItem => ({
        kind: 'film',
        film,
        awards: awardsFor(film.title),
        characters: characters.filter((c) => c.film_id === film.id),
        back,
    });

    const openFilm = (film: Film) => setSelected(filmItem(film));
    // Opened from the director popup, so Back returns there
    const openFilmFromDirector = (film: Film) => setSelected((s) => filmItem(film, s ?? undefined));
    // Opened from the film popup, so Back returns to the film
    const openCharacter = (character: Character) => setSelected((s) => ({ kind: 'character', character, back: s ?? undefined }));
    const openDirector = (director: Director) =>
        setSelected({ kind: 'director', director, films: films.filter((f) => f.director === director.name) });
    const goBack = () => setSelected((s) => (s && s.kind !== 'director' ? (s.back ?? null) : s));

    const showDirectorFilms = (name: string) => {
        setFilter(`director:${name}`);
        setSelected(null);
        setTimeout(() => document.getElementById('films')?.scrollIntoView({ behavior: 'smooth' }), 80);
    };

    const surpriseMe = () => openFilm(films[Math.floor(Math.random() * films.length)]);

    return (
        <>
            <Head title="Ghibli Worlds" />
            {/* overflow-x-clip stops sideways scrolling without breaking the sticky header */}
            <div className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
                {/* Sticky header with compact search */}
                <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/80 px-4 py-2.5 backdrop-blur sm:px-6 sm:py-3 dark:border-white/10 dark:bg-slate-950/80">
                    <Link
                        href="/"
                        onClick={resetJourney}
                        className={`min-w-0 truncate text-sm font-bold tracking-wide transition hover:text-emerald-600 sm:text-base dark:hover:text-emerald-400 ${
                            searchOpen ? 'hidden sm:block' : ''
                        }`}
                    >
                        Ghibli Worlds
                    </Link>
                    <nav className={`flex shrink-0 items-center gap-2 text-sm sm:gap-4 ${searchOpen ? 'w-full justify-end sm:w-auto' : ''}`}>
                        {searchOpen ? (
                            <div className="relative min-w-0 flex-1 sm:flex-none">
                                <input
                                    ref={searchRef}
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Escape' && closeSearch()}
                                    placeholder="Search films or characters..."
                                    aria-label="Search films or characters"
                                    className="w-full rounded-full border border-slate-300 bg-white py-1.5 pr-8 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none sm:w-56 dark:border-white/20 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-400 [&::-webkit-search-cancel-button]:hidden"
                                />
                                <button
                                    onClick={closeSearch}
                                    aria-label="Close search"
                                    className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => setSearchOpen(true)}
                                aria-label="Search"
                                className="rounded-full bg-slate-200 p-2 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/20"
                            >
                                <Search className="h-4 w-4" />
                            </button>
                        )}

                        {/* On phones My Collection lives in the avatar menu */}
                        {auth?.user && (
                            <Link href="/favorites" className="hidden transition hover:text-emerald-600 sm:inline dark:hover:text-emerald-400">
                                My Collection
                            </Link>
                        )}
                        <UserMenu />
                        <ThemeToggle />
                    </nav>
                </header>

                {/* Intro with header image (hidden while searching). White text on a dark photo overlay in both themes. */}
                {!searching && (
                    <section className="relative flex min-h-[300px] items-center justify-center overflow-hidden text-white sm:min-h-[460px]">
                        <AnimatePresence>
                            {heroFilms.length > 0 && (
                                <motion.img
                                    key={heroFilms[heroIndex].id}
                                    src={heroFilms[heroIndex].movie_banner ?? undefined}
                                    alt=""
                                    initial={{ opacity: 0, scale: 1.05 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 1.2 }}
                                    className="absolute inset-0 h-full w-full object-cover"
                                />
                            )}
                        </AnimatePresence>
                        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 to-slate-950/55" />
                        {/* fades the banner into the page color */}
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-slate-50 sm:h-24 dark:to-slate-950" />

                        <motion.div {...fade} className="relative z-10 mx-auto max-w-3xl px-5 py-10 text-center sm:px-6 sm:py-24">
                            <h1 className="text-2xl font-bold drop-shadow-lg sm:text-5xl">A Journey Through Ghibli Worlds</h1>
                            <p className="mt-3 text-sm text-slate-200 drop-shadow sm:mt-6 sm:text-lg">
                                For decades, one studio has filled our screens with spirits, flying castles, and quiet forests. Travel through its films, see
                                which ones the world honored, and meet the characters who bring them to life. Save your favorites and write your own notes
                                along the way.
                            </p>
                            {heroFilms.length > 0 && <p className="mt-3 hidden text-xs text-slate-300 sm:mt-4 sm:block">Featured: {heroFilms[heroIndex].title}</p>}
                            <button
                                onClick={surpriseMe}
                                className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 sm:mt-6 sm:px-5"
                            >
                                <Shuffle className="h-4 w-4" />
                                Surprise me
                            </button>
                        </motion.div>
                    </section>
                )}

                <div id="results" className="scroll-mt-16">
                    {/* No results at all */}
                    {noResults && (
                        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
                            <p className="text-base text-slate-600 sm:text-lg dark:text-slate-300">No films or characters match “{query}”.</p>
                            <button
                                onClick={closeSearch}
                                className="mt-4 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
                            >
                                Show everything
                            </button>
                        </div>
                    )}

                    {/* The Films: filter chips + sortable carousel */}
                    {searchedFilms.length > 0 && (
                        <motion.section {...fade} id="films" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-6 sm:px-6 sm:py-12">
                            <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
                                <div>
                                    {!searching && <h2 className="text-xl font-semibold sm:text-3xl">The Films</h2>}
                                    <p className={`mt-1 ${muted}`}>
                                        {searching
                                            ? `${visibleFilms.length} result${visibleFilms.length !== 1 ? 's' : ''} for “${query}”`
                                            : 'Browse the studio’s story, film by film.'}
                                    </p>
                                </div>
                                {!searching && (
                                    <div className="inline-flex rounded-full bg-slate-200 p-1 text-[11px] sm:text-xs dark:bg-white/10">
                                        {(['asc', 'desc'] as const).map((o) => (
                                            <button
                                                key={o}
                                                onClick={() => setOrder(o)}
                                                aria-pressed={order === o}
                                                className={`rounded-full px-2.5 py-1 font-medium transition sm:px-3 sm:py-1.5 ${
                                                    order === o
                                                        ? 'bg-emerald-500 text-white'
                                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                                                }`}
                                            >
                                                {o === 'asc' ? 'Oldest → Recent' : 'Recent → Oldest'}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {!searching && (
                                <>
                                    <div className="mt-4 flex flex-wrap gap-1.5 sm:mt-5 sm:gap-2">
                                        {chips.map((chip) => {
                                            const isDecade = chip.key.startsWith('decade:');
                                            const active = filter === chip.key || (isDecade && activeDecade === Number(chip.key.slice(7)));

                                            return (
                                                <button
                                                    key={chip.key}
                                                    onClick={() => setFilter(chip.key)}
                                                    aria-pressed={active}
                                                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition sm:px-3.5 sm:py-1.5 sm:text-xs ${active ? chipOn : chipOff}`}
                                                >
                                                    {chip.key === 'awards' && <Award className="mr-1 inline h-3 w-3 align-[-1px]" />}
                                                    {chip.label}
                                                </button>
                                            );
                                        })}
                                        {activeDirector && (
                                            <button
                                                onClick={() => setFilter('all')}
                                                aria-label={`Clear director filter ${activeDirector}`}
                                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-medium text-white sm:px-3.5 sm:py-1.5 sm:text-xs"
                                            >
                                                Director: {activeDirector}
                                                <X className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>

                                    {/* Specific years of the selected decade */}
                                    {activeDecade !== null && (
                                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-l-2 border-emerald-500/50 pl-3 sm:mt-3 sm:gap-2">
                                            <button
                                                onClick={() => setFilter(`decade:${activeDecade}`)}
                                                aria-pressed={filter === `decade:${activeDecade}`}
                                                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
                                                    filter === `decade:${activeDecade}` ? chipOn : chipOff
                                                }`}
                                            >
                                                All {activeDecade}s
                                            </button>
                                            {yearsInDecade.map((y) => (
                                                <button
                                                    key={y}
                                                    onClick={() => setFilter(`year:${y}`)}
                                                    aria-pressed={filter === `year:${y}`}
                                                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
                                                        filter === `year:${y}` ? chipOn : chipOff
                                                    }`}
                                                >
                                                    {y}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}

                            <div className="mt-4 sm:mt-6">
                                {visibleFilms.length === 0 ? (
                                    <div className="py-12 text-center">
                                        <p className="text-slate-600 dark:text-slate-300">No films match this filter.</p>
                                        <button
                                            onClick={() => setFilter('all')}
                                            className="mt-4 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
                                        >
                                            Show all films
                                        </button>
                                    </div>
                                ) : (
                                    <Carousel key={`${order}-${query}-${filter}-${isWide}`} label="Films">
                                        {filmColumns.map((column) => (
                                            <div key={column[0].id} className="flex w-[78%] shrink-0 snap-start flex-col gap-4 sm:w-80">
                                                {column.map((film) => (
                                                    <FilmCard
                                                        key={film.id}
                                                        film={film}
                                                        awards={awardsFor(film.title)}
                                                        saved={saved.has(`film:${film.id}`)}
                                                        starred={starred.has(`film:${film.id}`)}
                                                        onOpen={() => openFilm(film)}
                                                    />
                                                ))}
                                            </div>
                                        ))}
                                    </Carousel>
                                )}
                            </div>
                        </motion.section>
                    )}

                    {/* The Directors (hidden while searching) */}
                    {!searching && directors.length > 0 && (
                        <motion.section {...fade} className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-12">
                            <h2 className="text-xl font-semibold sm:text-3xl">The Directors</h2>
                            <p className={`mt-1 ${muted}`}>The filmmakers behind the studio. Pick one to read about them and see their films.</p>
                            <div className="mt-4 flex flex-wrap gap-3 sm:mt-6 sm:gap-4">
                                {directors.map((d) => (
                                    <DirectorCard key={d.name} director={d} active={activeDirector === d.name} onSelect={() => openDirector(d)} />
                                ))}
                            </div>
                        </motion.section>
                    )}
                </div>

                <footer className="px-6 pb-16 text-center text-xs text-slate-500 sm:pb-24">
                    Film data from the Ghibli API. Additional films from Wikidata, with descriptions and images from Wikipedia.
                </footer>
            </div>

            <DetailModal
                item={selected}
                savedKeys={saved}
                onClose={closeDetail}
                onBack={goBack}
                onOpenCharacter={openCharacter}
                onOpenFilm={openFilmFromDirector}
                onShowDirectorFilms={showDirectorFilms}
            />
        </>
    );
}