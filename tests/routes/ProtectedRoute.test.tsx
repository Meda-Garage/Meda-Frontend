import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import api from '@/lib/axios';
import ProtectedRoute from '@/routes/ProtectedRoute';
import PublicRoute from '@/routes/PublicRoute';
import { errorBody, fakeAdapter, type FakeReply } from '../helpers/mock-adapter';
import { renderWithQuery } from '../helpers/render';

const user = {
  id: 'u1',
  fullName: 'Abebe Kebede',
  phoneMasked: '+251 9•• ••• 678',
  role: 'admin',
  status: 'active',
};
const ok = (data: unknown): FakeReply => ({
  status: 200,
  data: { statusCode: 200, success: true, message: 'OK', data },
});

function renderAt(path: string) {
  return renderWithQuery(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<p>login page</p>} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<p>home page</p>} />
          <Route path="/orders" element={<p>orders page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('route guards', () => {
  const originalAdapter = api.defaults.adapter;
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
  });

  it('shows a protected page to a signed-in user', async () => {
    api.defaults.adapter = fakeAdapter(() => ok(user));
    renderAt('/orders');
    expect(await screen.findByText('orders page')).toBeInTheDocument();
  });

  it('sends a signed-out user to sign in', async () => {
    api.defaults.adapter = fakeAdapter(() => ({
      status: 401,
      data: errorBody(401, 'UNAUTHENTICATED'),
    }));
    renderAt('/orders');
    expect(await screen.findByText('login page')).toBeInTheDocument();
  });

  it('sends a signed-in user away from the sign-in page', async () => {
    api.defaults.adapter = fakeAdapter(() => ok(user));
    renderAt('/login');
    expect(await screen.findByText('home page')).toBeInTheDocument();
  });

  it('shows a retry screen when the session check fails, not the sign-in page', async () => {
    let calls = 0;
    api.defaults.adapter = fakeAdapter(() => {
      calls += 1;
      return calls === 1 ? { status: 503, data: errorBody(503, 'SERVICE_UNAVAILABLE') } : ok(user);
    });
    renderAt('/orders');

    expect(await screen.findByRole('alert')).toHaveTextContent('could not check your session');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('orders page')).toBeInTheDocument();
  });
});
