<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GhibliService
{
    private const BASE_URL = 'https://ghibliapi.vercel.app';

    // The studio's catalogue almost never changes, so a day-old copy is fine
    // and keeps page loads fast and the API load low.
    private const TTL_HOURS = 24;

    // After a failure, don't retry for a minute, so a dead API doesn't slow down every page
    private const FAILURE_BACKOFF_SECONDS = 60;

    public function get(string $resource): array
    {
        $key = "ghibli.{$resource}";

        if (($cached = Cache::get($key)) !== null) {
            return $cached;
        }

        // The API failed very recently: go straight to the fallback
        if (! Cache::has("{$key}.failed")) {
            try {
                $data = Http::timeout(8)->retry(2, 200)
                    ->get(self::BASE_URL . "/{$resource}")
                    ->throw()
                    ->json();

                if (! is_array($data)) {
                    throw new \UnexpectedValueException('Unexpected API response');
                }

                Cache::put($key, $data, now()->addHours(self::TTL_HOURS));
                Cache::forever("{$key}.stale", $data);

                return $data;
            } catch (\Throwable $e) {
                Log::warning("Ghibli API failed for {$resource}: " . $e->getMessage());

                Cache::put("{$key}.failed", true, now()->addSeconds(self::FAILURE_BACKOFF_SECONDS));
            }
        }

        // Fallback order: last good copy from the API, then the seeded JSON file
        return Cache::get("{$key}.stale") ?? $this->seed($resource);
    }

    public function find(string $resource, string $id): ?array
    {
        return collect($this->get($resource))->firstWhere('id', $id);
    }

    private function seed(string $resource): array
    {
        $path = base_path("database/seeders/data/ghibli/{$resource}.json");

        return File::exists($path) ? (json_decode(File::get($path), true) ?? []) : [];
    }
}