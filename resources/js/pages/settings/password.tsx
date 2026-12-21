import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import SettingsShell from '@/components/settings-shell';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Head, useForm } from '@inertiajs/react';
import { Check, LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

type PasswordForm = {
    current_password: string;
    password: string;
    password_confirmation: string;
};

export default function Password() {
    const { data, setData, put, errors, processing, recentlySuccessful, reset } = useForm<PasswordForm>({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errs) => {
                if (errs.password) reset('password', 'password_confirmation');
                if (errs.current_password) reset('current_password');
            },
        });
    };

    return (
        <SettingsShell title="Password" description="Use a long, random password to keep your account secure.">
            <Head title="Password" />

            <form onSubmit={submit} className="max-w-lg space-y-5">
                <div className="grid gap-2">
                    <Label htmlFor="current_password">Current password</Label>
                    <PasswordInput
                        variant="themed"
                        id="current_password"
                        value={data.current_password}
                        onChange={(e) => setData('current_password', e.target.value)}
                        autoComplete="current-password"
                        placeholder="Current password"
                    />
                    <InputError message={errors.current_password} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="password">New password</Label>
                    <PasswordInput
                        variant="themed"
                        id="password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        autoComplete="new-password"
                        placeholder="New password"
                    />
                    <InputError message={errors.password} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="password_confirmation">Confirm new password</Label>
                    <PasswordInput
                        variant="themed"
                        id="password_confirmation"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        autoComplete="new-password"
                        placeholder="Confirm new password"
                    />
                    <InputError message={errors.password_confirmation} />
                </div>

                <div className="flex items-center gap-4">
                    <Button disabled={processing} className="bg-emerald-500 text-white hover:bg-emerald-600">
                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        Save password
                    </Button>
                    {recentlySuccessful && (
                        <span role="status" className="inline-flex items-center gap-1 text-sm text-emerald-600 dark:text-emerald-400">
                            <Check className="h-4 w-4" />
                            Saved
                        </span>
                    )}
                </div>
            </form>
        </SettingsShell>
    );
}