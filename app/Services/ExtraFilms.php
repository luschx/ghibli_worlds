<?php

namespace App\Services;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class ExtraFilms
{
    private const UA = 'GhibliWorlds/1.0 (learning project)';

    // Wikidata also returns these, but they are not Studio Ghibli feature films.
    // Add a title here if another unwanted film ever shows up.
    private const EXCLUDE = [
        'Ghost in the Shell 2: Innocence',
        'Angel\'s Egg',
        'The Story of Yanagawa\'s Canals',
        'Kinyou roadshow opening',
    ];

    /**
     * Ghibli films from Wikidata that the Ghibli API does not have.
     * Returns [] if Wikidata is unreachable, so the site still works.
     */
    public function missingFrom(Collection $apiFilms): array
    {
        $norm = fn ($s) => preg_replace('/[^\p{L}\p{N}]+/u', '', mb_strtolower((string) $s));

        $excluded = array_map($norm, self::EXCLUDE);

        $knownNames = $apiFilms
            ->flatMap(fn ($f) => [$norm($f['title'] ?? ''), $norm($f['original_title'] ?? '')])
            ->filter()
            ->all();

        $knownYearDirector = $apiFilms
            ->map(fn ($f) => ($f['release_date'] ?? '').'|'.$norm($f['director'] ?? ''))
            ->all();

        $extras = [];

        foreach ($this->candidates() as $c) {
            if (in_array($norm($c['title']), $excluded, true)
                || in_array($norm($c['title']), $knownNames, true)
                || in_array($norm($c['original_title']), $knownNames, true)
                || in_array($c['year'].'|'.$norm($c['director']), $knownYearDirector, true)) {
                continue;
            }

            $wiki = $this->wikipedia($c['article']);
            $local = $this->localImage($c['title']);
            $image = $local ?? $wiki['image'];

            $extras[] = [
                'id' => 'wd-'.$c['qid'],
                'title' => $c['title'],
                'original_title' => $c['original_title'] ?: $c['title'],
                'original_title_romanised' => null,
                'description' => $wiki['description'],
                'director' => $c['director'],
                'producer' => '',
                'release_date' => $c['year'],
                'running_time' => $c['minutes'] ? (string) $c['minutes'] : '',
                'image' => $image,
                'movie_banner' => $image,
                'rt_score' => null,
            ];
        }

        return $extras;
    }

    // Feature films from Wikidata, cached for a day
    private function candidates(): array
    {
        $key = 'wikidata-ghibli-films-v1';

        if (($cached = Cache::get($key)) !== null) {
            return $cached;
        }

        try {
            $response = Http::timeout(25)
                ->withHeaders(['User-Agent' => self::UA, 'Accept' => 'application/sparql-results+json'])
                ->get('https://query.wikidata.org/sparql', ['query' => $this->sparql(), 'format' => 'json']);
        } catch (\Throwable) {
            return [];
        }

        if (! $response->successful()) {
            return [];
        }

        $films = [];

        foreach ($response->json('results.bindings') ?? [] as $row) {
            $qid = basename($row['film']['value'] ?? '');
            $title = $row['filmLabel']['value'] ?? '';
            $year = substr($row['date']['value'] ?? '', 0, 4);

            // Skip films with no English title (the label falls back to the Q-number)
            if ($title === '' || preg_match('/^Q\d+$/', $title) || ! ctype_digit($year)) {
                continue;
            }

            $minutes = isset($row['secs']['value']) ? (int) round(((float) $row['secs']['value']) / 60) : null;

            // Skip shorts when the length is known
            if ($minutes !== null && $minutes < 60) {
                continue;
            }

            $films[$qid] ??= [
                'qid' => $qid,
                'title' => $title,
                'original_title' => $row['orig']['value'] ?? '',
                'year' => $year,
                'director' => $row['directorLabel']['value'] ?? '',
                'minutes' => $minutes,
                'article' => $row['article']['value'] ?? null,
            ];

            // A film can have several release dates (one per country): keep the earliest
            if ($year < $films[$qid]['year']) {
                $films[$qid]['year'] = $year;
            }
        }

        // Only keep films that have a director
        $films = array_values(array_filter($films, fn ($f) => $f['director'] !== ''));

        Cache::put($key, $films, $films ? now()->addDay() : now()->addMinutes(10));

        return $films;
    }

    private function sparql(): string
    {
        return <<<'SPARQL'
SELECT ?film ?filmLabel ?orig ?date ?directorLabel ?secs ?article WHERE {
  {
    # Produced by Studio Ghibli
    ?film wdt:P272 ?co .
    ?co rdfs:label "Studio Ghibli"@en .
  } UNION {
    # Made by a Ghibli director with Tokuma Shoten (covers Nausicaa, made before the studio existed)
    ?ghibliFilm wdt:P272 ?g .
    ?g rdfs:label "Studio Ghibli"@en .
    ?ghibliFilm wdt:P57 ?dir .
    ?film wdt:P57 ?dir .
    ?film wdt:P272 ?tk .
    ?tk rdfs:label "Tokuma Shoten"@en .
  }
  ?film wdt:P31/wdt:P279* wd:Q11424 .
  MINUS { ?film wdt:P31/wdt:P279* wd:Q24862 . }
  MINUS { ?film wdt:P31/wdt:P279* wd:Q93204 . }
  ?film wdt:P577 ?date .
  OPTIONAL { ?film wdt:P1476 ?orig . }
  OPTIONAL { ?film wdt:P57 ?director . }
  OPTIONAL { ?film p:P2047/psn:P2047/wikibase:quantityAmount ?secs . }
  OPTIONAL { ?article schema:about ?film ; schema:isPartOf <https://en.wikipedia.org/> . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
SPARQL;
    }

    // Description and poster from the film's English Wikipedia page (cached for a month)
    private function wikipedia(?string $article): array
    {
        $empty = ['description' => '', 'image' => null];

        if (! $article) {
            return $empty;
        }

        $key = 'wikipedia-film-v1:'.md5($article);

        if (($cached = Cache::get($key)) !== null) {
            return $cached;
        }

        $title = urldecode(basename(parse_url($article, PHP_URL_PATH) ?? ''));

        try {
            $response = Http::timeout(8)
                ->withHeaders(['User-Agent' => self::UA])
                ->acceptJson()
                ->get('https://en.wikipedia.org/api/rest_v1/page/summary/'.rawurlencode($title));
        } catch (\Throwable) {
            return $empty;
        }

        if (! $response->successful()) {
            return $empty;
        }

        $result = [
            'description' => Str::limit($response->json('extract') ?? '', 400),
            'image' => $response->json('thumbnail.source'),
        ];

        Cache::put($key, $result, $result['image'] ? now()->addDays(30) : now()->addHour());

        return $result;
    }

    // Your own file in public/images/films/{title-slug}.jpg overrides the Wikipedia image
    private function localImage(string $title): ?string
    {
        $slug = Str::slug($title);

        foreach (['jpg', 'jpeg', 'png', 'webp'] as $ext) {
            if (file_exists(public_path("images/films/{$slug}.{$ext}"))) {
                return "/images/films/{$slug}.{$ext}";
            }
        }

        return null;
    }
}