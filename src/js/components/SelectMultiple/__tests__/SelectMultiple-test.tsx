// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React, { useState } from 'react';
import {
  act,
  render,
  screen,
  fireEvent,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import 'jest-axe/extend-expect';
import 'regenerator-runtime/runtime';
import 'jest-styled-components';
import '@testing-library/jest-dom';
import { createPortal, expectPortal } from '../../../utils/portal';

import { Grommet } from '../..';
import { Box } from '../../Box';
import { Button } from '../../Button';
import { Text } from '../../Text';
import { Form } from '../../Form';
import { FormField } from '../../FormField';
import { SelectMultiple } from '..';

const TestOnSearch = () => {
  const [dropOptions, setDropOptions] = useState(['a', 'b']);
  return (
    <SelectMultiple
      onSearch={() => setDropOptions(['c'])}
      options={dropOptions}
    />
  );
};

const defaultOptions = [
  'Apple',
  'Orange',
  'Banana',
  'Grape',
  'Melon',
  'Strawberry',
  'Kiwi',
  'Mango',
  'Raspberry',
  'Rhubarb',
];

const TestManyOptions = () => {
  const [options, setOptions] = useState(defaultOptions);
  const [valueMultiple, setValueMultiple] = useState([]);
  return (
    <Grommet>
      <SelectMultiple
        options={options}
        value={valueMultiple}
        placeholder="Select"
        onSearch={(text) => {
          const escapedText = text.replace(/[-\\^$*+?.()|[\]{}]/g, '\\$&');
          const exp = new RegExp(escapedText, 'i');
          setOptions(defaultOptions.filter((o) => exp.test(o)));
        }}
        onClose={() => setOptions(defaultOptions)}
        onChange={({ value }) => {
          setValueMultiple(value);
        }}
      />
    </Grommet>
  );
};

const TestObj = () => {
  const [value, setValue] = useState([
    { value: 'one', label: 'a' },
    { value: 'two', label: 'b' },
    { value: 'tree', label: 'c' },
  ]);
  return (
    <Grommet>
      <SelectMultiple
        showSelectedInline
        options={[
          { value: 'one', label: 'a' },
          { value: 'two', label: 'b' },
          { value: 'tree', label: 'c' },
          { value: 'four', label: 'd' },
        ]}
        labelKey="label"
        value={value}
        onChange={({ selected }) => setValue(selected)}
      />
    </Grommet>
  );
};

// useFakeTimers() is global in scope for the test file.
// Restore real timers so other tests that rely on real timers won't hang or timeout.
afterEach(() => {
  jest.useRealTimers();
});

describe('SelectMultiple', () => {
  test('should not have accessibility violations', async () => {
    const { container } = render(
      <Grommet>
        <SelectMultiple options={['one', 'two', 'three']} a11yTitle="test" />
      </Grommet>,
    );
    const results = await axe(container, {
      rules: {
        /* This rule is flagged because Select is built using a
        TextInput within a DropButton. According to Dequeue and
        WCAG 4.1.2 "interactive controls must not have focusable
        descendants". Jest-axe is assuming that the input is focusable
        and since the input is a descendant of the button the rule is
        flagged. However, the TextInput is built so that it is read
        only and cannot receive focus. Select is accessible
        according to the WCAG specification, but jest-axe is flagging
        it so we are disabling this rule. */
        'nested-interactive': { enabled: false },
      },
    });
    expect(container.firstChild).toMatchSnapshot();
    expect(results).toHaveNoViolations();
  });

  test('drop Done button closes and preserves selections', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <Grommet>
        <SelectMultiple
          a11yTitle="Choices"
          options={['one', 'two']}
          showDoneButton
          onClose={onClose}
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', { name: /Choices/ });
    await user.click(trigger);
    const listbox = await screen.findByRole('listbox');
    const done = screen.getByRole('button', { name: 'Done with selections' });
    expect(listbox).not.toContainElement(done);
    await user.click(screen.getByRole('option', { name: /one not selected/ }));
    await user.click(done);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
    await user.click(trigger);
    expect(
      await screen.findByRole('option', { name: /one selected/ }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  test('header Done stays beside Select All and closes with the keyboard', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <Grommet>
        <SelectMultiple
          a11yTitle="Choices"
          options={['one', 'Done option']}
          showDoneButton="header"
          messages={{ done: 'Done' }}
          onClose={onClose}
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', { name: /Choices/ });
    await user.click(trigger);
    await user.click(
      await screen.findByRole('option', { name: /one not selected/ }),
    );
    const done = screen.getByRole('button', { name: 'Done' });
    const clear = screen.getByRole('button', { name: /clear all/i });
    expect(done.parentElement).toBe(clear.parentElement);
    expect(screen.getByRole('listbox')).not.toContainElement(done);
    await user.tab({ shift: true });
    expect(done).toHaveFocus();
    await user.keyboard('d');
    expect(done).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
    await user.click(trigger);
    expect(
      await screen.findByRole('option', { name: /one selected/ }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  test('header Done is accessible and works without options', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <Grommet>
        <SelectMultiple
          a11yTitle="Choices"
          options={[]}
          showDoneButton="header"
          onClose={onClose}
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', { name: /Choices/ });
    await user.click(trigger);
    const done = await screen.findByRole('button', {
      name: 'Done with selections',
    });
    const results = await axe(document.body, {
      rules: {
        'nested-interactive': { enabled: false },
        region: { enabled: false },
      },
    });
    expect(results).toHaveNoViolations();
    await user.click(done);
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(trigger).toHaveFocus());
    await user.click(trigger);
    await user.tab();
    expect(done).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Done with selections' }),
    ).toHaveFocus();
    await user.keyboard(' ');
    expect(onClose).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  test('header Done is not rendered for inline options', async () => {
    const user = userEvent.setup();
    render(
      <Grommet>
        <SelectMultiple
          a11yTitle="Choices"
          options={['one']}
          optionsPresentation="inline"
          showDoneButton="header"
        />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: /Choices/ }));
    expect(screen.getByRole('listbox')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Done with selections' }),
    ).not.toBeInTheDocument();
  });

  test('drop Done button supports a custom message', async () => {
    const user = userEvent.setup();
    render(
      <Grommet>
        <SelectMultiple
          a11yTitle="Choices"
          options={['one', 'two']}
          showDoneButton
          messages={{ done: 'Finish' }}
        />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: /Choices/ }));
    const done = await screen.findByRole('button', { name: 'Finish' });
    await user.click(done);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('inline options remain expanded through selection and form interaction', async () => {
    const user = userEvent.setup();
    render(
      <Grommet>
        <SelectMultiple
          a11yTitle="Choices"
          options={['one', 'two']}
          optionsPresentation="inline"
          showDoneButton
        />
        <Button label="Continue" />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', { name: /Choices/ });
    await user.click(trigger);

    const listbox = screen.getByRole('listbox');
    expect(
      screen.queryByRole('button', { name: 'Done with selections' }),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', listbox.id);

    await user.click(screen.getByRole('option', { name: /one not selected/ }));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('option', { name: /one selected/ }),
    ).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByRole('listbox')).toBeVisible();

    await user.click(screen.getByRole('option', { name: /two not selected/ }));
    const selectedOption = screen.getByRole('option', { name: /two selected/ });
    fireEvent.keyDown(selectedOption, {
      key: 'Escape',
      keyCode: 27,
      which: 27,
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);

    await user.click(trigger);
    expect(
      screen.getByRole('option', { name: /one selected/ }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  test('showSelectedInline remains independent of inline option presentation', async () => {
    const user = userEvent.setup();
    render(
      <Grommet>
        <SelectMultiple
          a11yTitle="Choices"
          options={['one', 'two']}
          optionsPresentation="inline"
          showSelectedInline
          value={['one']}
        />
      </Grommet>,
    );

    expect(screen.getByRole('option', { name: /one selected/ })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Choices/ }));
    expect(
      screen.getByRole('listbox', { name: 'list of options' }),
    ).toBeVisible();
  });

  test('defaultValue', () => {
    const { container } = render(
      <Grommet>
        <SelectMultiple options={['one', 'two']} defaultValue={['one']} />,
      </Grommet>,
    );

    expect(container.firstChild).toMatchSnapshot();
  });

  test('renders selectMultiple outside grommet wrapper', () => {
    const { container } = render(<SelectMultiple options={['one', 'two']} />);
    expect(container.firstChild).toMatchSnapshot();
  });

  test('children', () => {
    const { container } = render(
      <Grommet>
        <SelectMultiple options={[{ test: 'one' }, { test: 'two' }]}>
          {(option) => <span>{option.test}</span>}
        </SelectMultiple>
      </Grommet>,
    );

    expect(container.firstChild).toMatchSnapshot();
  });

  test('placeholder', () => {
    const { container } = render(
      <Grommet>
        <SelectMultiple
          help={<Text>help text</Text>}
          options={[{ test: 'one' }, { test: 'two' }]}
          placeholder="placeholder text"
        />
      </Grommet>,
    );

    expect(container.firstChild).toMatchSnapshot();
  });

  test('disabled', () => {
    const { container } = render(
      <Grommet>
        <SelectMultiple options={[1, 2]} disabled />
      </Grommet>,
    );

    expect(container.firstChild).toMatchSnapshot();
  });

  test('Value should be of same order as the order of selection', async () => {
    // Mock scrollIntoView since JSDOM doesn't do layout.
    // https://github.com/jsdom/jsdom/issues/1695#issuecomment-449931788
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    const user = userEvent.setup();
    const onChange = jest.fn();
    const Test = () => {
      const [valueMultiple, setValueMultiple] = useState([]);
      return (
        <Grommet>
          <SelectMultiple
            options={defaultOptions}
            value={valueMultiple}
            onChange={({ value }) => {
              setValueMultiple(value);
              onChange(value);
            }}
          />
        </Grommet>
      );
    };
    render(<Test />);
    // open SelectMultiple
    await user.click(screen.getByRole('button', { name: /Open Drop/i }));
    // click all the options
    await user.click(screen.getByRole('option', { name: /Apple/i }));
    await user.click(screen.getByRole('option', { name: /Orange/i }));
    await user.click(screen.getByRole('option', { name: /Banana/i }));

    expect(onChange).toHaveBeenCalledWith(['Apple', 'Orange', 'Banana']);
  });

  test('showSelectionInline', async () => {
    // Mock scrollIntoView since JSDOM doesn't do layout.
    // https://github.com/jsdom/jsdom/issues/1695#issuecomment-449931788
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    const user = userEvent.setup();
    const open = jest.fn();
    const close = jest.fn();
    const { container } = render(
      <Grommet>
        <SelectMultiple
          onOpen={open}
          onClose={close}
          options={[0, 1, 2]}
          showSelectedInline
        />
      </Grommet>,
    );
    // open SelectMultiple
    await user.click(screen.getByRole('button', { name: /Open Drop/i }));
    expect(open).toHaveBeenCalled();

    // click all the options
    await user.click(screen.getByRole('option', { name: /0/i }));
    await user.click(screen.getByRole('option', { name: /1/i }));
    await user.click(screen.getByRole('option', { name: /2/i }));

    // close SelectMultiple
    await user.click(screen.getByRole('button', { name: /Close Select/i }));
    expect(close).toHaveBeenCalled();

    // all options should be visible when drop is closed
    expect(container.firstChild).toMatchSnapshot();
  });

  test('showSelectionInline with children', async () => {
    // Mock scrollIntoView since JSDOM doesn't do layout.
    // https://github.com/jsdom/jsdom/issues/1695#issuecomment-449931788
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    const user = userEvent.setup();
    const { container } = render(
      <Grommet>
        <SelectMultiple options={[0, 1, 2]} showSelectedInline>
          {(option, state) => (
            <Box pad="small" background={state.active ? 'active' : undefined}>
              {option}
            </Box>
          )}
        </SelectMultiple>
      </Grommet>,
    );
    // open SelectMultiple
    await user.click(screen.getByRole('button', { name: /Open Drop/i }));
    // click all the options
    await user.click(screen.getByRole('option', { name: /0/i }));
    await user.click(screen.getByRole('option', { name: /1/i }));
    await user.click(screen.getByRole('option', { name: /2/i }));
    // close SelectMultiple
    await user.click(screen.getByRole('button', { name: /Close Select/i }));
    // all options should be visible when drop is closed
    expect(container.firstChild).toMatchSnapshot();
    // unselect option at input level
    await user.click(screen.getByRole('option', { name: /0/i }));
    await user.click(screen.getByRole('option', { name: /2/i }));
    await user.click(screen.getByRole('option', { name: /1/i }));
    // options should no longer be visible after unselecting them
    expect(container.firstChild).toMatchSnapshot();
  });

  test('showSelectionInline with disabled options', () => {
    // Mock scrollIntoView since JSDOM doesn't do layout.
    // https://github.com/jsdom/jsdom/issues/1695#issuecomment-449931788
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    const { container } = render(
      <Grommet>
        <SelectMultiple
          options={['one', 'two', 'three']}
          disabled={['one']}
          value={['one']}
          showSelectedInline
        />
      </Grommet>,
    );

    expect(container.firstChild).toMatchSnapshot();
  });

  test('keyboard interactions', () => {
    // Mock scrollIntoView since JSDOM doesn't do layout.
    // https://github.com/jsdom/jsdom/issues/1695#issuecomment-449931788
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    jest.useFakeTimers();
    const { container } = render(
      <Grommet>
        <SelectMultiple options={['one', 'two', 'three', 'four']} limit={2} />
      </Grommet>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Open Drop/i }));
    act(() => jest.advanceTimersByTime(200));
    const input = screen.getByRole('listbox');
    fireEvent.keyDown(input, { keyCode: 13 }); // enter
    fireEvent.keyDown(input, { keyCode: 40 }); // down
    fireEvent.keyDown(input, { keyCode: 40 }); // down
    fireEvent.keyDown(input, { keyCode: 38 }); // up
    fireEvent.keyDown(input, { keyCode: 13 }); // enter

    expect(container.firstChild).toMatchSnapshot();
  });

  test('valueKey and labelKey', () => {
    const { container } = render(
      <Grommet>
        <SelectMultiple
          showSelectedInline
          options={[
            { value: 'one', label: 'a' },
            { value: 'two', label: 'b' },
          ]}
          valueKey={{
            key: 'value',
            reduce: true,
          }}
          labelKey="label"
          value={['one']}
        />
      </Grommet>,
    );

    expect(container.firstChild).toMatchSnapshot();
  });

  test('test inline click on object', async () => {
    render(<TestObj />);
    const user = userEvent.setup();
    expect(screen.getByRole('option', { name: /a selected/ })).toBeVisible();
    expect(screen.getByRole('option', { name: /b selected/ })).toBeVisible();
    expect(screen.getByRole('option', { name: /c selected/ })).toBeVisible();

    await user.click(screen.getByRole('option', { name: /c selected/ }));

    expect(screen.getByRole('option', { name: /a selected/ })).toBeVisible();
    expect(screen.getByRole('option', { name: /b selected/ })).toBeVisible();
    expect(screen.queryByRole('option', { name: /c selected/ })).toBeNull();
  });

  test('search', async () => {
    const user = userEvent.setup();
    const onSearch = jest.fn();
    render(
      <Grommet>
        <SelectMultiple
          showSelectedInline
          options={['one', 'two', 'three', 'four']}
          onSearch={onSearch}
          limit={1}
        />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: /Open Drop/i }));
    const input = screen.getByRole('searchbox');
    await user.type(input, 'th');

    expect(onSearch).toHaveBeenCalledWith(expect.stringMatching(/^th/));
  });

  test('null value', () => {
    const { asFragment } = render(
      <Grommet>
        {/* @ts-ignore */}
        <SelectMultiple options={['a', 'b']} value={null} />
      </Grommet>,
    );

    expect(asFragment()).toMatchSnapshot();
  });

  test('object value', () => {
    render(
      <Grommet>
        <SelectMultiple
          showSelectedInline
          options={[
            { label: 'a', value: 1 },
            { label: 'b', value: 2 },
          ]}
          labelKey="label"
          valueKey="value"
          value={[{ label: 'a', value: 1 }]}
        />
      </Grommet>,
    );
    expect(screen.getByRole('option', { name: /a selected/ })).toBeVisible();
  });

  test('search with select and clear', () => {
    render(<TestManyOptions />);

    // open drop
    fireEvent.click(screen.getByRole('button', { name: /Select/ }));
    const search = screen.getByRole('searchbox', { name: /Search/ });
    const selectAll = screen.getByRole('button', { name: /Select all/ });
    // search
    fireEvent.change(search, { target: { value: 'p' } });
    // select all
    fireEvent.click(selectAll);

    expect(
      screen.queryByRole('option', { name: /Apple selected/ }),
    ).not.toBeNull();
    expect(
      screen.queryByRole('option', { name: /Grape selected/ }),
    ).not.toBeNull();
    expect(
      screen.queryByRole('option', { name: /Raspberry selected/ }),
    ).not.toBeNull();

    // search
    fireEvent.change(search, { target: { value: 'w' } });
    // select all
    fireEvent.click(selectAll);
    expect(
      screen.queryByRole('option', { name: /Strawberry selected/ }),
    ).not.toBeNull();
    expect(
      screen.queryByRole('option', { name: /Kiwi selected/ }),
    ).not.toBeNull();

    // search
    fireEvent.change(search, { target: { value: 'b' } });
    // Clear
    fireEvent.click(screen.getByRole('button', { name: /Clear all/ }));
    // clear search
    fireEvent.change(search, { target: { value: '' } });
    expect(
      screen.queryByRole('option', { name: /Grape selected/ }),
    ).not.toBeNull();
    expect(
      screen.queryByRole('option', { name: /Strawberry selected/ }),
    ).toBeNull();
  });

  test('should display custom messages', async () => {
    const user = userEvent.setup();
    const defaultOptions = [
      'Apple',
      'Orange',
      'Banana',
      'Grape',
      'Melon',
      'Strawberry',
      'Kiwi',
      'Mango',
      'Raspberry',
      'Rhubarb',
    ];
    const Test = () => {
      const [options, setOptions] = useState(defaultOptions);
      const [valueMultiple, setValueMultiple] = useState([]);
      return (
        <Grommet>
          <SelectMultiple
            options={options}
            value={valueMultiple}
            placeholder="Select"
            onClose={() => setOptions(defaultOptions)}
            onChange={({ value }) => {
              setValueMultiple(value);
            }}
            messages={{
              clearAll: 'Clear ALL',
              summarizedValue: 'Multiple Selected',
              selected: '{selected} SELECTED',
              selectedOfTotal: '{selected} of {total} SELECTED',
              selectAll: 'Select ALL',
            }}
          />
        </Grommet>
      );
    };
    const { asFragment } = render(<Test />);

    await user.click(screen.getByRole('button', { name: /Select/ }));
    await user.click(screen.getByRole('option', { name: /Apple/i }));
    await user.click(screen.getByRole('option', { name: /Banana/i }));
    await user.click(screen.getByRole('option', { name: /Grape/i }));
    expect(asFragment()).toMatchSnapshot();

    await user.click(screen.getByRole('button', { name: /Clear ALL/i }));
    expect(asFragment()).toMatchSnapshot();

    await user.click(screen.getByRole('button', { name: /Select ALL/i }));
    expect(asFragment()).toMatchSnapshot();
  });

  test('additional options onSearch', () => {
    jest.useFakeTimers();
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    render(
      <Grommet>
        <TestOnSearch />
      </Grommet>,
    );
    // open SelectMultiple
    fireEvent.click(screen.getByRole('button', { name: /Open Drop/i }));
    // search for 'c'
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'c' },
    });
    act(() => jest.advanceTimersByTime(200)); // wait for options to update
    // select 'c'
    fireEvent.click(screen.getByRole('option', { name: /c not selected/i }));
    // expect option 'c' to be selected
    expect(screen.queryByRole('option', { name: /c selected/ })).not.toBeNull();
  });
});

describe('SelectMultiple with portal', () => {
  window.scrollTo = jest.fn();
  beforeEach(createPortal);

  test('disabled option', () => {
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    render(
      <Grommet>
        <SelectMultiple
          id="test-select__drop"
          options={[0, 1, 2]}
          disabled={[1]}
          sortSelectedOnClose
        />
      </Grommet>,
    );
    // open SelectMultiple
    fireEvent.click(screen.getByRole('button', { name: /Open Drop/i }));
    // try to click all the options
    fireEvent.click(screen.getByRole('option', { name: /0/i }));
    fireEvent.click(screen.getByRole('option', { name: /1/i }));
    fireEvent.click(screen.getByRole('option', { name: /2/i }));

    // only 2 options should be selected (0 and 2)
    expectPortal('test-select__drop').toMatchSnapshot();
  });

  test('limit', () => {
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    render(
      <Grommet>
        <SelectMultiple id="test-select__drop" options={[0, 1, 2]} limit={2} />
      </Grommet>,
    );
    // open SelectMultiple
    fireEvent.click(screen.getByRole('button', { name: /Open Drop/i }));
    // select 2 options
    fireEvent.click(screen.getByRole('option', { name: /0/i }));
    fireEvent.click(screen.getByRole('option', { name: /1/i }));
    fireEvent.click(screen.getByRole('option', { name: /2/i }));

    // option 2 should be disabled
    expectPortal('test-select__drop').toMatchSnapshot();
  });

  test('select all and clear', () => {
    render(
      <Grommet>
        <SelectMultiple
          id="test-select__drop"
          options={['one', 'two', 'three', 'four']}
          valueKey={{ key: 'value', reduce: true }}
        />
      </Grommet>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Open Drop/i }));
    fireEvent.click(screen.getByRole('button', { name: /Select All/i }));

    expectPortal('test-select__drop').toMatchSnapshot();

    fireEvent.click(screen.getByRole('button', { name: /Clear All/i }));

    expectPortal('test-select__drop').toMatchSnapshot();
  });

  test('empty options', () => {
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    render(
      <Grommet>
        <SelectMultiple id="test-select__drop" options={[]} />
      </Grommet>,
    );
    // open SelectMultiple
    fireEvent.click(screen.getByRole('button', { name: /Open Drop/i }));

    expectPortal('test-select__drop').toMatchSnapshot();
  });

  test('renders custom listbox styling', () => {
    jest.useFakeTimers();
    const customTheme = {
      selectMultiple: {
        listbox: {
          extend: `padding: 24px;`,
        },
      },
    };

    const { getByRole } = render(
      <Grommet theme={customTheme}>
        <SelectMultiple
          data-testid="test-select-style-open"
          id="test-listbox"
          options={['morning', 'afternoon', 'evening']}
          placeholder="Select time"
          value={[]}
        />
      </Grommet>,
    );

    // open SelectMultiple
    fireEvent.click(getByRole('button', { name: /Select time. 0 selected/i }));
    act(() => {
      jest.advanceTimersByTime(100);
    });

    expectPortal('test-listbox__drop').toMatchSnapshot();
    const listbox = getByRole('listbox');
    const styles = window.getComputedStyle(listbox);
    expect(styles.padding).toBe('24px');
  });
  test('SelectMultiple wrapped in FormField with label and no placeholder ', () => {
    render(
      <Grommet>
        <Form>
          <FormField label="Size" htmlFor="size__input">
            <SelectMultiple
              id="size"
              name="size"
              options={['small', 'medium', 'large']}
            />
          </FormField>
        </Form>
      </Grommet>,
    );

    const select = screen.getByRole('button', { name: /Size/i });
    expect(select).toBeInTheDocument();

    // check that aria-labelledby attribute exists
    expect(select).toHaveAttribute('aria-labelledby');
    // check that aria-labelledby attribute is set to the correct value
    expect(select.getAttribute('aria-labelledby')).toBe(
      'grommet-size__input__label size',
    );
  });

  test(`SelectMultiple wrapped in FormField with label and 
    no placeholder no __input`, () => {
    render(
      <Grommet>
        <Form>
          <FormField label="Size" htmlFor="size">
            <SelectMultiple
              id="size"
              name="size"
              options={['small', 'medium', 'large']}
            />
          </FormField>
        </Form>
      </Grommet>,
    );

    const select = screen.getByRole('button', { name: /Size/i });
    expect(select).toBeInTheDocument();

    // First check that aria-labelledby attribute exists
    expect(select).toHaveAttribute('aria-labelledby');
    // check that aria-labelledby attribute is set to the correct value
    expect(select.getAttribute('aria-labelledby')).toBe(
      'grommet-size__input__label size',
    );
  });

  test('theme selectMultiple test', () => {
    const customTheme = {
      selectMultiple: {
        option: {
          pad: 'large',
        },
        search: {
          pad: 'large',
        },
        showMore: {
          pad: {
            horizontal: 'large',
            bottom: 'large',
            top: 'medium',
          },
        },
        summary: {
          pad: 'large',
          gap: 'large',
        },
      },
    };

    const { asFragment, getByRole } = render(
      <Grommet theme={customTheme}>
        <SelectMultiple
          id="test-select-multiple-theme"
          options={[
            'one',
            'two',
            'three',
            'four',
            'five',
            'six',
            'seven',
            'eight',
            'nine',
            'ten',
            'eleven',
            'twelve',
          ]}
          onSearch={() => {}}
          showSelectedInline
          value={['one', 'two', 'three', 'four', 'five', 'six']}
        />
      </Grommet>,
    );

    expect(asFragment()).toMatchSnapshot();
    fireEvent.click(getByRole('button', { name: /Open Drop/i }));
    expectPortal('test-select-multiple-theme__drop').toMatchSnapshot();
  });
});
