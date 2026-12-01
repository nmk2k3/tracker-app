// @lint-as: src/core/domain/bad-react.ts
// @expect: no-restricted-imports
import { useState } from 'react';

export const hook = useState;
