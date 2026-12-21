<?php

use App\Services\AniListCharacters;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

// Tests never call the real APIs: every request "fails", so this also proves that
// the journey still loads from the seeded fallback data when the Ghibli API is down.
it('shows the journey even when every external API fails', function () {
    Http::fake(fn () => Http::response('', 500));
    $this->mock(AniListCharacters::class, fn ($mock) => $mock->shouldReceive('forFilm')->andReturn([]));

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('journey', false) // pages are resources/js/pages/*.tsx, not the package's default paths
            ->has('films')
            ->has('directors'));
});