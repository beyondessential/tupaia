import { describe, it, expect } from 'vitest';
import { page } from 'vitest/browser';
import React from 'react';
import { render } from '../utils/test-utils';
import { Header, HeaderTitle } from '../components/Header';

describe('header', () => {
  it('renders title', async () => {
    render(<Header Title={<HeaderTitle title="Title" />} />);
    await expect.element(page.getByText('Title', { exact: true })).toBeInTheDocument();
  });
});
