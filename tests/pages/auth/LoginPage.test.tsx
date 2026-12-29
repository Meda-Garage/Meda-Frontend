import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { QUERY_KEYS } from '@/constants';
import api from '@/lib/axios';
import LoginPage from '@/pages/auth/LoginPage';
import { errorBody, fakeAdapter, type FakeReply } from '../../helpers/mock-adapter';
import { renderWithQuery } from '../../helpers/render';

const user = {
  id: 'u1',
  fullName: 'Abebe Kebede',
  phoneMasked: '+251 9•• ••• 678',
  role: 'merchant',
  status: 'active',
};
const ok = (data: unknown): FakeReply => ({
  status: 200,
  data: { statusCode: 200, success: true, message: 'OK', data },
});

function renderLogin() {
  return renderWithQuery(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );
}

async function fillAndSubmit(phone: string, password: string) {
  await userEvent.type(screen.getByLabelText('Phone number'), phone);
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginPage', () => {
  const originalAdapter = api.defaults.adapter;
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
  });

  it('shows field errors and sends nothing for bad input', async () => {
    const adapter = fakeAdapter(() => ok({ user }));
    api.defaults.adapter = adapter;
    renderLogin();

    await fillAndSubmit('12345', 'short');

    expect(await screen.findByText('Enter a valid phone number')).toBeInTheDocument();
    expect(screen.getByText('Enter at least 8 characters')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone number')).toHaveAttribute('aria-invalid', 'true');
    expect(adapter.calls).toHaveLength(0);
  });

  it('sends the phone in E.164 and stores the user in the session cache', async () => {
    const adapter = fakeAdapter(() => ok({ user }));
    api.defaults.adapter = adapter;
    const { queryClient } = renderLogin();

    await fillAndSubmit('0912345678', 'correct-horse');

    await screen.findByRole('button', { name: 'Sign in' });
    expect(adapter.calls[0]?.url).toBe('/auth/login/password');
    expect(JSON.parse(adapter.calls[0]?.data as string)).toEqual({
      phone: '+251912345678',
      password: 'correct-horse',
    });
    expect(queryClient.getQueryData(QUERY_KEYS.SESSION)).toEqual(user);
  });

  it('shows one message for a wrong phone or password', async () => {
    api.defaults.adapter = fakeAdapter(() => ({
      status: 401,
      data: errorBody(401, 'INVALID_CREDENTIALS'),
    }));
    renderLogin();

    await fillAndSubmit('0912345678', 'wrong-password');

    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong phone number or password.');
  });

  it('shows the request id for server errors', async () => {
    api.defaults.adapter = fakeAdapter(() => ({
      status: 500,
      data: errorBody(500, 'INTERNAL_ERROR', 'req-42'),
    }));
    renderLogin();

    await fillAndSubmit('0912345678', 'correct-horse');

    expect(await screen.findByRole('alert')).toHaveTextContent('Reference: req-42');
  });

  it('does not block paste in the password field (WCAG 2.2, docs/06-frontend-ui.md 6.10)', async () => {
    api.defaults.adapter = fakeAdapter(() => ok({ user }));
    renderLogin();
    const password = screen.getByLabelText('Password');
    await userEvent.click(password);
    await userEvent.paste('pasted-password');
    expect(password).toHaveValue('pasted-password');
    expect(password).toHaveAttribute('autocomplete', 'current-password');
  });
});
