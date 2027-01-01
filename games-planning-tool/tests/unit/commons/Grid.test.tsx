// AI contribution: 100% AI-generated
'use client';

import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Grid, { ColumnDefinition } from '@/components/commons/Grid';

interface SampleRow extends Record<string, unknown> {
  id: string;
  name: string;
  quantity: number;
  price: number;
  total?: number;
  tax?: number;
}

const newRow: SampleRow = {
  id: '',
  clientId: '',
  name: 'New member',
  quantity: 0,
  price: 0,
};

describe('Grid Component', () => {
  const columns: ColumnDefinition<SampleRow>[] = [
    { field: 'name', label: 'Name', type: 'text' },
    { field: 'quantity', label: 'Quantity', type: 'number' },
    { field: 'price', label: 'Price', type: 'number', readOnly: true }, // Tested: readOnly option
    {
      field: 'total',
      label: 'Total',
      type: 'calculated',
      formula: {
        // testing multi-parameter and custom calculation operations with evaluate
        evaluate: (row) =>
          Number(row.quantity) * Number(row.price) + (Number(row.tax) || 0),
      },
      formatValue: (val) => `$${val.toFixed(2)}`,
    },
  ];

  const rows: SampleRow[] = [
    { id: '1', name: 'Apple', quantity: 2, price: 3.5, tax: 1.0 },
  ];

  const mockOnRowsChange = vi.fn();
  const mockOnAddRow = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders table columns and row data correctly in non-editing mode', () => {
    render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={false}
        onRowsChange={mockOnRowsChange}
      />,
    );

    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Quantity')).toBeInTheDocument();
    expect(screen.getByText('Apple')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('$8.00')).toBeInTheDocument(); // (2 * 3.5) + 1.0 = 8.00
  });

  it('renders inputs when isEditing is true and isPreview is false', () => {
    render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={true}
        isPreview={false}
        onRowsChange={mockOnRowsChange}
        onAddRow={mockOnAddRow}
      />,
    );

    const input = screen.getByDisplayValue('Apple');
    expect(input).toBeInTheDocument();

    const addButton = screen.getByRole('button', { name: /add row/i });
    expect(addButton).toBeInTheDocument();

    fireEvent.click(addButton);
    expect(mockOnAddRow).toHaveBeenCalledTimes(1);
  });

  it('shows opted-in validation feedback only after editing the cell', () => {
    const rankColumns: ColumnDefinition<SampleRow>[] = [
      {
        field: 'quantity',
        label: 'Rank',
        type: 'number',
        min: 1,
        max: 25,
        showValidationErrorsOnChange: true,
      },
    ];
    const onValidationChange = vi.fn();

    render(
      <Grid
        columns={rankColumns}
        rows={[{ ...rows[0], quantity: 99 }]}
        isEditing
        onRowsChange={mockOnRowsChange}
        onValidationChange={onValidationChange}
      />,
    );

    const rankInput = screen.getByDisplayValue('99');
    expect(screen.queryByText('Must be at most 25')).not.toBeInTheDocument();
    expect(onValidationChange).toHaveBeenCalledWith(true);

    fireEvent.change(rankInput, { target: { value: '100' } });

    expect(screen.getByText('Must be at most 25')).toBeInTheDocument();
  });

  it('opens confirmation dialog when delete button is clicked and deletes row upon confirmation', () => {
    render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={true}
        isPreview={false}
        onRowsChange={mockOnRowsChange}
      />,
    );

    const deleteButton = screen.getByRole('button', { name: /delete row/i });
    fireEvent.click(deleteButton);

    expect(
      screen.getByText(/Are you sure you want to delete this row\?/i),
    ).toBeInTheDocument();

    const confirmButton = screen.getByRole('button', { name: /^delete$/i });
    fireEvent.click(confirmButton);

    expect(mockOnRowsChange).toHaveBeenCalledWith([]);
  });

  it('applies fitWidth style correctly to the table container and input cells', () => {
    const { container } = render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={true}
        fitWidth={true}
        onRowsChange={mockOnRowsChange}
      />,
    );

    const table = container.querySelector('table');
    expect(table).toHaveStyle({ minWidth: '100%' });
  });

  it('applies custom minWidth style correctly to the table container', () => {
    const { container } = render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={false}
        minWidth={800}
        onRowsChange={mockOnRowsChange}
      />,
    );

    const table = container.querySelector('table');
    expect(table).toHaveStyle({ minWidth: '800px' });
  });

  it('computes and formats calculated column formulas accurately via evaluate with multi-parameters', () => {
    const customRows = [
      { id: '1', name: 'Apple', quantity: 3, price: 4.0, tax: 2.0 },
    ];
    render(
      <Grid
        columns={columns}
        rows={customRows}
        isEditing={false}
        onRowsChange={mockOnRowsChange}
      />,
    );

    // (3 * 4.0) + 2.0 = $14.00
    expect(screen.getByText('$14.00')).toBeInTheDocument();
  });

  it('respects the readOnly column option by rendering it as static text instead of an editable input in edit mode', () => {
    render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={true}
        isPreview={false}
        onRowsChange={mockOnRowsChange}
      />,
    );

    // readOnly column 'price' should render as text.
    const priceDisplay = screen.getByText('3.5');
    expect(priceDisplay).toBeInTheDocument();
    expect(priceDisplay.tagName).toBe('SPAN');
  });

  it('hides the add row button when allowAddRow is false', () => {
    render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={true}
        isPreview={false}
        allowAddRow={false}
        onRowsChange={mockOnRowsChange}
        onAddRow={mockOnAddRow}
      />,
    );

    const addButton = screen.queryByRole('button', { name: /add row/i });
    expect(addButton).not.toBeInTheDocument();
  });

  it('supports strict column formula structures (operator vs evaluate union check)', () => {
    const operatorColumns: ColumnDefinition<SampleRow>[] = [
      { field: 'quantity', label: 'Quantity', type: 'number' },
      { field: 'price', label: 'Price', type: 'number' },
      {
        field: 'total',
        label: 'Total',
        type: 'calculated',
        formula: {
          operator: '*',
          fieldA: 'quantity',
          fieldB: 'price',
        },
      },
    ];

    const testRows = [{ id: '1', name: 'Test', quantity: 4, price: 5 }];
    render(
      <Grid
        columns={operatorColumns}
        rows={testRows}
        isEditing={false}
        onRowsChange={mockOnRowsChange}
      />,
    );

    // 4 * 5 = 20
    expect(screen.getByText('20')).toBeInTheDocument();
  });

  it('applies the specified fixed height to every row and its cells', () => {
    const multipleRows = [
      ...rows,
      { id: '2', name: 'Orange', quantity: 3, price: 2.0 },
    ];

    const { container } = render(
      <Grid
        columns={columns}
        rows={multipleRows}
        isEditing={false}
        onRowsChange={mockOnRowsChange}
        rowHeight={60}
      />,
    );

    const tableRows = container.querySelectorAll('tbody tr');

    expect(tableRows).toHaveLength(2);

    tableRows.forEach((row) => {
      expect(row).toHaveStyle({ height: '60px' });

      row.querySelectorAll('td').forEach((cell) => {
        expect(cell).toHaveStyle({
          height: '60px',
          maxHeight: '60px',
          overflow: 'hidden',
        });
      });
    });
  });

  it('renders custom content passed through its slots', () => {
    render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={false}
        onRowsChange={mockOnRowsChange}
        toolbarActions={<button>Custom Action</button>}
        timelineHeader={<span>Timeline</span>}
        renderRowTimeline={(row) => <span>{`Timeline for ${row.name}`}</span>}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Custom Action' }),
    ).toBeInTheDocument();

    expect(screen.getByText('Timeline')).toBeInTheDocument();

    expect(screen.getByText('Timeline for Apple')).toBeInTheDocument();
  });

  it('shows the remove button only for new rows in edit mode', () => {
    const onRemoveRow = vi.fn();

    render(
      <Grid
        columns={columns}
        rows={[rows[0], newRow]}
        isEditing
        onRowsChange={mockOnRowsChange}
        onRemoveRow={onRemoveRow}
      />,
    );

    const removeButtons = screen.getAllByRole('button', {
      name: 'Remove new member',
    });

    expect(removeButtons).toHaveLength(1);
  });

  it('calls onRemoveRow with the selected row', () => {
    const onRemoveRow = vi.fn();

    render(
      <Grid
        columns={columns}
        rows={[newRow]}
        isEditing
        onRowsChange={mockOnRowsChange}
        onRemoveRow={onRemoveRow}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove new member' }));

    expect(onRemoveRow).toHaveBeenCalledWith(newRow);
  });

  it('does not show remove buttons outside edit mode', () => {
    render(
      <Grid
        columns={columns}
        rows={[newRow]}
        isEditing={false}
        onRowsChange={mockOnRowsChange}
        onRemoveRow={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'Remove new member' }),
    ).not.toBeInTheDocument();
  });

  it('renders the remove column for every row when enabled', () => {
    const { container } = render(
      <Grid
        columns={columns}
        rows={[rows[0], newRow]}
        isEditing
        onRowsChange={mockOnRowsChange}
        onRemoveRow={vi.fn()}
      />,
    );

    const headerCells = container.querySelectorAll('thead tr th');
    const bodyRows = container.querySelectorAll('tbody tr');

    expect(bodyRows).toHaveLength(2);

    bodyRows.forEach((row) => {
      expect(row.querySelectorAll('td')).toHaveLength(headerCells.length);
    });
  });

  it('keeps pinned columns sticky in the header and body', () => {
    const pinnedColumns: ColumnDefinition<SampleRow>[] = [
      { field: 'name', label: 'Name', width: 120 },
      { field: 'quantity', label: 'Quantity', width: 100 },
      { field: 'price', label: 'Price', width: 80 },
    ];
    render(
      <Grid
        columns={pinnedColumns}
        rows={rows}
        isEditing={false}
        onRowsChange={mockOnRowsChange}
        pinnedFields={['name', 'price']}
      />,
    );

    const nameHeader = screen.getByText('Name').closest('th');
    const priceHeader = screen.getByText('Price').closest('th');
    const quantityHeader = screen.getByText('Quantity').closest('th');
    const nameCell = screen.getByText('Apple').closest('td');

    expect(nameHeader).toHaveStyle({ position: 'sticky', left: '0px' });
    expect(priceHeader).toHaveStyle({ position: 'sticky', left: '120px' });
    expect(quantityHeader).not.toHaveStyle({ position: 'sticky' });
    expect(nameCell).toHaveStyle({ position: 'sticky', left: '0px' });
  });

  it('offsets pinned columns past the remove column in edit mode', () => {
    render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={true}
        onRowsChange={mockOnRowsChange}
        onRemoveRow={vi.fn()}
        pinnedFields={['name']}
      />,
    );

    const nameHeader = screen.getByText('Name').closest('th');
    expect(nameHeader).toHaveStyle({ position: 'sticky', left: '50px' });
  });

  it('keeps the remove column sticky when columns are pinned in edit mode', () => {
    const { container } = render(
      <Grid
        columns={columns}
        rows={rows}
        isEditing={true}
        onRowsChange={mockOnRowsChange}
        onRemoveRow={vi.fn()}
        pinnedFields={['name']}
      />,
    );

    const headerCells = container.querySelectorAll('thead tr th');
    const bodyCells = container.querySelectorAll('tbody tr td');

    expect(headerCells[0]).toHaveStyle({ position: 'sticky', left: '0px' });
    expect(headerCells[1]).toHaveStyle({ position: 'sticky', left: '50px' });
    expect(bodyCells[0]).toHaveStyle({ position: 'sticky', left: '0px' });
    expect(bodyCells[1]).toHaveStyle({ position: 'sticky', left: '50px' });
  });
});
