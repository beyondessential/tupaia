import { describe, it, expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React from 'react';
import { render } from '../../../../helpers/testingRenderer';
import { EditableTable, EditableTableProvider } from '../../../components/Table';
import { Button } from '../../../components/Button';
import { useTableData } from '../../../../helpers/useTableData';

const columns = [
  {
    title: 'Name',
    key: 'name',
    align: 'left',
    editable: true,
  },
  {
    title: 'Surname',
    key: 'surname',
    align: 'left',
    editable: true,
  },
  {
    title: 'Email',
    key: 'email',
    align: 'left',
    editable: true,
  },
];

const EditableTableComponent = () => {
  const [tableStatus, setTableStatus] = React.useState('static');
  const { loading, data } = useTableData();

  return (
    <EditableTableProvider columns={columns} data={data} tableStatus={tableStatus}>
      <Button onClick={() => setTableStatus('editable')}>Edit</Button>
      <EditableTable isLoading={loading} />
      {tableStatus === 'editable' && (
        <>
          <Button onClick={() => setTableStatus('static')}>Cancel</Button>
          <Button type="submit" onClick={() => setTableStatus('static')}>
            Save
          </Button>
        </>
      )}
    </EditableTableProvider>
  );
};

const inputsWithValue = value =>
  [...document.querySelectorAll('input')].filter(input => input.value === value);

describe('editable table', () => {
  it('renders', async () => {
    render(<EditableTableComponent />);
    await expect.element(page.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    await expect.element(page.getByText(/loading/i)).toBeInTheDocument();

    await expect.element(page.getByText(/loading/i)).not.toBeInTheDocument();

    await expect.poll(() => page.getByRole('row').elements().length).toBe(31);
  });

  it('is editable', async () => {
    render(<EditableTableComponent />);
    const emailAddress = 'hello-world@gmail.com';

    await expect.element(page.getByText(/loading/i)).not.toBeInTheDocument();
    expect(inputsWithValue(emailAddress)).toHaveLength(0);

    // start test
    await userEvent.click(page.getByRole('button', { name: /edit/i }));
    const input = page.getByLabelText(/email/i).first();
    await userEvent.fill(input, emailAddress);
    const inputElement = input.element();
    await userEvent.click(page.getByRole('button', { name: /save/i }));
    expect(inputElement.value).toBe(emailAddress);
  });
});
