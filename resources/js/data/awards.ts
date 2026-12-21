// The Ghibli API has no awards data, so this list is curated by hand.
// Verify each entry before citing it in your report, and edit freely.
const AWARDS: Record<string, string[]> = {
    'Spirited Away': ['Academy Award, Best Animated Feature (2003)', 'Golden Bear, Berlin Film Festival (2002)'],
    'Princess Mononoke': ['Japan Academy Prize, Picture of the Year (1998)'],
    "Howl's Moving Castle": ['Academy Award nominee, Best Animated Feature (2006)', 'Osella Award, Venice Film Festival (2004)'],
    'The Wind Rises': ['Academy Award nominee, Best Animated Feature (2014)'],
    'The Tale of the Princess Kaguya': ['Academy Award nominee, Best Animated Feature (2015)'],
    'When Marnie Was There': ['Academy Award nominee, Best Animated Feature (2016)'],
    'The Red Turtle': ['Academy Award nominee, Best Animated Feature (2017)', 'Special Prize, Cannes Un Certain Regard (2016)'],
    'My Neighbor Totoro': ['Kinema Junpo Award, Best Film (1988)', 'Mainichi Film Award, Best Film (1988)'],
};

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const LOOKUP = new Map(Object.entries(AWARDS).map(([title, awards]) => [normalize(title), awards]));

export function awardsFor(title: string): string[] {
    return LOOKUP.get(normalize(title)) ?? [];
}