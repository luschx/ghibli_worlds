<?php

use App\Models\User;

test('guests are redirected to the login page', function () {
    $this->get('/dashboard')->assertRedirect('/login');
});

// The starter kit's dashboard was replaced by the journey, so /dashboard now forwards to it
test('authenticated users are sent from the old dashboard url to the journey', function () {
    $this->actingAs(User::factory()->create());

    $this->get('/dashboard')->assertRedirect('/');
});