export type Film = {
    id: string;
    title: string;
    original_title: string;
    original_title_romanised: string | null;
    image: string | null;
    movie_banner: string | null;
    description: string;
    director: string;
    producer: string;
    release_date: string;
    running_time: string;
    rt_score: string | null;
    award_photo: string | null;
    award_photo_credit: string | null;
};

export type Character = {
    id: string;
    name: string;
    native_name: string | null;
    image: string;
    role: string;
    gender: string | null;
    age: string | null;
    description: string | null;
    film_id: string;
    film_title: string;
};

export type Director = {
    name: string;
    image: string | null;
    credit: string | null;
    film_count: number;
    bio: string | null;
    tagline: string | null;
    url: string | null;
};