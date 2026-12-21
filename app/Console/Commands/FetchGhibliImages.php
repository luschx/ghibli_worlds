<?php

namespace App\Console\Commands;

use App\Services\GhibliService;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class FetchGhibliImages extends Command
{
    protected $signature = 'ghibli:fetch-images';

    protected $description = 'Fetch character images (Jikan) and director portraits (Wikipedia) into a local JSON snapshot';

    public function handle(GhibliService $ghibli): int
    {
        $films = collect($ghibli->get('films'));
        $people = collect($ghibli->get('people'));

        $characters = $this->fetchCharacters($films, $people);
        $directors = $this->fetchDirectors($films);

        File::ensureDirectoryExists(base_path('database/seeders/data/ghibli'));
        File::put(
            base_path('database/seeders/data/ghibli/images.json'),
            json_encode([
                'generated_at' => now()->toIso8601String(),
                'characters' => $characters,
                'directors' => $directors,
            ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)
        );

        $this->info(count($characters) . ' of ' . $people->count() . ' characters matched, ' . count($directors) . ' director portraits saved.');

        return self::SUCCESS;
    }

    private function fetchCharacters(Collection $films, Collection $people): array
    {
        $result = [];

        foreach ($films as $film) {
            $this->line("Film: {$film['title']}");

            $malId = $this->findMalId($film);
            if (! $malId) {
                $this->warn('  no MyAnimeList match');
                continue;
            }

            $chars = $this->jikan("/anime/{$malId}/characters")['data'] ?? [];

            $cast = $people->filter(fn ($p) => in_array(
                $film['id'],
                array_map(fn ($url) => basename(rtrim($url, '/')), $p['films'] ?? [])
            ));

            foreach ($cast as $person) {
                if (isset($result[$person['id']])) {
                    continue;
                }

                if ($url = $this->matchCharacter($person['name'], $chars)) {
                    $result[$person['id']] = $url;
                    $this->line("  matched {$person['name']}");
                }
            }
        }

        return $result;
    }

    private function findMalId(array $film): ?int
    {
        $year = (int) $film['release_date'];

        foreach ([$film['title'], $film['original_title_romanised'] ?? null] as $query) {
            if (! $query) {
                continue;
            }

            $results = $this->jikan('/anime', ['q' => $query, 'type' => 'movie', 'limit' => 10])['data'] ?? [];

            $sameYear = collect($results)->filter(function ($anime) use ($year) {
                $animeYear = $anime['aired']['prop']['from']['year'] ?? $anime['year'] ?? null;

                return $animeYear && abs($animeYear - $year) <= 1;
            });

            $ghibli = $sameYear->first(
                fn ($anime) => collect($anime['studios'] ?? [])->contains(fn ($s) => str_contains(strtolower($s['name'] ?? ''), 'ghibli'))
            );

            if ($match = $ghibli ?? $sameYear->first()) {
                return $match['mal_id'];
            }
        }

        return null;
    }

    private function matchCharacter(string $name, array $chars): ?string
    {
        $target = $this->tokens($name);
        $partial = null;

        foreach ($chars as $entry) {
            $character = $entry['character'] ?? [];
            $url = $character['images']['jpg']['image_url'] ?? null;

            if (! $url || str_contains($url, 'questionmark')) {
                continue;
            }

            $tokens = $this->tokens($character['name'] ?? '');

            if ($tokens === $target) {
                return $url;
            }

            if ($partial === null && $tokens && $target && (! array_diff($target, $tokens) || ! array_diff($tokens, $target))) {
                $partial = $url;
            }
        }

        return $partial;
    }

    // "Ogino, Chihiro" and "Chihiro Ogino" produce the same sorted tokens
    private function tokens(string $name): array
    {
        $clean = preg_replace('/[^a-z0-9\s]/', ' ', strtolower(Str::ascii($name)));
        $tokens = array_values(array_filter(preg_split('/\s+/', (string) $clean)));
        sort($tokens);

        return $tokens;
    }

    private function fetchDirectors(Collection $films): array
    {
        $result = [];

        foreach ($films->pluck('director')->filter()->unique() as $name) {
            $this->line("Director: {$name}");

            $page = $this->wikipedia([
                'prop' => 'pageimages',
                'piprop' => 'thumbnail|name',
                'pithumbsize' => 800,
                'redirects' => 1,
                'titles' => $name,
            ]);

            $first = collect($page['query']['pages'] ?? [])->first();
            $file = $first['pageimage'] ?? null;
            $thumb = $first['thumbnail']['source'] ?? null;

            if (! $file || ! $thumb) {
                $this->warn('  no image found');
                continue;
            }

            $info = $this->wikipedia(['prop' => 'imageinfo', 'iiprop' => 'extmetadata', 'titles' => "File:{$file}"]);
            $meta = collect($info['query']['pages'] ?? [])->first()['imageinfo'][0]['extmetadata'] ?? [];

            $license = $meta['LicenseShortName']['value'] ?? null;
            $nonFree = strtolower($meta['NonFree']['value'] ?? '') === 'true';

            if (! $license || $nonFree) {
                $this->warn('  image is not freely licensed, skipped');
                continue;
            }

            $artist = trim(strip_tags($meta['Artist']['value'] ?? 'Unknown author'));
            $result[$name] = ['url' => $thumb, 'credit' => "Photo: {$artist} / Wikimedia, {$license}"];
        }

        return $result;
    }

    private function jikan(string $path, array $query = []): array
    {
        usleep(1_100_000); // stay under Jikan's rate limit

        $response = Http::baseUrl('https://api.jikan.moe/v4')
            ->timeout(20)
            ->retry(3, 3000, throw: false)
            ->get($path, $query);

        return $response->successful() ? ($response->json() ?? []) : [];
    }

    private function wikipedia(array $params): array
    {
        return Http::withUserAgent('GhibliWorldsSchoolProject/1.0 (student project; Laravel)')
            ->timeout(20)
            ->retry(2, 1000, throw: false)
            ->get('https://en.wikipedia.org/w/api.php', ['action' => 'query', 'format' => 'json', ...$params])
            ->json() ?? [];
    }
}