import { router, usePage } from '@inertiajs/react';

type Props = {
    type: 'film' | 'person' | 'location';
    id: string;
    title: string;
    imageUrl?: string | null;
    saved: boolean;
};

export default function FavoriteButton({ type, id, title, imageUrl, saved }: Props) {
    const { auth } = usePage<{ auth: { user: unknown } }>().props;

    const save = () => {
        if (!auth?.user) {
            router.visit('/login');
            return;
        }
        router.post(
            '/favorites',
            { resource_type: type, resource_id: id, title, image_url: imageUrl ?? null },
            { preserveScroll: true },
        );
    };

    return (
        <button
            onClick={save}
            disabled={saved}
            className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-600 disabled:bg-slate-400"
        >
            {saved ? 'Saved ✓' : '♥ Save'}
        </button>
    );
}