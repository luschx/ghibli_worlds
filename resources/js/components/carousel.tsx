import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export default function Carousel({ label, children }: { label: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    // Arrows only appear when there is more content in that direction
    const update = useCallback(() => {
        const el = ref.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 4);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }, []);

    useEffect(() => {
        update();
        const el = ref.current;
        if (!el) return;
        const observer = new ResizeObserver(update);
        observer.observe(el);
        Array.from(el.children).forEach((child) => observer.observe(child));
        return () => observer.disconnect();
    }, [update, children]);

    const scroll = (direction: 1 | -1) => {
        const el = ref.current;
        if (!el) return;
        el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' });
    };

    return (
        <div className="relative">
            <div
                ref={ref}
                onScroll={update}
                role="region"
                aria-label={label}
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {children}
            </div>

            {/* Arrows are for mouse users; on phones you swipe */}
            {canScrollLeft && (
                <button
                    onClick={() => scroll(-1)}
                    aria-label={`Scroll ${label} left`}
                    className="absolute top-1/2 left-0 z-10 hidden -translate-y-1/2 rounded-full bg-black/70 p-2 text-white shadow-lg hover:bg-black/90 sm:block"
                >
                    <ChevronLeft className="h-5 w-5" />
                </button>
            )}
            {canScrollRight && (
                <button
                    onClick={() => scroll(1)}
                    aria-label={`Scroll ${label} right`}
                    className="absolute top-1/2 right-0 z-10 hidden -translate-y-1/2 rounded-full bg-black/70 p-2 text-white shadow-lg hover:bg-black/90 sm:block"
                >
                    <ChevronRight className="h-5 w-5" />
                </button>
            )}
        </div>
    );
}