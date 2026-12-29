import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import UserCard from '@/components/common/UserCard';

describe('UserCard', () => {
  it('shows the name, the masked phone and the role', () => {
    render(
      <UserCard
        user={{ fullName: 'Abebe Kebede', phoneMasked: '+251 9•• ••• 678', role: 'admin' }}
      />
    );
    expect(screen.getByText('Abebe Kebede')).toBeInTheDocument();
    expect(screen.getByText('+251 9•• ••• 678')).toBeInTheDocument();
    expect(screen.getByText('admin')).toBeInTheDocument();
  });
});
