// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import 'jest-styled-components';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import 'jest-axe/extend-expect';
import '@testing-library/jest-dom';

import { createPortal } from '../../../utils/portal';
import { ThemeType } from '../../../themes';
import { Button } from '../../Button';
import { Form } from '../../Form';
import { FormField } from '../../FormField';
import { Grommet } from '../../Grommet';
import { DateTimeInput } from '..';

const getDropFromTrigger = (trigger: HTMLElement) => {
  const controlsId = trigger.getAttribute('aria-controls');
  expect(controlsId).toBeTruthy();

  const drop = document.getElementById(controlsId as string);
  expect(drop).toBeTruthy();

  return drop as HTMLElement;
};

const getInputContainer = () =>
  screen.getByRole('group').parentElement?.parentElement as HTMLElement;

describe('DateTimeInput', () => {
  beforeEach(() => {
    createPortal();
    console.warn = jest.fn();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('should have no accessibility violations', async () => {
    const { container } = render(
      <Grommet>
        <DateTimeInput format="12" value="2026-07-22T18:30:00.000Z" />
      </Grommet>,
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  test('applies global input appearance to the visible field container', async () => {
    const user = userEvent.setup();
    const theme: ThemeType = {
      global: {
        input: {
          background: '#eeeeee',
          hover: { background: '#dddddd' },
        },
      },
    };

    render(
      <Grommet theme={theme}>
        <DateTimeInput format="12" />
      </Grommet>,
    );

    const container = getInputContainer();
    expect(container).toHaveStyleRule('background-color', '#eeeeee');

    await user.hover(container);
    expect(container).toHaveStyleRule('background-color', '#dddddd', {
      modifier: ':hover',
    });
  });

  test('FormField plain suppresses global input appearance on the child field', () => {
    render(
      <Grommet
        theme={{
          global: {
            input: {
              background: '#eeeeee',
              hover: { background: '#dddddd' },
            },
          },
        }}
      >
        <FormField label="Date and time">
          <DateTimeInput format="12" />
        </FormField>
      </Grommet>,
    );

    const container = getInputContainer();
    expect(container).not.toHaveStyleRule('background-color', '#eeeeee');
    expect(container).not.toHaveStyleRule('background-color', '#dddddd', {
      modifier: ':hover',
    });
  });

  test('applies canonical and hover input padding to the visible display', async () => {
    const user = userEvent.setup();
    const theme: ThemeType = {
      global: {
        input: {
          pad: { horizontal: '5px', vertical: '7px' },
          hover: { pad: { horizontal: '9px', vertical: '11px' } },
        },
      },
    };

    render(
      <Grommet theme={theme}>
        <DateTimeInput format="12" />
      </Grommet>,
    );

    const display = screen.getByRole('group');
    const container = getInputContainer();
    expect(getComputedStyle(display).paddingLeft).toBe('5px');
    expect(getComputedStyle(display).paddingTop).toBe('7px');

    await user.hover(display);
    expect(container).toHaveStyleRule('padding-left', '9px', {
      modifier: ':hover [role="group"]',
    });
    expect(container).toHaveStyleRule('padding-top', '11px', {
      modifier: ':hover [role="group"]',
    });
  });

  test('does not emit onChange for partial section entry', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Grommet>
        <DateTimeInput format="12" onChange={onChange} />
      </Grommet>,
    );

    const daySegment = screen.getByRole('spinbutton', { name: 'day' });
    await user.click(daySegment);
    await user.keyboard('1');

    expect(onChange).not.toHaveBeenCalled();
  });

  test('renders when dateTimeInput.separator is omitted from custom theme', () => {
    expect(() =>
      render(
        <Grommet theme={{ dateTimeInput: { separator: undefined } } as any}>
          <DateTimeInput format="12" value="2026-07-22T18:30:00.000Z" />
        </Grommet>,
      ),
    ).not.toThrow();

    expect(screen.getByRole('spinbutton', { name: 'day' })).toBeInTheDocument();
  });

  test('emits committed ISO value on valid section update', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Grommet>
        <DateTimeInput
          format="12"
          value="2026-07-22T18:30:00.000Z"
          onChange={onChange}
        />
      </Grommet>,
    );

    const minuteSegment = screen.getByRole('spinbutton', { name: 'minutes' });
    await user.click(minuteSegment);
    await user.keyboard('{ArrowUp}');

    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        value: expect.stringMatching(
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
        ),
      }),
    );
  });

  test('drop shows calendar and time columns without nested time input field', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-input"
          format="12"
          showSeconds
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);

    const scoped = within(drop);
    expect(scoped.getByRole('listbox', { name: 'hour' })).toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'minute' })).toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'second' })).toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'period' })).toBeInTheDocument();

    // Ensure there is no full TimeInput field rendered inside the drop.
    expect(
      scoped.queryByRole('button', { name: 'Choose time' }),
    ).not.toBeInTheDocument();
  });

  test('moves focus to the calendar when opening with Space from a date segment', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-calendar-initial-focus"
          locale="en-US"
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    await user.click(screen.getByRole('spinbutton', { name: 'month' }));
    await user.keyboard(' ');

    const calendar = screen.getByRole('grid');
    await waitFor(() =>
      expect(calendar.contains(document.activeElement)).toBe(true),
    );
  });

  test('inline mode renders picker content directly without a trigger', () => {
    render(
      <Grommet>
        <DateTimeInput
          id="dt-inline"
          inline
          format="12"
          showSeconds
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    // No trigger button — picker is always visible
    expect(
      screen.queryByRole('button', { name: /date and time/i }),
    ).not.toBeInTheDocument();

    // Calendar and time columns are immediately in the document
    expect(screen.getByRole('listbox', { name: 'hour' })).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'minute' })).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'second' })).toBeInTheDocument();
  });

  test('inline time columns fill the calendar-height picker and scroll overflow', () => {
    render(
      <Grommet>
        <DateTimeInput
          id="dt-inline-height"
          inline
          format="12"
          showSeconds
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const minuteList = screen.getByRole('listbox', { name: 'minute' });
    const timeCell = hourList.parentElement?.parentElement;
    const pickerContent = screen.getByRole('group');

    expect(pickerContent).toHaveStyleRule('display', 'grid');
    expect(pickerContent).not.toHaveStyleRule('height', expect.any(String));
    expect(timeCell).toHaveStyleRule('height', '0');
    expect(timeCell).toHaveStyleRule('min-height', 'max(100%,96px)');
    expect(hourList).toHaveStyleRule('height', '100%');
    expect(minuteList).toHaveStyleRule('height', '100%');
    expect(hourList).toHaveStyleRule('overflow', 'auto');
    expect(minuteList).toHaveStyleRule('overflow', 'auto');
  });

  test('theme dateTimeInput.drop.height fixes the picker height', () => {
    render(
      <Grommet theme={{ dateTimeInput: { drop: { height: '300px' } } }}>
        <DateTimeInput inline format="24" value="2026-07-22T18:30:00.000Z" />
      </Grommet>,
    );

    expect(screen.getByRole('group')).toHaveStyleRule('height', '300px');
  });

  test('selecting a calendar day does not move focus into the hour listbox', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-calendar-focus"
          format="12"
          showSeconds
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const dayButton = within(drop).getByRole('button', {
      name: /Jul 22 2026/i,
    });
    const hourListbox = within(drop).getByRole('listbox', { name: 'hour' });

    await user.click(dayButton);

    await waitFor(() => expect(dayButton).toHaveFocus());
    expect(
      hourListbox.querySelector('[role="option"][tabindex="0"]'),
    ).not.toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('continues syncing time edits after selecting a calendar day', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-calendar-time-sync"
          format="12"
          showSeconds
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const calendarDay = within(drop).getByRole('button', {
      name: /Jul 23 2026/i,
    });
    await user.click(calendarDay);

    const minuteOption = within(
      within(drop).getByRole('listbox', { name: 'minute' }),
    ).getByRole('option', { name: '45 minutes' });
    await user.click(minuteOption);

    expect(
      screen.getByRole('spinbutton', { name: 'minutes', hidden: true }),
    ).toHaveTextContent('45');
  });

  test('selecting time in drop selects a calendar day when date is empty', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput id="dt-time-seeds-date" format="12" showSeconds />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    expect(
      within(drop).queryAllByRole('gridcell', { selected: true }),
    ).toHaveLength(0);

    const hourList = within(drop).getByRole('listbox', { name: 'hour' });
    await user.click(within(hourList).getAllByRole('option')[0]);

    await waitFor(() => {
      expect(
        within(drop).queryAllByRole('gridcell', { selected: true }).length,
      ).toBeGreaterThan(0);
    });

    expect(
      screen.getByRole('spinbutton', {
        name: 'minutes',
        hidden: true,
      }),
    ).toHaveTextContent('00');
    expect(
      screen.getByRole('spinbutton', {
        name: 'meridiem',
        hidden: true,
      }),
    ).toHaveTextContent('AM');
  });

  test('selecting a calendar day seeds 12-hour time to 12:00 AM when empty', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput id="dt-calendar-seed-midnight" format="12" showSeconds />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const calendarGrid = within(drop).getByRole('grid');
    const dayButton = within(calendarGrid).getAllByRole('button')[0];
    await user.click(dayButton);

    expect(
      screen.getByRole('spinbutton', {
        name: 'hours',
        hidden: true,
      }),
    ).toHaveTextContent('12');
    expect(
      screen.getByRole('spinbutton', {
        name: 'minutes',
        hidden: true,
      }),
    ).toHaveTextContent('00');
    expect(
      screen.getByRole('spinbutton', {
        name: 'meridiem',
        hidden: true,
      }),
    ).toHaveTextContent('AM');
  });

  test('initializes empty drop hour at zero with ArrowUp after Tab', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput format="24" />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', { name: /date and time/i });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const hourList = within(drop).getByRole('listbox', { name: 'hour' });
    await user.keyboard('{Tab}');
    await waitFor(() =>
      expect(
        within(hourList).getByRole('option', { name: '00 hours' }),
      ).toHaveFocus(),
    );
    await user.keyboard('{ArrowUp}');

    expect(
      screen.getByRole('spinbutton', { name: 'hours', hidden: true }),
    ).toHaveTextContent('00');
  });

  test('icon click opens and stays open during in-popup interaction', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-open-stable"
          format="12"
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });

    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const drop = getDropFromTrigger(trigger);
    const scoped = within(drop);

    expect(
      scoped.queryByRole('dialog', { name: /date and time/i }),
    ).not.toBeInTheDocument();

    const minuteList = scoped.getByRole('listbox', { name: 'minute' });
    const firstMinute = within(minuteList).getAllByRole('option')[0];

    await user.click(firstMinute);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(
      scoped.queryByRole('dialog', { name: /date and time/i }),
    ).not.toBeInTheDocument();
  });

  test('can hide seconds in field and popup via showSeconds=false', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-no-seconds"
          format="12"
          showSeconds={false}
          value="2026-07-22T18:30:45.000Z"
        />
      </Grommet>,
    );

    expect(
      screen.queryByRole('spinbutton', { name: 'seconds' }),
    ).not.toBeInTheDocument();

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const scoped = within(drop);

    expect(scoped.getByRole('listbox', { name: 'hour' })).toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'minute' })).toBeInTheDocument();
    expect(
      scoped.queryByRole('listbox', { name: 'second' }),
    ).not.toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'period' })).toBeInTheDocument();
  });

  test('hides seconds in field and popup by default', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-default-no-seconds"
          format="12"
          value="2026-07-22T18:30:45.000Z"
        />
      </Grommet>,
    );

    expect(
      screen.queryByRole('spinbutton', { name: 'seconds' }),
    ).not.toBeInTheDocument();

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    expect(
      within(drop).queryByRole('listbox', { name: 'second' }),
    ).not.toBeInTheDocument();
  });

  test('preserves existing seconds when showSeconds=false', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Grommet>
        <DateTimeInput
          format="12"
          showSeconds={false}
          value="2026-07-22T18:30:45.000Z"
          onChange={onChange}
        />
      </Grommet>,
    );

    const minuteSegment = screen.getByRole('spinbutton', { name: 'minutes' });
    await user.click(minuteSegment);
    await user.keyboard('{ArrowUp}');

    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        value: expect.stringMatching(/:\d{2}:45\.000Z$/),
      }),
    );
  });

  test('uses generated drop id linkage when id prop is not provided', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          format="12"
          showSeconds
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });

    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);

    const scoped = within(drop);
    expect(scoped.getByRole('listbox', { name: 'hour' })).toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'minute' })).toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'second' })).toBeInTheDocument();
  });

  test('inline readOnly mode renders picker but disables selection', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-inline-readonly"
          inline
          readOnly
          value="2026-07-22T18:30:00.000Z"
          onChange={onChange}
        />
      </Grommet>,
    );

    // Picker is always shown — no trigger button
    expect(screen.getByRole('listbox', { name: 'hour' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /date and time/i }),
    ).not.toBeInTheDocument();

    // Clicking a calendar day does not fire onChange in readOnly mode
    const dayButton = screen.getByRole('button', { name: /Jul 25 2026/i });
    await user.click(dayButton);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('increments minutes by minuteStep on keyboard arrow', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          format="12"
          minuteStep={15}
          value="2026-07-22T18:31:00.000Z"
        />
      </Grommet>,
    );

    const minuteSegment = screen.getByRole('spinbutton', { name: 'minutes' });
    await user.click(minuteSegment);
    await user.keyboard('{ArrowUp}');

    expect(minuteSegment).toHaveTextContent('45');
  });

  test('seeds empty day, month, and hour sections on first arrow interaction', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput format="12" />
      </Grommet>,
    );

    const daySegment = screen.getByRole('spinbutton', { name: 'day' });
    await user.click(daySegment);
    await user.keyboard('{ArrowUp}');
    expect(daySegment).toHaveTextContent('01');

    const monthSegment = screen.getByRole('spinbutton', { name: 'month' });
    await user.click(monthSegment);
    await user.keyboard('{ArrowUp}');
    expect(monthSegment).toHaveTextContent('01');

    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    await user.click(hourSegment);
    await user.keyboard('{ArrowUp}');
    expect(hourSegment).toHaveTextContent('01');
  });

  test('seeds empty year to current year on first arrow interaction', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput format="12" />
      </Grommet>,
    );

    const yearSegment = screen.getByRole('spinbutton', { name: 'year' });
    await user.click(yearSegment);
    await user.keyboard('{ArrowDown}');

    expect(yearSegment).toHaveTextContent(
      String(new Date().getFullYear()).padStart(4, '0'),
    );
  });

  test('seeds empty 24-hour and minute sections at zero', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput format="24" />
      </Grommet>,
    );

    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    await user.click(hourSegment);
    await user.keyboard('{ArrowUp}');
    expect(hourSegment).toHaveTextContent('00');

    const minuteSegment = screen.getByRole('spinbutton', { name: 'minutes' });
    await user.click(minuteSegment);
    await user.keyboard('{ArrowDown}');
    expect(minuteSegment).toHaveTextContent('00');
  });

  test('uses locale-driven DMY ordering for date sections', () => {
    jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(((_, options) => {
      if (options && 'year' in options) {
        return {
          formatToParts: () => [
            { type: 'day', value: '22' },
            { type: 'literal', value: '/' },
            { type: 'month', value: '07' },
            { type: 'literal', value: '/' },
            { type: 'year', value: '2026' },
            { type: 'literal', value: ' ' },
            { type: 'hour', value: '18' },
            { type: 'literal', value: ':' },
            { type: 'minute', value: '30' },
            { type: 'literal', value: ':' },
            { type: 'second', value: '00' },
          ],
        } as Intl.DateTimeFormat;
      }

      return {
        resolvedOptions: () => ({ hour12: false }),
      } as Intl.DateTimeFormat;
    }) as typeof Intl.DateTimeFormat);

    render(
      <Grommet>
        <DateTimeInput format="24" value="2026-07-22T18:30:00.000Z" />
      </Grommet>,
    );

    const sections = screen.getAllByRole('spinbutton');
    expect(sections[0]).toHaveAttribute('aria-label', 'day');
    expect(sections[1]).toHaveAttribute('aria-label', 'month');
    expect(sections[2]).toHaveAttribute('aria-label', 'year');
  });

  test('uses locale-driven MDY ordering for date sections', () => {
    jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(((_, options) => {
      if (options && 'year' in options) {
        return {
          formatToParts: () => [
            { type: 'month', value: '07' },
            { type: 'literal', value: '/' },
            { type: 'day', value: '22' },
            { type: 'literal', value: '/' },
            { type: 'year', value: '2026' },
            { type: 'literal', value: ' ' },
            { type: 'hour', value: '18' },
            { type: 'literal', value: ':' },
            { type: 'minute', value: '30' },
            { type: 'literal', value: ':' },
            { type: 'second', value: '00' },
          ],
        } as Intl.DateTimeFormat;
      }

      return {
        resolvedOptions: () => ({ hour12: false }),
      } as Intl.DateTimeFormat;
    }) as typeof Intl.DateTimeFormat);

    render(
      <Grommet>
        <DateTimeInput format="24" value="2026-07-22T18:30:00.000Z" />
      </Grommet>,
    );

    const sections = screen.getAllByRole('spinbutton');
    expect(sections[0]).toHaveAttribute('aria-label', 'month');
    expect(sections[1]).toHaveAttribute('aria-label', 'day');
    expect(sections[2]).toHaveAttribute('aria-label', 'year');
  });

  test('defaults to 24-hour mode when locale resolves to hour12=false', () => {
    jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(((_, options) => {
      if (options && 'year' in options) {
        return {
          formatToParts: () => [
            { type: 'day', value: '22' },
            { type: 'literal', value: '/' },
            { type: 'month', value: '07' },
            { type: 'literal', value: '/' },
            { type: 'year', value: '2026' },
            { type: 'literal', value: ' ' },
            { type: 'hour', value: '18' },
            { type: 'literal', value: ':' },
            { type: 'minute', value: '30' },
            { type: 'literal', value: ':' },
            { type: 'second', value: '00' },
          ],
        } as Intl.DateTimeFormat;
      }

      return {
        resolvedOptions: () => ({ hour12: false }),
      } as Intl.DateTimeFormat;
    }) as typeof Intl.DateTimeFormat);

    render(
      <Grommet>
        <DateTimeInput value="2026-07-22T18:30:00.000Z" />
      </Grommet>,
    );

    expect(screen.getByRole('spinbutton', { name: 'hours' })).toHaveAttribute(
      'aria-valuemax',
      '23',
    );
    expect(
      screen.queryByRole('spinbutton', { name: 'meridiem' }),
    ).not.toBeInTheDocument();
  });

  test('inline picker supports Arrow navigation without dialog semantics', () => {
    render(
      <Grommet>
        <DateTimeInput
          id="dt-inline-kbd"
          inline
          format="12"
          value="2026-07-22T18:30:00.000Z"
        />
      </Grommet>,
    );

    // No dialog, no trigger — listboxes are directly accessible
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const minuteList = screen.getByRole('listbox', { name: 'minute' });
    const popupContent = hourList.parentElement as HTMLElement;

    const selectedHourOption = within(hourList)
      .getAllByRole('option')
      .find((option) => option.getAttribute('aria-selected') === 'true');
    expect(selectedHourOption).toBeTruthy();

    fireEvent.keyDown(popupContent, { key: 'ArrowRight' });
    fireEvent.keyDown(popupContent, { key: 'ArrowDown' });

    const selectedMinuteOption = within(minuteList)
      .getAllByRole('option')
      .find((option) => option.getAttribute('aria-selected') === 'true');
    expect(selectedMinuteOption).toBeTruthy();
  });

  test('non-inline drop applies hour option ArrowDown from popup option target', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-drop-kbd-apply"
          format="12"
          defaultValue="2026-08-12T18:30:00.000Z"
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    const minuteSegment = screen.getByRole('spinbutton', { name: 'minutes' });
    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    const initialMinuteText = minuteSegment.textContent;
    const initialHourText = hourSegment.textContent;

    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const scoped = within(drop);
    const hourList = scoped.getByRole('listbox', { name: 'hour' });
    const popupContent = hourList.parentElement as HTMLElement;
    const selectedHourOption = within(hourList)
      .getAllByRole('option')
      .find((option) => option.getAttribute('aria-selected') === 'true');

    expect(selectedHourOption).toBeTruthy();
    // Move active section away from hour to reproduce the stale-section path,
    // then ArrowDown from an hour option target should still increment hour.
    fireEvent.keyDown(popupContent, { key: 'ArrowRight' });
    fireEvent.keyDown(selectedHourOption as HTMLElement, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(hourSegment.textContent).not.toBe(initialHourText);
      expect(minuteSegment.textContent).toBe(initialMinuteText);
    });
  });

  test('non-inline drop allows minute option ArrowLeft to move to hour before apply', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-drop-kbd-nav"
          format="12"
          defaultValue="2026-08-12T18:30:00.000Z"
        />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    const initialHourText = hourSegment.textContent;

    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const scoped = within(drop);
    const hourList = scoped.getByRole('listbox', { name: 'hour' });
    const minuteList = scoped.getByRole('listbox', { name: 'minute' });
    const popupContent = hourList.parentElement as HTMLElement;

    const selectedMinuteOption = within(minuteList)
      .getAllByRole('option')
      .find((option) => option.getAttribute('aria-selected') === 'true');
    expect(selectedMinuteOption).toBeTruthy();

    fireEvent.keyDown(selectedMinuteOption as HTMLElement, {
      key: 'ArrowLeft',
    });
    fireEvent.keyDown(popupContent, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(hourSegment.textContent).not.toBe(initialHourText);
    });
  });

  test('in 24-hour mode with showSeconds, second is available and meridiem is hidden', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <DateTimeInput
          id="dt-24h-seconds"
          format="24"
          showSeconds
          value="2026-07-22T18:30:45.000Z"
        />
      </Grommet>,
    );

    expect(
      screen.getByRole('spinbutton', { name: 'hours' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('spinbutton', { name: 'minutes' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('spinbutton', { name: 'seconds' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('spinbutton', { name: 'meridiem' }),
    ).not.toBeInTheDocument();

    const trigger = screen.getByRole('button', {
      name: /date and time/i,
    });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const scoped = within(drop);

    expect(scoped.getByRole('listbox', { name: 'hour' })).toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'minute' })).toBeInTheDocument();
    expect(scoped.getByRole('listbox', { name: 'second' })).toBeInTheDocument();
    expect(
      scoped.queryByRole('listbox', { name: 'period' }),
    ).not.toBeInTheDocument();
  });

  test('does not emit onChange while the user clears sections', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    const ControlledHarness = () => {
      const [value, setValue] = React.useState('2026-07-22T18:30:00.000Z');

      return (
        <DateTimeInput
          format="12"
          value={value}
          onChange={({ value: nextValue }) => {
            onChange({ value: nextValue });
            setValue(nextValue || '');
          }}
        />
      );
    };

    render(
      <Grommet>
        <ControlledHarness />
      </Grommet>,
    );

    const clearSection = async (
      section: 'day' | 'month' | 'year' | 'hours' | 'minutes' | 'meridiem',
    ) => {
      await user.click(screen.getByRole('spinbutton', { name: section }));
      await user.keyboard('{Backspace}');
    };

    await clearSection('day');
    await clearSection('month');
    await clearSection('year');
    await clearSection('hours');
    await clearSection('minutes');

    await clearSection('meridiem');

    // User edits that leave the value incomplete should not emit a committed
    // value payload.
    expect(onChange).not.toHaveBeenCalled();
  });

  test('associates the FormField label with the grouped segmented input', () => {
    render(
      <Grommet>
        <Form>
          <FormField
            htmlFor="appointment-date-time"
            name="appointment"
            label="Choose an appointment date and time"
          >
            <DateTimeInput
              id="appointment-date-time"
              name="appointment"
              format="12"
            />
          </FormField>
        </Form>
      </Grommet>,
    );

    expect(
      screen.getByText('Choose an appointment date and time'),
    ).toHaveAttribute('id', 'grommet-appointment-date-time__label');

    expect(screen.getByRole('group')).toHaveAttribute(
      'aria-labelledby',
      'grommet-appointment-date-time__label',
    );
    expect(screen.getByRole('group')).not.toHaveAttribute('aria-label');
  });

  test('submits committed value and responds to controlled Form updates', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();

    const Test = () => {
      const [value, setValue] = React.useState({
        scheduledAt: '2026-07-22T18:30:00.000Z',
      });

      return (
        <Grommet>
          <Form
            value={value}
            onChange={(nextValue) => setValue(nextValue)}
            onSubmit={({ value: nextValue }) => {
              onSubmit(nextValue);
            }}
          >
            <FormField
              htmlFor="scheduled-at"
              name="scheduledAt"
              label="Scheduled at"
            >
              <DateTimeInput id="scheduled-at" name="scheduledAt" format="12" />
            </FormField>
            <Button type="submit" label="Submit" />
            <Button
              type="button"
              label="Clear"
              onClick={() => setValue({ scheduledAt: '' })}
            />
          </Form>
        </Grommet>
      );
    };

    render(<Test />);

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        scheduledAt: '2026-07-22T18:30:00.000Z',
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(
      document.querySelector('input[type="hidden"][name="scheduledAt"]'),
    ).toHaveValue('');
  });

  test('applies custom active colors from theme.dateTimeInput.active', async () => {
    const user = userEvent.setup();

    const customTheme = {
      dateTimeInput: {
        active: {
          background: 'pink',
          indicator: {
            color: 'red',
            size: '3px',
          },
        },
      },
    };

    render(
      <Grommet theme={customTheme}>
        <DateTimeInput format="12" value="2026-07-22T18:30:00.000Z" />
      </Grommet>,
    );

    const daySegment = screen.getByRole('spinbutton', { name: 'day' });
    await user.click(daySegment);

    expect(daySegment).toHaveStyleRule('background-color', 'pink', {
      modifier: '::before',
    });
    expect(daySegment).toHaveStyleRule('background-color', 'red', {
      modifier: '::after',
    });
    expect(daySegment).toHaveStyleRule('height', '3px', {
      modifier: '::after',
    });
  });

  test('applies custom calendar icon from theme.dateTimeInput.icon.calendar', () => {
    const CustomCalendarIcon = () => <span>Custom Calendar Icon</span>;

    render(
      <Grommet
        theme={{
          dateTimeInput: {
            icon: {
              calendar: CustomCalendarIcon,
            },
          },
        }}
      >
        <DateTimeInput format="12" value="2026-07-22T18:30:00.000Z" />
      </Grommet>,
    );

    expect(screen.getByText('Custom Calendar Icon')).toBeInTheDocument();
  });

  test('applies dateTimeInput.calendar.day.selected.background in dark mode', async () => {
    const user = userEvent.setup();

    render(
      <Grommet
        theme={
          {
            dark: true,
            dateTimeInput: {
              calendar: {
                day: {
                  selected: { background: '#ABCDEF' },
                },
              },
            },
          } as any
        }
      >
        <DateTimeInput format="24" value="2026-07-22T18:30:00.000Z" />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', { name: /date and time/i });
    await user.click(trigger);

    const drop = getDropFromTrigger(trigger);
    const selectedDayButton = within(drop).getByRole('button', {
      name: /Jul 22 2026/i,
    });
    // StyledDay is the first child div — it carries the background-color rule.
    const dayCircle = selectedDayButton.querySelector('div');
    expect(dayCircle).toHaveStyleRule('background-color', '#ABCDEF');
  });

  describe('calendarProps', () => {
    const openDrop = async (ui: React.ReactElement) => {
      const user = userEvent.setup();
      render(<Grommet>{ui}</Grommet>);
      const trigger = screen.getByRole('button', { name: /date and time/i });
      await user.click(trigger);
      return { user, drop: getDropFromTrigger(trigger) };
    };

    test('firstDayOfWeek starts the calendar grid on Monday', async () => {
      const { drop } = await openDrop(
        <DateTimeInput
          format="24"
          value="2026-07-22T18:30:00.000Z"
          calendarProps={{ firstDayOfWeek: 1 }}
        />,
      );

      const firstDay = within(within(drop).getByRole('grid')).getAllByRole(
        'button',
      )[0];
      expect(firstDay).toHaveAccessibleName(/^Mon /);
    });

    test('daysOfWeek renders the weekday header row', async () => {
      const { drop } = await openDrop(
        <DateTimeInput
          format="24"
          value="2026-07-22T18:30:00.000Z"
          calendarProps={{ daysOfWeek: true, locale: 'en-US' }}
        />,
      );

      expect(within(drop).getAllByRole('row')[0]).toHaveTextContent('SMTWTFS');
    });

    test('calendar uses the DateTimeInput locale', async () => {
      const { drop } = await openDrop(
        <DateTimeInput
          locale="de-DE"
          value="2026-07-22T18:30:00.000Z"
          calendarProps={{ daysOfWeek: true }}
        />,
      );

      expect(within(drop).getAllByRole('row')[0]).toHaveTextContent('SMDMDFS');
    });

    test('calendarProps.locale overrides the DateTimeInput locale', async () => {
      const { drop } = await openDrop(
        <DateTimeInput
          locale="de-DE"
          value="2026-07-22T18:30:00.000Z"
          calendarProps={{ daysOfWeek: true, locale: 'en-US' }}
        />,
      );

      expect(within(drop).getAllByRole('row')[0]).toHaveTextContent('SMTWTFS');
    });

    test('an empty locale falls back to the calendar default', () => {
      render(
        <Grommet>
          <DateTimeInput
            inline
            locale=""
            format="24"
            value="2026-07-22T18:30:00.000Z"
          />
        </Grommet>,
      );

      expect(
        screen.getByRole('button', { name: /Jul 22 2026/ }),
      ).toBeInTheDocument();
    });

    test('bounds disables days outside the range and allows days inside', async () => {
      const onChange = jest.fn();
      const { user, drop } = await openDrop(
        <DateTimeInput
          format="24"
          onChange={onChange}
          calendarProps={{
            bounds: ['2030-03-10', '2030-03-20'],
            reference: '2030-03-15',
          }}
        />,
      );

      const outside = within(drop).getByRole('button', { name: /Mar 05 2030/ });
      expect(outside).toHaveAttribute('aria-disabled', 'true');
      await user.click(outside);
      expect(onChange).not.toHaveBeenCalled();

      await user.click(
        within(drop).getByRole('button', { name: /Mar 12 2030/ }),
      );
      expect(onChange).toHaveBeenCalledWith({
        value: new Date(2030, 2, 12, 0, 0, 0).toISOString(),
      });
    });

    test('reference opens an empty calendar on the reference month', async () => {
      const { drop } = await openDrop(
        <DateTimeInput
          format="24"
          calendarProps={{ reference: '2030-03-15' }}
        />,
      );

      expect(
        within(drop).getByRole('button', { name: /Mar 15 2030/ }),
      ).toBeInTheDocument();
    });

    test('days use the theme calendar daySize', async () => {
      const user = userEvent.setup();
      render(
        <Grommet theme={{ calendar: { medium: { daySize: '40px' } } }}>
          <DateTimeInput format="24" value="2026-07-22T18:30:00.000Z" />
        </Grommet>,
      );
      const trigger = screen.getByRole('button', { name: /date and time/i });
      await user.click(trigger);

      const day = within(getDropFromTrigger(trigger))
        .getByRole('button', { name: /Jul 22 2026/ })
        .querySelector('div');
      expect(day).toHaveStyleRule('width', '40px');
      expect(day).toHaveStyleRule('height', '40px');
    });

    test('size picks the theme daySize for that calendar size', async () => {
      const user = userEvent.setup();
      render(
        <Grommet theme={{ calendar: { small: { daySize: '30px' } } }}>
          <DateTimeInput
            format="24"
            value="2026-07-22T18:30:00.000Z"
            calendarProps={{ size: 'small' }}
          />
        </Grommet>,
      );
      const trigger = screen.getByRole('button', { name: /date and time/i });
      await user.click(trigger);

      const day = within(getDropFromTrigger(trigger))
        .getByRole('button', { name: /Jul 22 2026/ })
        .querySelector('div');
      expect(day).toHaveStyleRule('width', '30px');
    });
  });

  describe('dropProps', () => {
    beforeEach(() => {
      jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
        top: 100,
        bottom: 140,
        left: 10,
        right: 310,
        width: 300,
        height: 40,
        x: 10,
        y: 100,
        toJSON: () => {},
      });
    });

    const openDrop = async (ui: React.ReactElement) => {
      const user = userEvent.setup();
      render(<Grommet>{ui}</Grommet>);
      const trigger = screen.getByRole('button', { name: /date and time/i });
      await user.click(trigger);
      return getDropFromTrigger(trigger);
    };

    test('defaults to stretching below the input', async () => {
      const drop = await openDrop(<DateTimeInput format="24" />);

      expect(drop.style.width).toBe('300.1px');
      expect(drop.style.top).toBe('140px');
    });

    test('stretch: false does not stretch the drop to the input width', async () => {
      const drop = await openDrop(
        <DateTimeInput format="24" dropProps={{ stretch: false }} />,
      );

      expect(drop.style.width).toBe('');
    });

    test('align positions the drop', async () => {
      const drop = await openDrop(
        <DateTimeInput
          format="24"
          dropProps={{ align: { bottom: 'top', left: 'left' } }}
        />,
      );

      expect(drop.style.top).toBe('');
      expect(drop.style.bottom).toBe(`${window.innerHeight - 100}px`);
    });

    test('id is used for the drop and the trigger aria-controls', async () => {
      const drop = await openDrop(
        <DateTimeInput format="24" dropProps={{ id: 'custom-picker' }} />,
      );

      expect(drop).toHaveAttribute('id', 'custom-picker');
    });
  });
});
