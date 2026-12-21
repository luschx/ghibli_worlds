<?php

use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\JourneyController;
use Illuminate\Support\Facades\Route;

// The journey is the homepage (the default Laravel welcome page is gone)
Route::get('/', [JourneyController::class, 'index'])->name('home');

// Keep old /journey links and route('journey') working
Route::redirect('/journey', '/')->name('journey');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::redirect('dashboard', '/')->name('dashboard');

    Route::get('/favorites', [FavoriteController::class, 'index'])->name('favorites.index');
    Route::post('/favorites', [FavoriteController::class, 'store'])->name('favorites.store');
    Route::post('/favorites/star', [FavoriteController::class, 'star'])->name('favorites.star');
    Route::patch('/favorites/{favorite}', [FavoriteController::class, 'update'])->name('favorites.update');
    Route::patch('/favorites/{favorite}/rating', [FavoriteController::class, 'rate'])->name('favorites.rate');
    Route::delete('/favorites/{favorite}', [FavoriteController::class, 'destroy'])->name('favorites.destroy');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';