import type { Character, Director, Film } from '@/types/ghibli';
import { motion } from 'framer-motion';
import { ArrowLeft, ExternalLink, X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import FavoriteButton from './favorite-button';

export type DetailItem =
    | { kind: 'film'; film: Film; awards: string[]; characters: Character[]; back?: DetailItem }
    | { kind: 'character'; character: Character; back?: DetailItem }
    | { kind: 'director'; director: Director; films: Film[] };

function Row({ label, value }: { label: string; value?: ReactNode }) {
    if (value === null || value === undefined || value === '') return null;
    return (
        <div className="flex justify-between gap-4 border-b border-slate-200 py-1.5 text-sm dark:border-white/10">
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="text-right">{value}</dd>
        </div>
    );
}

type Actions = {
    onOpenCharacter: (character: Character) => void;
    onOpenFilm: (film: Film) => void;
    onShowDirectorFilms: (name: string) => void;
};

function buildView(item: DetailItem, savedKeys: Set<string>, actions: Actions) {
    if (item.kind === 'film') {
        const f = item.film;
        const awards = item.awards;
        return {
            title: f.title,
            subtitle: [f.original_title, f.original_title_romanised].filter(Boolean).join(' · '),
            image: (awards.length > 0 && f.award_photo) || f.movie_banner || f.image,
            imageClass: 'h-52 object-cover object-top',
            body: (
                <>
                    <dl>
                        <Row label="Released" value={f.release_date} />
                        <Row label="Director" value={f.director} />
                        <Row label="Producer" value={f.producer} />
                        <Row label="Running time" value={f.running_time ? `${f.running_time} min` : null} />
                        <Row label="Rotten Tomatoes" value={f.rt_score ? `${f.rt_score}%` : null} />
                    </dl>
                    {awards.length > 0 && (
                        <div className="mt-4">
                            <h4 className="text-xs font-semibold tracking-wide text-amber-600 uppercase dark:text-amber-400">Awards and recognition</h4>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                                {awards.map((a) => (
                                    <li key={a}>{a}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{f.description}</p>
                    {item.characters.length > 0 && (
                        <div className="mt-5">
                            <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">Characters</h4>
                            <div className="mt-3 flex flex-wrap gap-3">
                                {item.characters.slice(0, 12).map((c) => (
                                    <button
                                        key={c.id}
                                        onClick={() => actions.onOpenCharacter(c)}
                                        aria-label={`Details for ${c.name}`}
                                        className="group flex w-16 flex-col items-center gap-1 text-center"
                                    >
                                        <img
                                            src={c.image}
                                            alt=""
                                            referrerPolicy="no-referrer"
                                            className="h-14 w-14 rounded-full object-cover object-top ring-1 ring-slate-300 transition group-hover:ring-2 group-hover:ring-emerald-500 dark:ring-white/20 dark:group-hover:ring-emerald-400"
                                        />
                                        <span className="w-full truncate text-[10px] text-slate-700 dark:text-slate-300">{c.name.split(' ')[0]}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            ),
            footer: <FavoriteButton type="film" id={f.id} title={f.title} imageUrl={f.image ?? ''} saved={savedKeys.has(`film:${f.id}`)} />,
        };
    }

    if (item.kind === 'director') {
        const d = item.director;
        const sorted = [...item.films].sort((a, b) => Number(a.release_date) - Number(b.release_date));
        const first = sorted[0]?.release_date;
        const last = sorted[sorted.length - 1]?.release_date;

        return {
            title: d.name,
            subtitle: d.tagline ?? '',
            image: d.image,
            imageClass: 'h-72 object-cover object-top',
            body: (
                <>
                    <dl>
                        <Row label="Films at the studio" value={d.film_count} />
                        <Row label="Active" value={first && last ? (first === last ? first : `${first} – ${last}`) : null} />
                    </dl>
                    {d.bio ? (
                        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{d.bio}</p>
                    ) : (
                        <p className="mt-4 text-sm text-slate-500">No biography available for this director.</p>
                    )}
                    <div className="mt-5">
                        <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">Films</h4>
                        <ul className="mt-2 space-y-1">
                            {sorted.map((f) => (
                                <li key={f.id}>
                                    <button
                                        onClick={() => actions.onOpenFilm(f)}
                                        className="flex w-full justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-white/10"
                                    >
                                        <span className="truncate">{f.title}</span>
                                        <span className="shrink-0 text-slate-500 dark:text-slate-400">{f.release_date}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                    {d.url && (
                        <a
                            href={d.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-4 inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline dark:text-emerald-400"
                        >
                            Read more on Wikipedia <ExternalLink className="h-3 w-3" />
                        </a>
                    )}
                    {d.credit && <p className="mt-2 text-[10px] text-slate-500">Photo: {d.credit}</p>}
                </>
            ),
            footer: (
                <button
                    onClick={() => actions.onShowDirectorFilms(d.name)}
                    className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
                >
                    See only their films
                </button>
            ),
        };
    }

    const c = item.character;
    return {
        title: c.name,
        subtitle: c.native_name ?? '',
        image: c.image,
        imageClass: 'h-72 object-cover object-top',
        body: (
            <>
                <dl>
                    <Row label="Role" value={c.role} />
                    <Row label="Gender" value={c.gender} />
                    <Row label="Age" value={c.age} />
                    <Row label="Appears in" value={c.film_title} />
                </dl>
                {c.description ? (
                    <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-slate-600 dark:text-slate-300">{c.description}</p>
                ) : (
                    <p className="mt-4 text-sm text-slate-500">No description available for this character.</p>
                )}
            </>
        ),
        footer: <FavoriteButton type="character" id={c.id} title={c.name} imageUrl={c.image} saved={savedKeys.has(`character:${c.id}`)} />,
    };
}

type Props = {
    item: DetailItem | null;
    savedKeys: Set<string>;
    onClose: () => void;
    onBack: () => void;
    onOpenCharacter: (character: Character) => void;
    onOpenFilm: (film: Film) => void;
    onShowDirectorFilms: (name: string) => void;
};

export default function DetailModal({ item, savedKeys, onClose, onBack, onOpenCharacter, onOpenFilm, onShowDirectorFilms }: Props) {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!item) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = previous;
        };
    }, [item, onClose]);

    // When the popup swaps content (film -> character, and back), start at the top
    useEffect(() => {
        scrollRef.current?.scrollTo({ top: 0 });
    }, [item]);

    if (!item) return null;

    const view = buildView(item, savedKeys, { onOpenCharacter, onOpenFilm, onShowDirectorFilms });
    const canGoBack = item.kind !== 'director' && !!item.back;

    return createPortal(
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={onClose}
        >
            <motion.div
                ref={scrollRef}
                role="dialog"
                aria-modal="true"
                aria-label={view.title}
                className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white"
                initial={{ y: 30, opacity: 0, scale: 0.97 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                onClick={(e) => e.stopPropagation()}
            >
                {canGoBack && (
                    <button
                        onClick={onBack}
                        aria-label="Go back"
                        className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-black/60 py-1.5 pr-3 pl-2 text-xs font-medium text-white hover:bg-black/80"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </button>
                )}
                <button
                    onClick={onClose}
                    aria-label="Close"
                    className="absolute top-3 right-3 z-10 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
                >
                    <X className="h-4 w-4" />
                </button>

                {view.image ? (
                    <img src={view.image} alt="" referrerPolicy="no-referrer" className={`w-full ${view.imageClass}`} />
                ) : (
                    <div className="h-32 w-full bg-gradient-to-br from-indigo-900 to-emerald-900" />
                )}

                <div className="p-6">
                    <h3 className="text-2xl font-bold">{view.title}</h3>
                    {view.subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{view.subtitle}</p>}
                    <div className="mt-4">{view.body}</div>
                    {view.footer && <div className="mt-6 flex justify-end">{view.footer}</div>}
                </div>
            </motion.div>
        </motion.div>,
        document.body,
    );
}