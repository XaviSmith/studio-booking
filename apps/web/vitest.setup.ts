import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Testing Library unmounts between tests on its own only when Vitest's globals are on, and they're
// off here.
afterEach(cleanup);
