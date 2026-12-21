type Props = {
    name: string;
    src?: string | null;
    /** Size and text size, e.g. "h-8 w-8 text-sm" */
    className?: string;
};

export default function UserAvatar({ name, src, className = 'h-8 w-8 text-sm' }: Props) {
    const base = `shrink-0 rounded-full ${className}`;

    if (src) {
        return <img src={src} alt="" className={`${base} object-cover`} />;
    }

    return <div className={`${base} flex items-center justify-center bg-emerald-500 font-bold text-white`}>{name.charAt(0).toUpperCase()}</div>;
}