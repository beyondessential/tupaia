import { describe, it, expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React from 'react';
import { render } from '../../../helpers/testingRenderer';
import { Toast } from '../../components/Toast';

const exampleString = 'Success Message';
const exampleStringRegex = /success message/i;

describe('toast', () => {
  it('renders', async () => {
    render(<Toast>{exampleString}</Toast>);

    await expect.element(page.getByText(exampleStringRegex)).toBeInTheDocument();
  });

  it('disappears when the close button is clicked', async () => {
    render(<Toast>{exampleString}</Toast>);

    await expect.element(page.getByText(exampleStringRegex)).toBeVisible();

    await userEvent.click(page.getByRole('button', { name: /close/i }));

    await expect.element(page.getByText(exampleStringRegex)).not.toBeVisible();
  });

  it('disappears when the timeout is set', async () => {
    render(<Toast timeout={300}>{exampleString}</Toast>);

    await expect.element(page.getByText(exampleStringRegex)).toBeVisible();

    await expect.element(page.getByText(exampleStringRegex)).not.toBeVisible();
  });
});
