import AppLayout from '@/layouts/app-layout';
import { Head, router, useForm } from '@inertiajs/react';

type Favorite = {
    id: number;
    resource_type: string;
    resource_id: string;
    title: string;
    image_url: string | null;
    note: string | null;
    available: boolean;
};

function Card({ fav }: { fav: Favorite }) {
    const { data, setData, patch, processing, errors } = useForm({ note: fav.note ?? '' });

    return (
        <article className="rounded-xl border p-4">
            {fav.image_url && <img src={fav.image_url} alt={fav.title} loading="lazy" className="mb-3 h-40 w-full rounded object-cover" />}
            <div className="flex items-center justify-between">
                <h3 className="font-semibold">{fav.title}</h3>
                <span className="text-xs uppercase opacity-60">{fav.resource_type}</span>
            </div>
            {!fav.available && <p className="mt-1 text-xs font-medium text-amber-600">No longer available from the API</p>}

            <textarea
                value={data.note}
                onChange={(e) => setData('note', e.target.value)}
                placeholder="Write your note..."
                rows={3}
                className="mt-3 w-full rounded border p-2 text-sm"
            />
            {errors.note && <p className="text-xs text-red-600">{errors.note}</p>}

            <div className="mt-2 flex gap-2">
                <button
                    disabled={processing}
                    onClick={() => patch(`/favorites/${fav.id}`, { preserveScroll: true })}
                    className="rounded bg-emerald-600 px-3 py-1 text-sm text-white disabled:opacity-50"
                >
                    Save note
                </button>
                <button
                    onClick={() => confirm('Remove this from your collection?') && router.delete(`/favorites/${fav.id}`, { preserveScroll: true })}
                    className="rounded bg-red-600 px-3 py-1 text-sm text-white"
                >
                    Remove
                </button>
            </div>
        </article>
    );
}

export default function FavoritesIndex({ favorites }: { favorites: Favorite[] }) {
    return (
        <AppLayout breadcrumbs={[{ title: 'My Collection', href: '/favorites' }]}>
            <Head title="My Collection" />
            <div className="p-6">
                <h1 className="mb-4 text-2xl font-bold">My Collection</h1>
                {favorites.length === 0 ? (
                    <p className="opacity-70">Nothing saved yet. Visit the journey and save something.</p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {favorites.map((f) => (
                            <Card key={f.id} fav={f} />
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}