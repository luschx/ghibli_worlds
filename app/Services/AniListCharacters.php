<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class AniListCharacters
{
    private const ENDPOINT = 'https://graphql.anilist.co';

    private const QUERY = <<<'GQL'
    query ($search: String, $format: MediaFormat, $idMal: Int) {
      Media(search: $search, idMal: $idMal, type: ANIME, format: $format) {
        characters(sort: [ROLE, FAVOURITES_DESC], perPage: 12) {
          edges {
            role
            node {
              id
              name { full native }
              image { large }
              gender
              age
              description(asHtml: false)
            }
          }
        }
      }
    }
    GQL;

    /**
     * Films that name search can't find reliably: film title => MyAnimeList ID.
     * The ID is in the film's myanimelist.net/anime/{id} URL. Add more here if needed.
     */
    private const MAL_IDS = [
        'Ocean Waves' => 743,
    ];

    /**
     * Characters for one film.
     * Found characters are cached for 7 days, empty results for 1 day (so a miss
     * heals itself), and failed requests are not cached at all.
     */
    public function forFilm(string $filmId, string $filmTitle, ?string $romanised = null, ?string $original = null): array
    {
        // Back on v3 so characters that were already fetched are reused.
        // Empty lists cached earlier are ignored here, so those films get looked up again.
        $key = "anilist:characters:v3:{$filmId}";
        $missKey = "anilist:characters:miss:{$filmId}";

        if (($hit = Cache::get($key)) && is_array($hit)) {
            return $hit;
        }

        // Searched recently and AniList really has nothing: don't ask again today
        if (Cache::has($missKey)) {
            return [];
        }

        $failed = false;
        $characters = [];

        // Exact lookup by MyAnimeList ID, when we know it
        if (isset(self::MAL_IDS[$filmTitle])) {
            $result = $this->search(null, null, self::MAL_IDS[$filmTitle]);

            if ($result === null) {
                $failed = true;
            } else {
                $characters = $result;
            }
        }

        if (! $characters) {
            foreach ($this->searchTerms($filmTitle, $romanised, $original) as $term) {
                foreach (['MOVIE', null] as $format) {
                    $result = $this->search($term, $format);

                    if ($result === null) {
                        $failed = true;
                        continue;
                    }

                    if ($result) {
                        $characters = $result;
                        break 2;
                    }
                }
            }
        }

        $characters = array_map(fn ($c) => $c + [
            'film_id' => $filmId,
            'film_title' => $filmTitle,
        ], $characters);

        if ($characters) {
            Cache::put($key, $characters, now()->addDays(7));
        } elseif (! $failed) {
            Cache::put($missKey, true, now()->addDay());
        }

        return $characters;
    }

    /**
     * Different spellings of the title, best guess first. AniList indexes films under
     * romaji/native names, and its search is picky about accents and a leading "The".
     *
     * @return string[]
     */
    private function searchTerms(string $title, ?string $romanised, ?string $original): array
    {
        // Wikidata titles can look like "レッドタートル · Reddotātoru ..." — try each part
        $originalParts = $original ? preg_split('/\s*[·|\/]\s*/u', $original) : [];

        $candidates = [
            $romanised,
            $title,
            Str::ascii($title),                                  // Nausicaä -> Nausicaa
            preg_replace('/^(the|a|an)\s+/i', '', $title),       // "The Red Turtle" -> "Red Turtle"
            Str::before($title, ':'),                            // drop subtitles
            ...$originalParts,
            $original,
        ];

        $terms = [];

        foreach ($candidates as $candidate) {
            $candidate = trim((string) $candidate);

            if ($candidate !== '') {
                $terms[mb_strtolower($candidate)] ??= $candidate;
            }
        }

        return array_values($terms);
    }

    private static float $lastCall = 0.0;

    /** Keep under AniList's limit (~90/min) by spacing requests at least 0.8s apart. */
    private function throttle(): void
    {
        $wait = self::$lastCall + 0.8 - microtime(true);

        if ($wait > 0) {
            usleep((int) ($wait * 1_000_000));
        }

        self::$lastCall = microtime(true);
    }

    /** Returns characters, [] when nothing matched, or null when the request failed. */
    private function search(?string $term, ?string $format, ?int $idMal = null, int $attempt = 0): ?array
    {
        $this->throttle();

        try {
            $response = Http::timeout(8)->post(self::ENDPOINT, [
                'query' => self::QUERY,
                'variables' => ['search' => $term, 'format' => $format, 'idMal' => $idMal],
            ]);
        } catch (Throwable) {
            return null;
        }

        // AniList returns 404 when a search finds no match
        if ($response->status() === 404) {
            return [];
        }

        // Rate limited: AniList's window is about a minute, so wait it out (up to twice)
        if ($response->status() === 429 && $attempt < 2) {
            $retryAfter = (int) $response->header('Retry-After');

            sleep(min($retryAfter > 0 ? $retryAfter : 60, 65));

            return $this->search($term, $format, $idMal, $attempt + 1);
        }

        if (! $response->successful()) {
            return null;
        }

        $edges = $response->json('data.Media.characters.edges') ?? [];

        return collect($edges)
            ->filter(fn ($e) => ! empty($e['node']['image']['large']) && ! str_contains($e['node']['image']['large'], 'default'))
            ->map(fn ($e) => [
                'id' => (string) $e['node']['id'],
                'name' => $e['node']['name']['full'],
                'native_name' => $e['node']['name']['native'] ?? null,
                'image' => $e['node']['image']['large'],
                'role' => ucfirst(strtolower($e['role'])),
                'gender' => $e['node']['gender'] ?? null,
                'age' => isset($e['node']['age']) ? (string) $e['node']['age'] : null,
                'description' => $this->cleanDescription($e['node']['description'] ?? null),
            ])
            ->values()
            ->all();
    }

    private function cleanDescription(?string $text): ?string
    {
        if (! $text) {
            return null;
        }

        $text = preg_replace('/~!.*?!~/s', '', $text);          // spoilers
        $text = preg_replace('/<br\s*\/?>/i', "\n", $text);
        $text = strip_tags($text);
        $text = str_replace(['__', '**', '~'], '', $text);
        $text = trim(preg_replace("/\n{3,}/", "\n\n", $text));

        return $text !== '' ? Str::limit($text, 700) : null;
    }
}