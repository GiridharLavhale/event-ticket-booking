import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { RequireAdmin, RequireAuth } from './guards';

const signIn = (role: 'USER' | 'ADMIN') =>
  localStorage.setItem(
    'boxoffice.session',
    JSON.stringify({ accessToken: 't', user: { id: 'u1', name: 'Test', email: 't@example.com', role } }),
  );

const renderAt = (path: string) =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route element={<RequireAuth />}>
            <Route index element={<p>Events page</p>} />
            <Route element={<RequireAdmin />}>
              <Route path="admin" element={<p>Admin page</p>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );

describe('route guards', () => {
  beforeEach(() => localStorage.clear());

  it('sends signed-out visitors to the login page', () => {
    renderAt('/');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('lets a signed-in user see protected pages', () => {
    signIn('USER');
    renderAt('/');
    expect(screen.getByText('Events page')).toBeInTheDocument();
  });

  it('keeps regular users out of the admin page', () => {
    signIn('USER');
    renderAt('/admin');
    expect(screen.getByText('Events page')).toBeInTheDocument();
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
  });

  it('lets admins into the admin page', () => {
    signIn('ADMIN');
    renderAt('/admin');
    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });
});
