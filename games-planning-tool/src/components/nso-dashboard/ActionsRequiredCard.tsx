// AI contribution: 50%
// This page has been coded by both me and AI
// I started coding the general structure of the component and used AI to accelerate the process and get the right placement of elements
import DashboardPanel from './DashboardPanel';

type Action = { id: string; title: string; description: string };
type ActionsRequiredCardProps = { actions: Action[] };

export default function ActionsRequiredCard({
  actions,
}: ActionsRequiredCardProps) {
  if (actions.length === 0) {
    return (
      <DashboardPanel
        id="actions-heading"
        title="Actions Required"
        className="h-auto min-h-0 self-start"
      >
        <p className="mt-8 text-sm text-muted">No actions required.</p>
      </DashboardPanel>
    );
  }
  return (
    <DashboardPanel id="actions-heading" title="Actions Required">
      <div
        role="region"
        aria-labelledby="actions-heading"
        className="mt-3 h-[428px] overflow-y-auto rounded-lg pr-1"
      >
        <ol className="space-y-3">
          {actions.map((action, index) => (
            <li
              key={action.id}
              className="flex min-h-[98px] items-center gap-3 rounded-lg border border-muted/20 px-3 py-2"
            >
              <span
                aria-hidden="true"
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-bold text-surface"
              >
                {index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold">{action.title}</h3>
                <p className="mt-1 text-xs leading-5 text-muted">
                  {action.description}
                </p>
              </div>

              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-muted/30 text-foreground"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </DashboardPanel>
  );
}
