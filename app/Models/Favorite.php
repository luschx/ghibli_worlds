<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Favorite extends Model
{
    protected $fillable = ['user_id', 'resource_type', 'resource_id', 'title', 'image_url', 'note', 'is_saved', 'is_favorite', 'rating'];

    protected function casts(): array
    {
        return [
            'is_saved' => 'boolean',
            'is_favorite' => 'boolean',
            'rating' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}