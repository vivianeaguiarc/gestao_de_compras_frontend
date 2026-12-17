import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import Home from './page';

describe('página inicial', () => {
  it('mostra o título da página', () => {
    render(<Home />);

    expect(screen.getByRole('heading', { name: 'Início' })).toBeInTheDocument();
  });
});
