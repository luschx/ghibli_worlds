<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class DirectorProfiles
{
    // Name as the Ghibli API spells it => [wiki language, exact page title].
    // Use this when the plain English lookup misses.
    private const OVERRIDES = [
        'Hiroyuki Morita' => ['ja', '森田宏幸'],
    ];

    public function for(string $name): array
    {
        $key = 'director-profile-v2:'.md5($name);

        if (($cached = Cache::get($key)) !== null) {
            return $cached;
        }

        [$lang, $title] = self::OVERRIDES[$name] ?? ['en', $name];

        // 1) Exact page title
        $profile = $this->summary($lang, $title);

        // 2) Still no image: search Wikipedia and take the best match's photo
        if (empty($profile['image'])) {
            $found = $this->search('en', $name.' film director');
            $profile = [
                'bio' => $profile['bio'] ?? $found['bio'],
                'tagline' => $profile['tagline'] ?? $found['tagline'],
                'image' => $found['image'],
                'url' => $profile['url'] ?? $found['url'],
            ];
        }

        // 3) Still nothing from the other language: try English search for the bio only
        // Cache for a month when we got an image, otherwise retry in an hour
        Cache::put($key, $profile, $profile['image'] ? now()->addDays(30) : now()->addHour());

        return $profile;
    }

    private function empty(): array
    {
        return ['bio' => null, 'tagline' => null, 'image' => null, 'url' => null];
    }

    private function summary(string $lang, string $title): array
    {
        try {
            $response = Http::timeout(8)
                ->withHeaders(['User-Agent' => 'GhibliWorlds/1.0 (learning project)'])
                ->acceptJson()
                ->get("https://{$lang}.wikipedia.org/api/rest_v1/page/summary/".rawurlencode(str_replace(' ', '_', $title)));
        } catch (\Throwable) {
            return $this->empty();
        }

        $data = $response->successful() ? $response->json() : null;

        if (! $data || ($data['type'] ?? '') === 'disambiguation') {
            return $this->empty();
        }

        return [
            'bio' => $data['extract'] ?? null,
            'tagline' => $data['description'] ?? null,
            'image' => $data['thumbnail']['source'] ?? null,
            'url' => $data['content_urls']['desktop']['page'] ?? null,
        ];
    }

    private function search(string $lang, string $term): array
    {
        try {
            $response = Http::timeout(8)
                ->withHeaders(['User-Agent' => 'GhibliWorlds/1.0 (learning project)'])
                ->acceptJson()
                ->get("https://{$lang}.wikipedia.org/w/api.php", [
                    'action' => 'query',
                    'format' => 'json',
                    'formatversion' => 2,
                    'generator' => 'search',
                    'gsrsearch' => $term,
                    'gsrlimit' => 1,
                    'prop' => 'pageimages|extracts|description|info',
                    'piprop' => 'thumbnail',
                    'pithumbsize' => 400,
                    'exintro' => 1,
                    'explaintext' => 1,
                    'exsentences' => 4,
                    'inprop' => 'url',
                ]);
        } catch (\Throwable) {
            return $this->empty();
        }

        $page = $response->successful() ? ($response->json('query.pages.0') ?? null) : null;

        if (! $page) {
            return $this->empty();
        }

        return [
            'bio' => $page['extract'] ?? null,
            'tagline' => $page['description'] ?? null,
            'image' => $page['thumbnail']['source'] ?? null,
            'url' => $page['fullurl'] ?? null,
        ];
    }
}