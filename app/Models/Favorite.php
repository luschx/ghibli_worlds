<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Favorite extends Model
{
    protected $fillable = ['user_id', 'resource_type', 'resource_id', 'title', 'image_url', 'note'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}