import { describe, it, expect } from 'vitest';
import { page } from 'vitest/browser';
import React from 'react';
import { render } from '../../../helpers/testingRenderer';
import { LoadingContainer } from '../../components/Loaders/LoadingContainer';

const loadingMessage = 'Loading please wait...';
const content = 'Loaded Content';

describe('loading container', () => {
  it('renders loader', async () => {
    const isLoading = true;

    render(
      <LoadingContainer heading={loadingMessage} isLoading={isLoading}>
        <div>{content}</div>
      </LoadingContainer>,
    );
    await expect.element(page.getByText(loadingMessage)).toBeInTheDocument();
  });

  it('displays loaded content', async () => {
    const isLoading = false;

    render(
      <LoadingContainer heading={loadingMessage} isLoading={isLoading}>
        <div>{content}</div>
      </LoadingContainer>,
    );

    await expect.element(page.getByText(content)).toBeInTheDocument();
    await expect.element(page.getByText(loadingMessage)).not.toBeInTheDocument();
  });
});
