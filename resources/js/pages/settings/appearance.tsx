import AppearanceTabs from '@/components/appearance-tabs';
import SettingsShell from '@/components/settings-shell';
import { Head } from '@inertiajs/react';

export default function Appearance() {
    return (
        <SettingsShell title="Appearance" description="Choose light or dark.">
            <Head title="Appearance" />

            <AppearanceTabs />

            <p className="mt-4 text-xs text-slate-500">Your choice is saved on this device.</p>
        </SettingsShell>
    );
}