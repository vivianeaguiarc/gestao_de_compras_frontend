import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Remove da página o que cada teste renderizou.
afterEach(() => {
  cleanup();
});
