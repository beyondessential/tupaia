import { describe, it, expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React from 'react';
import { render } from '../../../../helpers/testingRenderer';
import { FakeAPI } from '../../../../stories/story-utils/api';
import { AsyncAutocomplete } from '../../../components/Inputs';

const API = new FakeAPI();

const exampleName = 'Chewbacca';
const exampleNameRegex = /chewbacca/i;

const fetchOptions = async () => {
  const users = await API.get('users');
  const knownUser = { id: 'chewy', name: exampleName };
  return users.data.concat(knownUser).map(option => option.name);
};

function renderAsyncAutocomplete() {
  render(
    <AsyncAutocomplete
      fetchOptions={fetchOptions}
      placeholder="Search..."
      muiProps={{
        disablePortal: true,
      }}
    />,
  );
}

describe('asyncAutocomplete', () => {
  it('renders', async () => {
    renderAsyncAutocomplete();
    await expect.element(page.getByPlaceholder(/search/i)).toBeInTheDocument();
  });

  it('can can suggest search options', async () => {
    renderAsyncAutocomplete();

    await userEvent.type(page.getByRole('textbox'), exampleName.substring(0, 3));

    await expect.element(page.getByText(/loading/i), { timeout: 3000 }).not.toBeInTheDocument();
    await expect.element(page.getByText(exampleNameRegex), { timeout: 3000 }).toBeInTheDocument();
  });

  it('can select an option', async () => {
    renderAsyncAutocomplete();

    const input = page.getByRole('textbox');
    await userEvent.type(input, exampleName.substring(0, 3));

    await expect.element(page.getByText(/no options/i), { timeout: 3000 }).not.toBeInTheDocument();

    await userEvent.click(page.getByText(exampleNameRegex));

    await expect.element(input).toHaveValue(exampleName);
  });
});
