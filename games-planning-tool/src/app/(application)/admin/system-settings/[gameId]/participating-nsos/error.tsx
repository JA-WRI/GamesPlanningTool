// AI contribution: over 50% AI-generated
'use client';

import { useEffect } from 'react';
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';

export default function ParticipatingNsosError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('Failed to load participating NSOs:', error);
  }, [error]);

  return (
    <SettingsSectionCard title="Participating NSOs" showFooter={false}>
      <p role="alert" className="text-error text-sm">
        Could not load participating NSOs. Please try again.
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-4 rounded-md border px-4 py-2 text-sm"
      >
        Try again
      </button>
    </SettingsSectionCard>
  );
}
