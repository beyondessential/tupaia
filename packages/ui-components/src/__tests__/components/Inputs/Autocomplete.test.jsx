import { describe, it, expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React from 'react';
import { render } from '../../../../helpers/testingRenderer';
import { Autocomplete } from '../../../components/Inputs';

const exampleCountry = 'Vanuatu';
const exampleCountryRegex = /vanuatu/i;

const options = [
  { id: 1, name: 'Tonga' },
  { id: 2, name: 'Samoa' },
  { id: 3, name: 'American Samoa' },
  { id: 4, name: 'Fiji' },
  { id: 5, name: 'Vanuatu' },
  { id: 6, name: 'Australia' },
  { id: 7, name: 'Cook Islands' },
  { id: 8, name: 'Tokelau' },
  { id: 9, name: 'Kiribati' },
  { id: 10, name: 'Venezuela' },
];

function renderAutocomplete() {
  render(
    <Autocomplete
      label="Autocomplete"
      options={options.map(option => option.name)}
      placeholder="Search..."
      muiProps={{
        disablePortal: true,
      }}
    />,
  );
}

describe('autocomplete', () => {
  it('renders', async () => {
    renderAutocomplete();
    await expect.element(page.getByPlaceholder(/search/i)).toBeInTheDocument();
  });

  it('can can suggest search options', async () => {
    renderAutocomplete();

    await userEvent.type(page.getByRole('textbox'), exampleCountry.substring(0, 3));

    await expect.element(page.getByText(exampleCountryRegex)).toBeInTheDocument();
  });

  it('can select an option', async () => {
    renderAutocomplete();

    const input = page.getByRole('textbox');
    await userEvent.type(input, exampleCountry.substring(0, 3));

    await userEvent.click(page.getByText(exampleCountryRegex));

    await expect.element(input).toHaveValue(exampleCountry);
  });
});
