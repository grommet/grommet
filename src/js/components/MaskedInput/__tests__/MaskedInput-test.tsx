// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import 'core-js/stable';
import 'regenerator-runtime/runtime';
import 'jest-styled-components';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import { axe } from 'jest-axe';
import 'jest-axe/extend-expect';
import userEvent from '@testing-library/user-event';

import { Search } from 'grommet-icons';

import { createPortal, expectPortal } from '../../../utils/portal';

import { Grommet } from '../../Grommet';
import { Keyboard } from '../../Keyboard';
import { MaskedInput } from '..';

describe('MaskedInput', () => {
  beforeEach(createPortal);

  test('should have no accessibility violations', async () => {
    const { container } = render(
      <Grommet>
        <MaskedInput name="item" a11yTitle="axe-test" />
      </Grommet>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  test('basic', () => {
    const { container } = render(
      <Grommet>
        <MaskedInput name="item" />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
  });

  test('basic renders outside grommet wrapper', () => {
    const { container } = render(<MaskedInput name="item" />);
    expect(container.firstChild).toMatchSnapshot();
  });

  test('icon', () => {
    const { container } = render(
      <Grommet>
        <MaskedInput icon={<Search />} name="item" />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
  });

  test('icon reverse', () => {
    const { container } = render(
      <Grommet>
        <MaskedInput icon={<Search />} reverse name="item" />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
  });

  test('disabled', () => {
    const { container } = render(
      <Grommet>
        <MaskedInput disabled name="item" />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
  });

  test('mask', async () => {
    const onChange = jest.fn();
    const onFocus = jest.fn();
    const { getByTestId, container } = render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          id="item"
          name="item"
          mask={[
            {
              length: [1, 2],
              options: ['aa', 'bb'],
              regexp: /^[ab][ab]$|^[ab]$/,
            },
            { fixed: '!' },
            {
              length: 1,
              regexp: /^[ab]$/,
            },
          ]}
          value="a"
          onChange={onChange}
          onFocus={onFocus}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();

    fireEvent.focus(getByTestId('test-input'));

    await waitFor(() => screen.findByText('aa'));

    expectPortal('masked-input-drop__item').toMatchSnapshot();
    expect(onChange).not.toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalled();
  });

  test('mask with long fixed', async () => {
    const onChange = jest.fn((event) => event.target.value);
    const { getByTestId, container } = render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          id="item"
          name="item"
          mask={[
            { fixed: 'https://' },
            {
              regexp: /^[ab]+$/,
            },
          ]}
          value=""
          onChange={onChange}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();

    const input = getByTestId('test-input');

    // Entering part of the fixed portion and then something that
    // matches the next portion should auto-expand the fixed portion
    fireEvent.change(input, {
      target: { value: 'hta' },
    });
    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveReturnedWith('https://a');

    // Removing all but a piece of the fixed portion should
    // leave just that part of the fixed portion (like when
    // you backspace over it)
    fireEvent.change(input, {
      target: { value: 'http' },
    });
    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveReturnedWith('http');
  });

  test('Backspace deletes the last editable character from a fixed suffix', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn((event) => event.target.value);
    render(
      <Grommet>
        <MaskedInput
          aria-label="Duration"
          mask={[{ regexp: /^\d+$/ }, { fixed: ' min' }]}
          value="345 min"
          onChange={onChange}
        />
      </Grommet>,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: 'Duration',
    });

    await user.click(input);
    await user.keyboard('{End}');
    expect(input.selectionStart).toBe(3);

    // Backspace also works when the caret moves before a select event.
    input.setSelectionRange(input.value.length, input.value.length);
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveReturnedWith('34 min');
  });

  test('End passes a fixed separator before an unfilled editable part', async () => {
    const user = userEvent.setup();
    render(
      <Grommet>
        <MaskedInput
          aria-label="Duration"
          mask={[{ regexp: /^\d+$/ }, { fixed: ' min ' }, { regexp: /^\d+$/ }]}
          value="345 min "
        />
      </Grommet>,
    );
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: 'Duration',
    });

    await user.click(input);
    await user.keyboard('{End}');

    expect(input.selectionStart).toBe(input.value.length);
  });

  test('option via mouse', async () => {
    const onChange = jest.fn((event) => event.target.value);
    const { getByTestId, container } = render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          plain
          size="large"
          id="item"
          name="item"
          mask={[
            {
              length: [1, 2],
              options: ['aa', 'bb'],
              regexp: /^[ab][ab]$|^[ab]$/,
            },
            { fixed: '!' },
          ]}
          onChange={onChange}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
    fireEvent.focus(getByTestId('test-input'));

    const option = await waitFor(() => screen.getByText('aa'));

    expectPortal('masked-input-drop__item').toMatchSnapshot();

    fireEvent.click(option);
    expect(container.firstChild).toMatchSnapshot();
    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveReturnedWith('aa!');
  });

  test('option via keyboard', async () => {
    const onChange = jest.fn((event) => event.target.value);
    const { getByTestId, container } = render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          id="item"
          name="item"
          mask={[
            {
              length: [1, 2],
              options: ['aa', 'bb'],
              regexp: /^[ab][ab]$|^[ab]$/,
            },
            { fixed: '!' },
          ]}
          onChange={onChange}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();

    const input = getByTestId('test-input');
    fireEvent.focus(input);

    await waitFor(() => screen.getByText('aa'));

    // pressing enter here nothing will happen
    fireEvent.keyDown(input, { keyCode: 13 }); // enter
    fireEvent.keyDown(input, { keyCode: 40 }); // down
    fireEvent.keyDown(input, { keyCode: 40 }); // down
    fireEvent.keyDown(input, { keyCode: 38 }); // up
    fireEvent.keyDown(input, { keyCode: 13 }); // enter
    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveReturnedWith('aa!');
  });

  test('should not enable to type beyond options via keyboard', async () => {
    const user = userEvent.setup();

    const onChange = jest.fn((event) => event.target.value);
    render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          id="item"
          name="item"
          mask={[
            {
              options: ['aaa', 'aba', 'abb'],
              regexp: /\w$/,
            },
          ]}
          onChange={onChange}
        />
      </Grommet>,
    );

    await user.type(screen.getByRole('combobox'), 'abbb');

    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveReturnedWith('abb');
  });

  test('restrictToOptions=false allows typing beyond options', async () => {
    const user = userEvent.setup();

    const onChange = jest.fn((event) => event.target.value);
    render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          id="item"
          name="item"
          mask={[
            {
              restrictToOptions: false,
              options: ['aaa', 'aba', 'abb'],
              regexp: /\w$/,
            },
          ]}
          onChange={onChange}
        />
      </Grommet>,
    );

    await user.type(screen.getByRole('combobox'), 'abbb');

    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveReturnedWith('abbb');
  });

  test('Escape events should propagate if there is no drop', () => {
    const callback = jest.fn();
    const { getByTestId } = render(
      <Grommet>
        <Keyboard onEsc={callback}>
          <MaskedInput data-testid="test-input" id="item" name="item" />
        </Keyboard>
      </Grommet>,
    );

    fireEvent.change(getByTestId('test-input'), {
      target: { value: ' ' },
    });
    fireEvent.keyDown(getByTestId('test-input'), {
      key: 'Esc',
      keyCode: 27,
      which: 27,
    });
    expect(callback).toHaveBeenCalled();
  });

  test('next and previous without options', () => {
    const onChange = jest.fn();
    const { getByTestId, container } = render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          id="item"
          name="item"
          mask={[
            {
              length: [1, 2],
              regexp: /^[ab][ab]$|^[ab]$/,
            },
            { fixed: '!' },
          ]}
          onChange={onChange}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();

    const input = getByTestId('test-input');
    fireEvent.focus(input);

    fireEvent.keyDown(input, { keyCode: 40 });
    fireEvent.keyDown(input, { keyCode: 40 });
    fireEvent.keyDown(input, { keyCode: 38 });
    fireEvent.keyDown(input, { keyCode: 13 }); // enter
    expect(onChange).not.toHaveBeenCalled();
    expect(container.firstChild).toMatchSnapshot();
  });

  test('event target props are available option via mouse', async () => {
    const onChangeMock = jest.fn((event) => {
      const {
        target: { value, id, name },
      } = event;
      return { target: { id, value, name } };
    });
    const { getByTestId, container } = render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          plain
          size="large"
          id="item"
          name="item"
          mask={[
            {
              length: [1, 2],
              options: ['aa', 'bb'],
              regexp: /^[ab][ab]$|^[ab]$/,
            },
            { fixed: '!' },
          ]}
          onChange={onChangeMock}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();

    fireEvent.focus(getByTestId('test-input'));

    const option = await waitFor(() => screen.getByText('aa'));

    expectPortal('masked-input-drop__item').toMatchSnapshot();

    fireEvent.click(option);
    expect(container.firstChild).toMatchSnapshot();
    expect(onChangeMock).toHaveBeenCalled();
    expect(onChangeMock).toHaveReturnedWith(
      expect.objectContaining({
        target: expect.objectContaining({
          id: 'item',
          name: 'item',
          value: 'aa!',
        }),
      }),
    );
  });

  test('event target props are available option via keyboard', async () => {
    const onChangeMock = jest.fn((event) => {
      const {
        target: { value, id, name },
      } = event;
      return { target: { id, value, name } };
    });
    const { getByTestId, container } = render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          id="item"
          name="item"
          size="medium"
          mask={[
            {
              length: [1, 2],
              options: ['aa', 'bb'],
              regexp: /^[ab][ab]$|^[ab]$/,
            },
            { fixed: '!' },
          ]}
          onChange={onChangeMock}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();

    const input = getByTestId('test-input');
    fireEvent.focus(input);

    await waitFor(() => screen.getByText('aa'));

    // pressing enter here nothing will happen
    fireEvent.keyDown(input, { keyCode: 13 }); // enter
    expect(onChangeMock).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { keyCode: 40 }); // down
    fireEvent.keyDown(input, { keyCode: 40 }); // down
    fireEvent.keyDown(input, { keyCode: 38 }); // up
    fireEvent.keyDown(input, { keyCode: 13 }); // enter
    expect(onChangeMock).toHaveBeenCalled();
    expect(onChangeMock).toHaveBeenCalledTimes(1);
    expect(onChangeMock).toHaveReturnedWith(
      expect.objectContaining({
        target: expect.objectContaining({
          id: 'item',
          name: 'item',
          value: 'aa!',
        }),
      }),
    );
  });

  test('applies custom global.hover theme to options', async () => {
    const customTheme = {
      global: {
        hover: {
          background: {
            color: 'lightgreen',
          },
          color: {
            dark: 'lightgrey',
            light: 'brand',
          },
        },
      },
    };

    const onChange = jest.fn((event) => event.target.value);
    const { getByTestId, container } = render(
      <Grommet theme={customTheme}>
        <MaskedInput
          data-testid="test-input"
          plain
          size="large"
          id="item"
          name="item"
          mask={[
            {
              length: [1, 2],
              options: ['aa', 'bb', 'cc'],
              regexp: /^[ab][ab]$|^[ab]$/,
            },
            { fixed: '!' },
          ]}
          onChange={onChange}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
    fireEvent.focus(getByTestId('test-input'));

    await waitFor(() => screen.getByText('aa'));

    const optionButton = screen.getByText('bb').closest('button');
    if (optionButton) {
      fireEvent.mouseOver(optionButton);
      expect(optionButton).toMatchSnapshot();
    }
  });

  test('with no mask', async () => {
    const onChange = jest.fn((event) => event.target.value);
    const { getByTestId, container } = render(
      <Grommet>
        <MaskedInput
          data-testid="test-input"
          plain
          size="large"
          id="item"
          name="item"
          onChange={onChange}
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
    fireEvent.change(getByTestId('test-input'), { target: { value: 'aa' } });

    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveReturnedWith('aa');
  });

  test('custom theme', async () => {
    const customTheme = {
      maskedInput: {
        container: {
          extend: 'svg { fill: red; stroke: red; }',
        },
      },
    };

    const { container } = render(
      <Grommet theme={customTheme}>
        <MaskedInput
          data-testid="test-input"
          size="large"
          id="item"
          icon={<Search />}
          name="item"
        />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
  });

  test('textAlign end', () => {
    const { container } = render(
      <Grommet>
        <MaskedInput value="1234" textAlign="end" />
      </Grommet>,
    );

    expect(container.firstChild).toMatchSnapshot();
  });

  test('custom theme input font size', () => {
    const { container } = render(
      <Grommet theme={{ global: { input: { font: { size: '16px' } } } }}>
        <MaskedInput />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
  });

  test('renders size', () => {
    const { container } = render(
      <Grommet>
        <MaskedInput size="xsmall" />
        <MaskedInput size="small" />
        <MaskedInput size="medium" />
        <MaskedInput size="large" />
        <MaskedInput size="xlarge" />
        <MaskedInput size="xxlarge" />
        <MaskedInput size="2xl" />
        <MaskedInput size="3xl" />
        <MaskedInput size="4xl" />
        <MaskedInput size="5xl" />
        <MaskedInput size="6xl" />
        <MaskedInput size="16px" />
        <MaskedInput size="1rem" />
        <MaskedInput size="100%" />
      </Grommet>,
    );
    expect(container.children).toMatchSnapshot();
  });

  test('renders a11yTitle and aria-label', () => {
    const { container, getByLabelText } = render(
      <Grommet>
        <MaskedInput a11yTitle="masked-input-test" name="item" />
        <MaskedInput aria-label="masked-input-test-2" name="item" />
      </Grommet>,
    );
    expect(getByLabelText('masked-input-test')).toBeTruthy();
    expect(getByLabelText('masked-input-test-2')).toBeTruthy();
    expect(container.firstChild).toMatchSnapshot();
  });

  test('match icon size to size prop when theme.icon.matchSize is true', () => {
    const theme = {
      icon: {
        matchSize: true,
      },
    };

    const { asFragment } = render(
      <Grommet theme={theme}>
        <MaskedInput size="small" placeholder="mm/dd/yyyy" />
        <MaskedInput placeholder="mm/dd/yyyy" />
        <MaskedInput size="large" placeholder="mm/dd/yyyy" />
      </Grommet>,
    );
    expect(asFragment()).toMatchSnapshot();
  });
});
