import { describe, it, expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React from 'react';
import { render } from '../../../../helpers/testingRenderer';
import { UserMessage, UserMessageHeader } from '../../../components/UserMessage';

const exampleUser = {
  name: 'Dr. Sarah De Jones',
};

const message = {
  id: 'user-message-123',
  created: new Date(),
};

function renderUserMessage() {
  render(
    <UserMessage
      onUpdate={() => {}}
      onDelete={() => {}}
      Header={<UserMessageHeader user={exampleUser} dateTime={message.created} />}
      message={message}
    />,
  );
}

describe('user message', () => {
  it('renders', async () => {
    renderUserMessage();
    await expect.element(page.getByText(/sarah de jones/i)).toBeInTheDocument();
  });

  it('is editable', async () => {
    renderUserMessage();

    const newMessage =
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit Aliquam id enim id lorem porta rhoncus';

    await userEvent.click(page.getByRole('button', { name: /open/i }));
    await userEvent.click(page.getByText(/edit/i));

    const input = page.getByRole('textbox');
    await userEvent.type(input, newMessage);
    await userEvent.click(page.getByRole('button', { name: /update/i }));
    await expect.element(input).toHaveValue(newMessage);

    // Let the update finish before the test ends
    await expect.element(page.getByText(/loading/i)).not.toBeInTheDocument();
  });
});
