// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';

import { Grommet } from '../../Grommet';
import { MaskedInput } from '..';

// Kept apart from MaskedInput-test.tsx: that file loads core-js, whose
// setImmediate makes React run effect cleanups before pending timers, which
// hides this browser timing.
describe('MaskedInput unmount', () => {
  test('does not throw when unmounted while focused', async () => {
    // A slow commit, like mounting the next page on navigation, lets the
    // caret timer fire after the input is removed but before the effect
    // cleanup runs.
    const SlowPage = () => {
      React.useLayoutEffect(() => {
        const end = Date.now() + 30;
        while (Date.now() < end) {
          // keep the commit busy
        }
      }, []);
      return <div>next page</div>;
    };
    let navigate = () => {};
    const App = () => {
      const [show, setShow] = React.useState(true);
      navigate = () => React.startTransition(() => setShow(false));
      return (
        <Grommet>
          {show ? (
            <MaskedInput
              autoFocus
              a11yTitle="code"
              mask={[{ length: 6, regexp: /^[0-9]{1,6}$/ }]}
              value=""
            />
          ) : (
            <SlowPage />
          )}
        </Grommet>
      );
    };
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener('error', onError);
    const actEnvironment = (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
    try {
      render(<App />);
      expect(document.activeElement).toBe(
        screen.getByRole('textbox', { name: 'code' }),
      );

      // update outside act() so React schedules the commit and the effect
      // cleanup as separate tasks, as it does in a browser
      (globalThis as any).IS_REACT_ACT_ENVIRONMENT = false;
      navigate();
      await new Promise((resolve) => {
        setTimeout(resolve, 100);
      });
    } finally {
      (globalThis as any).IS_REACT_ACT_ENVIRONMENT = actEnvironment;
      window.removeEventListener('error', onError);
    }
    expect(screen.getByText('next page')).toBeTruthy();
    expect(errors).toEqual([]);
  });
});
