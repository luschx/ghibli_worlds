import DeleteUser from '@/components/delete-user';
import InputError from '@/components/input-error';
import SettingsShell from '@/components/settings-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import UserAvatar from '@/components/user-avatar';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Check, LoaderCircle } from 'lucide-react';
import { ChangeEvent, FormEventHandler, useEffect, useRef, useState } from 'react';

type ProfileForm = {
    name: string;
    email: string;
};

type SharedUser = { name: string; email: string; email_verified_at: string | null; avatar_url: string | null };

const MAX_PHOTO_MB = 2;

// Light by default, dark when the site is in dark mode
const themedInput =
    'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30 ' +
    'dark:border-white/15 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500 dark:focus-visible:border-emerald-400';

const secondaryBtn =
    'rounded-md border border-slate-300 px-3 py-1.5 text-sm transition hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10';

export default function Profile({ mustVerifyEmail, status }: { mustVerifyEmail: boolean; status?: string }) {
    const { auth } = usePage<{ auth: { user: SharedUser } }>().props;

    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm<ProfileForm>({
        name: auth.user.name,
        email: auth.user.email,
    });

    // Profile photo (its own form, because file uploads can't go through PATCH)
    const fileRef = useRef<HTMLInputElement>(null);
    const avatarForm = useForm<{ avatar: File | null }>({ avatar: null });
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(
        () => () => {
            if (preview) URL.revokeObjectURL(preview);
        },
        [preview],
    );

    const pickPhoto = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        avatarForm.clearErrors();

        if (!file) return;

        if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
            avatarForm.setError('avatar', `The photo must be ${MAX_PHOTO_MB} MB or smaller.`);
            e.target.value = '';
            return;
        }

        avatarForm.setData('avatar', file);
        setPreview(URL.createObjectURL(file));
    };

    const cancelPhoto = () => {
        avatarForm.reset();
        avatarForm.clearErrors();
        setPreview(null);
        if (fileRef.current) fileRef.current.value = '';
    };

    const savePhoto = () => {
        avatarForm.post(route('profile.avatar.update'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: cancelPhoto,
        });
    };

    const removePhoto = () => {
        router.delete(route('profile.avatar.destroy'), { preserveScroll: true });
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('profile.update'), { preserveScroll: true });
    };

    return (
        <SettingsShell title="Edit profile" description="Update your photo, name and email address.">
            <Head title="Edit profile" />

            {/* Profile photo */}
            <div className="mb-8 flex max-w-lg items-center gap-5 border-b border-slate-200 pb-8 dark:border-white/10">
                <UserAvatar name={auth.user.name} src={preview ?? auth.user.avatar_url} className="h-20 w-20 text-3xl" />

                <div className="min-w-0">
                    <p className="text-sm font-medium">Profile photo</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">JPG, PNG or WebP, up to {MAX_PHOTO_MB} MB.</p>

                    <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} className="hidden" />

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        {preview ? (
                            <>
                                <Button type="button" size="sm" onClick={savePhoto} disabled={avatarForm.processing} className="bg-emerald-500 text-white hover:bg-emerald-600">
                                    {avatarForm.processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                    Save photo
                                </Button>
                                <button type="button" onClick={cancelPhoto} className={secondaryBtn}>
                                    Cancel
                                </button>
                            </>
                        ) : (
                            <>
                                <button type="button" onClick={() => fileRef.current?.click()} className={secondaryBtn}>
                                    {auth.user.avatar_url ? 'Change photo' : 'Choose photo'}
                                </button>
                                {auth.user.avatar_url && (
                                    <button
                                        type="button"
                                        onClick={removePhoto}
                                        className="rounded-md px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                                    >
                                        Remove
                                    </button>
                                )}
                            </>
                        )}
                    </div>

                    <div className="mt-2">
                        <InputError message={avatarForm.errors.avatar} />
                    </div>
                </div>
            </div>

            <form onSubmit={submit} className="max-w-lg space-y-5">
                <div className="grid gap-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                        id="name"
                        className={themedInput}
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        autoComplete="name"
                        placeholder="Full name"
                    />
                    <InputError message={errors.name} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="email">Email address</Label>
                    <Input
                        id="email"
                        type="email"
                        className={themedInput}
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        autoComplete="username"
                        placeholder="email@example.com"
                    />
                    <InputError message={errors.email} />
                </div>

                {mustVerifyEmail && auth.user.email_verified_at === null && (
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                        Your email address is unverified.{' '}
                        <Link
                            href={route('verification.send')}
                            method="post"
                            as="button"
                            className="text-emerald-600 underline underline-offset-4 dark:text-emerald-400"
                        >
                            Resend the verification email
                        </Link>
                        {status === 'verification-link-sent' && (
                            <p className="mt-2 font-medium text-emerald-600 dark:text-emerald-400">A new verification link has been sent to your email.</p>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <Button disabled={processing} className="bg-emerald-500 text-white hover:bg-emerald-600">
                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        Save changes
                    </Button>
                    {recentlySuccessful && (
                        <span role="status" className="inline-flex items-center gap-1 text-sm text-emerald-600 dark:text-emerald-400">
                            <Check className="h-4 w-4" />
                            Saved
                        </span>
                    )}
                </div>
            </form>

            <div className="mt-10 border-t border-slate-200 pt-8 dark:border-white/10">
                <DeleteUser />
            </div>
        </SettingsShell>
    );
}