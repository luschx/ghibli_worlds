<?php

namespace App\Http\Controllers;

use App\Models\Favorite;
use App\Services\GhibliService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FavoriteController extends Controller
{
    // Types backed by the Ghibli API. Characters (from AniList) are not checked against it.
    private const RESOURCES = ['film' => 'films', 'person' => 'people', 'location' => 'locations'];

    public function index(Request $request, GhibliService $ghibli)
    {
        $favorites = $request->user()->favorites()->latest()->get();

        $ids = [];
        foreach (self::RESOURCES as $type => $endpoint) {
            $ids[$type] = collect($ghibli->get($endpoint))->pluck('id')->all();
        }

        $items = $favorites->map(fn (Favorite $f) => [
            'id' => $f->id,
            'resource_type' => $f->resource_type,
            'resource_id' => $f->resource_id,
            'title' => $f->title,
            'image_url' => $f->image_url,
            'note' => $f->note,
            'rating' => $f->rating,
            'is_saved' => (bool) $f->is_saved,
            'is_favorite' => (bool) $f->is_favorite,
            'available' => $this->isAvailable($f, $ids),
        ]);

        return Inertia::render('favorites/index', ['favorites' => $items]);
    }

    /**
     * Save an item. If it was already starred, it keeps its star.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'resource_type' => ['required', 'in:film,person,location,character'],
            'resource_id' => ['required', 'string', 'max:64'],
            'title' => ['required', 'string', 'max:255'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $favorite = $request->user()->favorites()->firstOrNew(
            ['resource_type' => $data['resource_type'], 'resource_id' => $data['resource_id']],
            ['title' => $data['title'], 'image_url' => $data['image_url'] ?? null, 'note' => $data['note'] ?? null],
        );

        $favorite->is_saved = true;
        $favorite->save();

        return back()->with('success', 'Added to your collection.');
    }

    /**
     * Star / un-star an item. Starring does NOT save it: the two are independent.
     * An item that is neither starred nor saved is removed.
     */
    public function star(Request $request)
    {
        $data = $request->validate([
            'resource_type' => ['required', 'in:film,person,location,character'],
            'resource_id' => ['required', 'string', 'max:64'],
            'title' => ['required', 'string', 'max:255'],
            'image_url' => ['nullable', 'string', 'max:500'],
        ]);

        $favorite = $request->user()->favorites()->firstOrNew(
            ['resource_type' => $data['resource_type'], 'resource_id' => $data['resource_id']],
            ['title' => $data['title'], 'image_url' => $data['image_url'] ?? null],
        );

        if (! $favorite->exists) {
            $favorite->is_saved = false;
        }

        $favorite->is_favorite = ! ($favorite->exists && $favorite->is_favorite);

        if (! $favorite->is_favorite && ! $favorite->is_saved) {
            $favorite->delete();
        } else {
            $favorite->save();
        }

        return back()->with('success', $favorite->is_favorite ? 'Added to your favorites.' : 'Removed from your favorites.');
    }

    public function update(Request $request, Favorite $favorite)
    {
        abort_if($favorite->user_id !== $request->user()->id, 403);

        $data = $request->validate(['note' => ['nullable', 'string', 'max:500']]);
        $favorite->update($data);

        return back()->with('success', 'Note updated.');
    }

    /**
     * Set or clear your personal rating (1 to 5). Only the owner can rate, and only the owner ever sees it.
     */
    public function rate(Request $request, Favorite $favorite)
    {
        abort_if($favorite->user_id !== $request->user()->id, 403);

        $data = $request->validate(['rating' => ['nullable', 'integer', 'between:1,5']]);
        $favorite->update(['rating' => $data['rating'] ?? null]);

        return back()->with('success', $favorite->rating ? 'Rating saved.' : 'Rating cleared.');
    }

    public function destroy(Request $request, Favorite $favorite)
    {
        abort_if($favorite->user_id !== $request->user()->id, 403);

        $favorite->delete();

        return back()->with('success', 'Removed from your collection.');
    }

    /**
     * Whether a saved item can still be found in its source.
     * - Types not backed by the Ghibli API (characters) are always available.
     * - Extra films from Wikidata (ids start with "wd-") are not in the Ghibli API either.
     * - If the API returned nothing at all, don't wrongly flag items as removed.
     */
    private function isAvailable(Favorite $f, array $ids): bool
    {
        if (! isset($ids[$f->resource_type]) || empty($ids[$f->resource_type])) {
            return true;
        }

        if (str_starts_with($f->resource_id, 'wd-')) {
            return true;
        }

        return in_array($f->resource_id, $ids[$f->resource_type], true);
    }
}