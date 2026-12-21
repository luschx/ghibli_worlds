import { router } from '@inertiajs/react';
import { Star } from 'lucide-react';

type Props = {
    type: string;
    id: string;
    title: string;
    imageUrl?: string | null;
    starred: boolean;
    /** Show the word "Favorite" next to the star (otherwise icon only) */
    label?: boolean;
};

/** Star button: marks an item as a favorite (and saves it if it isn't saved yet). */
export default function FavoriteToggle({ type, id, title, imageUrl, starred, label = false }: Props) {
    const toggle = () =>
        router.post('/favorites/star', { resource_type: type, resource_id: id, title, image_url: imageUrl ?? '' }, { preserveScroll: true });

    return (
        <button
            onClick={toggle}
            aria-pressed={starred}
            aria-label={starred ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
            title={starred ? 'Remove from favorites' : 'Add to favorites'}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition ${
                starred
                    ? 'border-amber-500 bg-amber-400/15 text-amber-600 dark:border-amber-400 dark:text-amber-300'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-white/30 dark:text-white dark:hover:bg-white/10'
            }`}
        >
            <Star className={`h-3.5 w-3.5 ${starred ? 'fill-amber-500 dark:fill-amber-300' : ''}`} />
            {label && (starred ? 'Favorited' : 'Favorite')}
        </button>
    );
}