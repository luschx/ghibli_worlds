import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import { themedInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthSimpleLayout from '@/layouts/auth/auth-simple-layout';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <AuthSimpleLayout
            title="Forgot password"
            description="Enter your email to receive a password reset link"
            backHref={route('login')}
            backLabel="Back to log in"
        >
            <Head title="Forgot password" />

            {status && <div className="mb-4 text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">{status}</div>}

            <form onSubmit={submit}>
                <div className="grid gap-2">
                    <Label htmlFor="email">Email address</Label>
                    <Input
                        id="email"
                        type="email"
                        name="email"
                        className={themedInput}
                        autoComplete="off"
                        value={data.email}
                        autoFocus
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="email@example.com"
                    />

                    <InputError message={errors.email} />
                </div>

                <div className="mt-6 flex items-center justify-start">
                    <Button className="w-full bg-emerald-500 text-white hover:bg-emerald-600" disabled={processing}>
                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        Email password reset link
                    </Button>
                </div>
            </form>
        </AuthSimpleLayout>
    );
}