<?php

namespace App\Http\Controllers;

use App\Models\Favorite;
use App\Services\GhibliService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FavoriteController extends Controller
{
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
            // if the API returned nothing at all, don't wrongly flag items as removed
            'available' => empty($ids[$f->resource_type]) || in_array($f->resource_id, $ids[$f->resource_type]),
        ]);

        return Inertia::render('favorites/index', ['favorites' => $items]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'resource_type' => ['required', 'in:film,person,location'],
            'resource_id' => ['required', 'string', 'max:64'],
            'title' => ['required', 'string', 'max:255'],
            'image_url' => ['nullable', 'url', 'max:500'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $request->user()->favorites()->firstOrCreate(
            ['resource_type' => $data['resource_type'], 'resource_id' => $data['resource_id']],
            $data
        );

        return back()->with('success', 'Added to your collection.');
    }

    public function update(Request $request, Favorite $favorite)
    {
        abort_if($favorite->user_id !== $request->user()->id, 403);

        $data = $request->validate(['note' => ['nullable', 'string', 'max:500']]);
        $favorite->update($data);

        return back()->with('success', 'Note updated.');
    }

    public function destroy(Request $request, Favorite $favorite)
    {
        abort_if($favorite->user_id !== $request->user()->id, 403);

        $favorite->delete();

        return back()->with('success', 'Removed from your collection.');
    }
}