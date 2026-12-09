// No Substantial AI contribution
import SettingsSectionCard from '@/components/system-settings/SettingsSectionCard';

export default function LoadingParticipatingNsos() {
  return (
    <SettingsSectionCard title="Participating NSOs" showFooter={false}>
      <p role="status" className="text-muted text-sm">
        Loading participating NSOs...
      </p>
    </SettingsSectionCard>
  );
}
