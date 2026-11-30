// AI contribution: 50% or more AI-generated
import { useState } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DonutChartCard from '../../../src/features/coc-dash/components/chart/DonutChartCard';
import { mockChartLayout } from '../../unit/coc-admin-dashboard/chartTestUtils';

beforeAll(() => {
  mockChartLayout();
});

const segments = [
  { key: 'a', label: 'Not Started', value: 3, color: '#6b7280' },
  { key: 'b', label: 'Complete', value: 7, color: '#84cc16' },
];

describe('DonutChartCard integration', () => {
  it('keeps Complete selected when the Complete chart segment is clicked', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();

    function TestDashboard() {
      const [selectedStatus, setSelectedStatus] = useState('Not Started');

      return (
        <>
          <p data-testid="selected-status">{selectedStatus}</p>

          <DonutChartCard
            title="NSO Progress"
            segments={segments}
            isSelected={selectedStatus === 'Complete'}
            onClick={() => {
              onCardClick();
              setSelectedStatus('Not Started');
            }}
            onSegmentClick={(segment) => {
              setSelectedStatus(segment.label);
            }}
          />
        </>
      );
    }

    const { container } = render(<TestDashboard />);

    const completeSegment = container.querySelector(
      'path.recharts-sector[data-recharts-item-index="1"]',
    );

    expect(completeSegment).not.toBeNull();

    await user.click(completeSegment!);

    expect(screen.getByTestId('selected-status')).toHaveTextContent('Complete');

    expect(onCardClick).not.toHaveBeenCalled();
  });
});
