// AI Contribution: under 50% AI-Generated
import type { Season } from '../../participating-nsos-types';

export default function NsoSeasonTags({
  seasons,
}: {
  seasons?: Season[];
}) {
  if (!seasons?.length) {
    return <span className="text-muted text-xs">Unclassified</span>;
  }
  return (
    <span className="inline-flex flex-wrap gap-1">
      {seasons.map((season) => (
        <span
          key={season}
          className="rounded-full bg-burgundy/10 px-2 py-0.5 text-xs text-burgundy"
        >
          {season}
        </span>
      ))}
    </span>
  );
}
