<?php

namespace App\Http\Controllers;

use App\Services\GhibliService;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Inertia\Inertia;

class JourneyController extends Controller
{
    public function index(Request $request, GhibliService $ghibli)
    {
        $films = collect($ghibli->get('films'))
            ->sortBy('release_date')
            ->values()
            ->groupBy(fn ($f) => (intdiv((int) $f['release_date'], 10) * 10) . 's')
            ->map(fn ($group) => $group->values());

        $favoriteKeys = $request->user()
            ? $request->user()->favorites()->get(['resource_type', 'resource_id'])
                ->map(fn ($f) => "{$f->resource_type}:{$f->resource_id}")->values()
            : [];

        return Inertia::render('journey', [
            'eras' => $films,
            'people' => $this->paginate($request, $ghibli->get('people'), 'people_page'),
            'locations' => $this->paginate($request, $ghibli->get('locations'), 'locations_page'),
            'favoriteKeys' => $favoriteKeys,
        ]);
    }

    private function paginate(Request $request, array $items, string $pageName, int $perPage = 12)
    {
        $page = LengthAwarePaginator::resolveCurrentPage($pageName);
        $collection = collect($items)->values();

        return new LengthAwarePaginator(
            $collection->forPage($page, $perPage)->values(),
            $collection->count(),
            $perPage,
            $page,
            ['path' => $request->url(), 'pageName' => $pageName]
        );
    }
}