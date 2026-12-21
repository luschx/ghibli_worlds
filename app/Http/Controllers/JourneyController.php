<?php

namespace App\Http\Controllers;

use App\Services\AniListCharacters;
use App\Services\DirectorProfiles;
use App\Services\ExtraFilms;
use App\Services\GhibliService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Inertia\Inertia;

class JourneyController extends Controller
{
    public function index(
        Request $request,
        GhibliService $ghibli,
        AniListCharacters $anilist,
        DirectorProfiles $profiles,
        ExtraFilms $extraFilms,
    ) {
        // The first load fetches characters and director profiles; later loads read the cache
        set_time_limit(180);

        $images = $this->snapshot();

        // Films from the Ghibli API plus the ones Wikidata has that the API is missing
        $apiFilms = collect($ghibli->get('films'));

        $films = $apiFilms
            ->concat($extraFilms->missingFrom($apiFilms))
            ->sortBy('release_date')
            ->values()
            ->map(function ($f) use ($images) {
                $local = $this->localImage('awards', $f['title']);
                $director = $images['directors'][$f['director']] ?? null;

                return $f + [
                    'award_photo' => $local ?? ($director['url'] ?? null),
                    'award_photo_credit' => $local ? null : ($director['credit'] ?? null),
                ];
            });

        // One entry per director, most films first.
        // Image order: local file in public/images/directors/{name-slug}.jpg,
        // then the saved snapshot, then the Wikipedia portrait,
        // then the artwork of their first film as a last resort.
        $directors = $films
            ->groupBy('director')
            ->map(function ($group, $name) use ($images, $profiles) {
                $local = $this->localImage('directors', $name);
                $snapshot = $images['directors'][$name] ?? null;
                $profile = $profiles->for($name);

                if ($local) {
                    $image = $local;
                    $credit = null;
                } elseif (! empty($snapshot['url'])) {
                    $image = $snapshot['url'];
                    $credit = $snapshot['credit'] ?? null;
                } elseif (! empty($profile['image'])) {
                    $image = $profile['image'];
                    $credit = 'Wikipedia';
                } else {
                    $image = $group->first()['image'] ?? null;
                    $credit = $image ? 'Film artwork' : null;
                }

                return [
                    'name' => $name,
                    'image' => $image,
                    'credit' => $credit,
                    'film_count' => $group->count(),
                    'bio' => $profile['bio'],
                    'tagline' => $profile['tagline'],
                    'url' => $profile['url'],
                ];
            })
            ->sortByDesc('film_count')
            ->values();

        $characters = $films
            ->flatMap(fn ($f) => $anilist->forFilm(
                $f['id'],
                $f['title'],
                $f['original_title_romanised'] ?? null,
                $f['original_title'] ?? null,
            ))
            ->map(function ($c) {
                $c['image'] = $this->localImage('characters', $c['name']) ?? $c['image'];

                return $c;
            })
            ->values();

        $favoriteKeys = $request->user()
            ? $request->user()->favorites()->where('is_saved', true)->get(['resource_type', 'resource_id'])
                ->map(fn ($f) => "{$f->resource_type}:{$f->resource_id}")->values()
            : [];

        // Items the user has starred as a favorite (a subset of the saved ones)
        $starredKeys = $request->user()
            ? $request->user()->favorites()->where('is_favorite', true)->get(['resource_type', 'resource_id'])
                ->map(fn ($f) => "{$f->resource_type}:{$f->resource_id}")->values()
            : [];

        return Inertia::render('journey', [
            'films' => $films,
            'directors' => $directors,
            'characters' => $characters,
            'favoriteKeys' => $favoriteKeys,
            'starredKeys' => $starredKeys,
        ]);
    }

    private function snapshot(): array
    {
        $path = base_path('database/seeders/data/ghibli/images.json');

        return File::exists($path) ? (json_decode(File::get($path), true) ?? []) : [];
    }

    private function localImage(string $folder, string $name): ?string
    {
        $slug = Str::slug($name);

        foreach (['jpg', 'jpeg', 'png', 'webp'] as $ext) {
            if (file_exists(public_path("images/{$folder}/{$slug}.{$ext}"))) {
                return "/images/{$folder}/{$slug}.{$ext}";
            }
        }

        return null;
    }
}