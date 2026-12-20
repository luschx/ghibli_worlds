<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GhibliService
{
    private const BASE_URL = 'https://ghibliapi.vercel.app-broken';
    private const TTL_HOURS = 24;

    public function get(string $resource): array
    {
        $key = "ghibli.{$resource}";

        if (($cached = Cache::get($key)) !== null) {
            return $cached;
        }

        try {
            $data = Http::timeout(8)->retry(2, 200)
                ->get(self::BASE_URL . "/{$resource}")
                ->throw()
                ->json();

            Cache::put($key, $data, now()->addHours(self::TTL_HOURS));
            Cache::forever("{$key}.stale", $data);

            return $data;
        } catch (\Throwable $e) {
            Log::warning("Ghibli API failed for {$resource}: " . $e->getMessage());

            return Cache::get("{$key}.stale") ?? $this->seed($resource);
        }
    }

    public function find(string $resource, string $id): ?array
    {
        return collect($this->get($resource))->firstWhere('id', $id);
    }

    private function seed(string $resource): array
    {
        $path = base_path("database/seeders/data/ghibli/{$resource}.json");

        return File::exists($path) ? json_decode(File::get($path), true) : [];
    }
}