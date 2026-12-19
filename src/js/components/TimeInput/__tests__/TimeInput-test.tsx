// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import 'jest-styled-components';
import {
  act,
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

import { Clock as GrommetClockIcon } from 'grommet-icons';
import { AnnounceContext } from '../../../contexts/AnnounceContext';
import { createPortal } from '../../../utils/portal';
import { ThemeType } from '../../../themes';
import { Button } from '../../Button';
import { Box } from '../../Box';
import { Form } from '../../Form';
import { FormField } from '../../FormField';
import { Grommet } from '../../Grommet';
import { Layer } from '../../Layer';
import { TextInput } from '../../TextInput';
import { TimeInput } from '..';

const getSegment = (name: 'hours' | 'minutes' | 'seconds' | 'meridiem') =>
  screen.getByRole('spinbutton', { name });

const getDisplayInput = () =>
  document.querySelector(
    'input[aria-hidden="true"]:not([type="hidden"])',
  ) as HTMLInputElement;

const getInputContainer = () =>
  screen.getByRole('group').parentElement?.parentElement as HTMLElement;

describe('TimeInput', () => {
  beforeEach(() => {
    createPortal();
    console.warn = jest.fn();
  });

  test('should have no accessibility violations', async () => {
    const { container } = render(
      <Grommet>
        <TimeInput format="12" defaultValue="12:34:56" />
      </Grommet>,
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  test('applies global input appearance to the visible field container', async () => {
    const user = userEvent.setup();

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
        <TimeInput format="24" />
      </Grommet>,
    );

    const container = getInputContainer();
    expect(container).toHaveStyleRule('background-color', '#eeeeee');

    await user.hover(container);
    expect(container).toHaveStyleRule('background-color', '#dddddd', {
      modifier: ':hover',
    });
  });

  test.each([
    '60px',
    { height: '60px', min: '50px', max: '70px' },
    { min: '50px', max: '70px' },
  ])(
    'explicit container height wins over shared input height (%j)',
    (height) => {
      const theme: ThemeType = {
        global: {
          input: { height: { height: '40px', min: '30px', max: '45px' } },
        },
        timeInput: { container: { height } },
      };
      render(
        <Grommet theme={theme}>
          <TimeInput format="24" />
        </Grommet>,
      );

      const container = getInputContainer();
      expect(container).not.toHaveStyleRule('height', '40px');
      expect(container).not.toHaveStyleRule('min-height', '30px');
      expect(container).not.toHaveStyleRule('max-height', '45px');
      if (typeof height === 'string') {
        expect(container).toHaveStyleRule('height', '60px');
      } else {
        expect(container).toHaveStyleRule('min-height', '50px');
        expect(container).toHaveStyleRule('max-height', '70px');
        if (height.height !== undefined)
          expect(container).toHaveStyleRule('height', '60px');
      }
    },
  );

  test('shared input height remains the fallback without a container height', () => {
    render(
      <Grommet
        theme={{
          global: {
            input: { height: { height: '40px', min: '30px', max: '45px' } },
          },
        }}
      >
        <TimeInput format="24" />
      </Grommet>,
    );

    const container = getInputContainer();
    expect(container).toHaveStyleRule('height', '40px');
    expect(container).toHaveStyleRule('min-height', '30px');
    expect(container).toHaveStyleRule('max-height', '45px');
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
        <FormField label="Time">
          <TimeInput format="24" />
        </FormField>
      </Grommet>,
    );

    const container = getInputContainer();
    expect(container).not.toHaveStyleRule('background-color', '#eeeeee');
    expect(container).not.toHaveStyleRule('background-color', '#dddddd', {
      modifier: ':hover',
    });
  });

  test('works correctly nested inside a modal Layer', async () => {
    const user = userEvent.setup();

    const { baseElement } = render(
      <Grommet>
        <Layer modal>
          <Box pad="medium" gap="medium" width="medium">
            <TimeInput format="24" defaultValue="10:15:20" />
          </Box>
        </Layer>
      </Grommet>,
    );

    // Layer renders through a portal, so `container` is empty - assert
    // against baseElement to actually cover the rendered Layer content.
    // The "region" rule is page-level (expects landmarks around all body
    // content) and isn't meaningful for an isolated component test.
    const results = await axe(baseElement, {
      rules: { region: { enabled: false } },
    });
    expect(results).toHaveNoViolations();

    const trigger = screen.getByRole('button', { name: 'Choose time' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Choose time' });

    // TimeInputPopup focuses the current hour option from inside a
    // requestAnimationFrame callback; flushing one real frame here confirms
    // that FocusedContainer's trap setup (now a layout effect) is already
    // registered by the time that callback runs, so focus actually lands.
    await act(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => resolve(undefined));
        }),
    );
    const initialHourOption = within(dialog).getByRole('option', {
      name: '10 hours',
    });
    expect(initialHourOption).toHaveFocus();

    const hourOption = within(dialog).getByRole('option', { name: '11 hours' });
    await user.click(hourOption);

    expect(getDisplayInput()).toHaveValue('11:15');
  });

  test('accepts a named drop button kind string', () => {
    const customTheme: ThemeType = {
      button: {
        default: {},
        primary: { background: '#445566', color: '#FFFFFF' },
      },
      timeInput: { dropButton: 'primary' },
    };

    render(
      <Grommet theme={customTheme}>
        <TimeInput />
      </Grommet>,
    );

    const dropButton = screen.getByRole('button', { name: 'Choose time' });
    expect(dropButton).toHaveStyleRule('background-color', '#445566');
    expect(dropButton).toHaveStyleRule('color', '#FFFFFF');
    expect(dropButton.querySelector('svg')).toBeInTheDocument();
  });

  test('accepts a named drop button kind with a custom icon', () => {
    const customTheme: ThemeType = {
      button: {
        default: {},
        primary: { background: '#445566', color: '#FFFFFF' },
      },
      timeInput: {
        dropButton: {
          kind: 'primary',
          icon: (
            <span aria-hidden={false} data-caller-prop="preserved">
              Custom primary icon
            </span>
          ),
        },
      },
    };

    const { asFragment } = render(
      <Grommet theme={customTheme}>
        <TimeInput />
      </Grommet>,
    );

    const dropButton = screen.getByRole('button', { name: 'Choose time' });
    expect(dropButton).toHaveStyleRule('background-color', '#445566');
    const customIcon = within(dropButton).getByText('Custom primary icon');
    expect(customIcon).toHaveAttribute('aria-hidden', 'false');
    expect(customIcon).toHaveAttribute('data-caller-prop', 'preserved');
    expect(asFragment()).toMatchSnapshot();
  });

  test('accepts icon elements and components through dropButton.icon', () => {
    const elementTheme: ThemeType = {
      timeInput: {
        dropButton: { icon: <span>Custom icon element</span> },
      },
    };

    const { unmount } = render(
      <Grommet theme={elementTheme}>
        <TimeInput />
      </Grommet>,
    );

    let dropButton = screen.getByRole('button', { name: 'Choose time' });
    const customIconElement = within(dropButton).getByText(
      'Custom icon element',
    );
    expect(customIconElement).toHaveAttribute('aria-hidden', 'true');

    unmount();

    const themedIconTheme: ThemeType = {
      timeInput: { dropButton: { icon: GrommetClockIcon } },
    };

    const themedIconRender = render(
      <Grommet theme={themedIconTheme}>
        <TimeInput />
      </Grommet>,
    );

    dropButton = screen.getByRole('button', { name: 'Choose time' });
    expect(dropButton.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );

    themedIconRender.unmount();
  });

  test('accepts defaultValue without seconds (HH:mm)', () => {
    const { asFragment } = render(
      <Grommet>
        <TimeInput format="24" defaultValue="12:24" />
      </Grommet>,
    );

    // showSeconds defaults to false, so only hour/minute are displayed;
    // a real value here (not the "hh:mm" placeholder) confirms it parsed
    expect(getDisplayInput()).toHaveValue('12:24');
    expect(asFragment()).toMatchSnapshot();
  });

  test('omits aria-valuenow on empty segments, sets it once filled', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" />
      </Grommet>,
    );

    const hourSegment = getSegment('hours');
    const minuteSegment = getSegment('minutes');

    // empty: no real value yet, so aria-valuenow must be absent entirely -
    // not defaulted to 0/min, which would misrepresent an unset value
    expect(hourSegment).not.toHaveAttribute('aria-valuenow');
    expect(minuteSegment).not.toHaveAttribute('aria-valuenow');

    await user.click(hourSegment);
    await user.keyboard('14');

    expect(hourSegment).toHaveAttribute('aria-valuenow', '14');
    // minutes is still empty
    expect(minuteSegment).not.toHaveAttribute('aria-valuenow');
  });

  test('omits aria-valuenow on empty meridiem, sets it once filled', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" />
      </Grommet>,
    );

    const meridiemSegment = getSegment('meridiem');

    // empty period must also omit aria-valuenow, not default to 0 (AM)
    expect(meridiemSegment).not.toHaveAttribute('aria-valuenow');

    await user.click(meridiemSegment);
    await user.keyboard('p');

    expect(meridiemSegment).toHaveAttribute('aria-valuenow', '1');
  });

  test('opens and closes picker with keyboard', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput id="time-picker" format="24" defaultValue="13:45:30" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');

    expect(document.getElementById('time-picker__drop')).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(document.getElementById('time-picker__drop')).toBeNull();
  });

  test('ignores unsupported modifier key combinations', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="00:34:56" />
      </Grommet>,
    );

    const minuteSegment = getSegment('minutes');
    await user.click(minuteSegment);
    await user.keyboard('{Control>}{ArrowUp}{/Control}');
    await user.keyboard('{Meta>}{ArrowUp}{/Meta}');
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await user.click(getSegment('meridiem'));
    await user.keyboard('{Meta>}p{/Meta}');

    expect(getDisplayInput()).toHaveValue('12:34:56 AM');
  });

  test('commits a focused popup option with Enter', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Grommet>
        <TimeInput
          id="time-enter-option"
          format="24"
          defaultValue="13:45:30"
          onChange={onChange}
        />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));
    const drop = document.getElementById('time-enter-option__drop');
    const hourList = within(drop as HTMLElement).getByRole('listbox', {
      name: 'hour',
    });
    const hourOption = within(hourList).getByRole('option', {
      name: '13 hours',
    });

    fireEvent.focus(hourOption);
    await user.keyboard('{Enter}');

    expect(onChange).toHaveBeenLastCalledWith({ value: '13:45:30' });
  });

  test('does not commit a popup option on mousedown alone (WCAG 2.5.2)', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Grommet>
        <TimeInput id="time-pointer-cancel" format="24" onChange={onChange} />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));
    const drop = document.getElementById('time-pointer-cancel__drop');
    const hourList = within(drop as HTMLElement).getByRole('listbox', {
      name: 'hour',
    });
    const hourOption = within(hourList).getByRole('option', {
      name: '05 hours',
    });

    // Press down on the option without releasing - must NOT commit.
    fireEvent.mouseDown(hourOption, { button: 0 });
    expect(onChange).not.toHaveBeenCalled();

    // A real click (down + up on the same element) must commit.
    await user.click(hourOption);
    expect(onChange).toHaveBeenCalled();
  });

  test('links trigger aria-controls to popup id when id is provided', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput id="time-a11y" format="24" defaultValue="13:45:30" />
      </Grommet>,
    );

    const trigger = screen.getByRole('button', { name: 'Choose time' });
    expect(trigger).toHaveAttribute('aria-controls', 'time-a11y__drop');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);

    const popup = document.getElementById('time-a11y__drop');
    expect(popup).toBeTruthy();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', 'time-a11y__drop');
  });

  test('does not show an active section before focus', () => {
    render(
      <Grommet>
        <TimeInput format="12" />
      </Grommet>,
    );

    screen.getAllByRole('spinbutton').forEach((segment) => {
      expect(segment).toHaveAttribute('data-active', 'false');
    });
  });

  test('allows clicking directly on a non-first segment to focus it', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" defaultValue="12:34:56" />
      </Grommet>,
    );

    const meridiemSegment = getSegment('meridiem');
    await user.click(meridiemSegment);

    expect(meridiemSegment).toHaveFocus();
  });

  test('keeps focus within the container while moving between segments', async () => {
    const user = userEvent.setup();

    render(
      <Grommet theme={{ global: { colors: { focus: '#FF0000' } } }}>
        <TimeInput format="24" defaultValue="12:34:56" />
      </Grommet>,
    );

    const hourSegment = getSegment('hours');
    const minuteSegment = getSegment('minutes');
    const container = screen.getByRole('group').parentElement
      ?.parentElement as HTMLElement;

    await user.click(hourSegment);
    expect(hourSegment).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(minuteSegment).toHaveFocus();
    expect(container).toContainElement(minuteSegment);
  });

  test('keeps segment typing active for two-digit entry', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="00:00:00" />
      </Grommet>,
    );

    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    await user.click(hourSegment);
    expect(hourSegment).toHaveFocus();

    await user.keyboard('12');

    expect(screen.getByRole('spinbutton', { name: 'minutes' })).toHaveFocus();
    expect(hourSegment).toHaveTextContent('12');
  });

  test('supports two-digit hour entry after tabbing to first segment', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="00:00:00" />
      </Grommet>,
    );

    await user.tab();
    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    expect(hourSegment).toHaveFocus();

    await user.keyboard('12');

    expect(hourSegment).toHaveTextContent('12');
    expect(screen.getByRole('spinbutton', { name: 'minutes' })).toHaveFocus();
  });

  test('supports typing 11 in each segment while navigating by Tab', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="00:00:00" />
      </Grommet>,
    );

    await user.tab();
    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    expect(hourSegment).toHaveFocus();
    await user.keyboard('11');
    expect(hourSegment).toHaveTextContent('11');

    const minuteSegment = screen.getByRole('spinbutton', { name: 'minutes' });
    expect(minuteSegment).toHaveFocus();
    await user.keyboard('11');
    expect(minuteSegment).toHaveTextContent('11');

    const secondSegment = screen.getByRole('spinbutton', { name: 'seconds' });
    expect(secondSegment).toHaveFocus();
    await user.keyboard('11');
    expect(secondSegment).toHaveTextContent('11');
    expect(secondSegment).toHaveFocus();
  });

  test('allows Tab to leave the component past the trigger button', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <div>
          <TimeInput format="24" showSeconds defaultValue="00:00:00" />
          <button type="button">after</button>
        </div>
      </Grommet>,
    );

    const secondSegment = screen.getByRole('spinbutton', { name: 'seconds' });
    await user.click(secondSegment);
    expect(secondSegment).toHaveFocus();

    // First hop lands on the "Choose time" trigger button, which is also
    // part of the component's own tab order.
    await user.tab();
    expect(screen.getByRole('button', { name: 'Choose time' })).toHaveFocus();

    // Second hop should fully leave the component.
    await user.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
  });

  test('allows Shift+Tab to leave the component before the first segment', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <div>
          <button type="button">before</button>
          <TimeInput format="24" showSeconds defaultValue="00:00:00" />
        </div>
      </Grommet>,
    );

    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    await user.click(hourSegment);
    expect(hourSegment).toHaveFocus();

    await user.tab({ shift: true });

    expect(screen.getByRole('button', { name: 'before' })).toHaveFocus();
  });

  test('does not trap focus back on the first segment when nothing precedes it', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="00:00:00" />
      </Grommet>,
    );

    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    await user.click(hourSegment);
    expect(hourSegment).toHaveFocus();

    await user.tab({ shift: true });

    // With no preceding focusable element on the page, focus falls through
    // to document.body; onSegmentBlur must not yank it back onto the segment.
    expect(document.body).toHaveFocus();
  });

  test('does not reclaim focus after a segment blurs to the document body', async () => {
    const user = userEvent.setup();
    let animationFrameCallback: FrameRequestCallback | undefined;
    const requestAnimationFrameSpy = jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        animationFrameCallback = callback;
        return 0;
      });

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="00:00:00" />
      </Grommet>,
    );

    const hourSegment = screen.getByRole('spinbutton', { name: 'hours' });
    try {
      await user.click(hourSegment);
      await user.tab({ shift: true });

      expect(requestAnimationFrameSpy).toHaveBeenCalledTimes(1);
      expect(animationFrameCallback).toBeDefined();

      act(() => {
        animationFrameCallback?.(0);
      });
      await waitFor(() => {
        expect(document.body).toHaveFocus();
      });
    } finally {
      requestAnimationFrameSpy.mockRestore();
    }
  });

  test('updates active section via arrows and digits', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="00:00:00" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Home}');
    await user.keyboard('1');
    await user.keyboard('2');
    await user.keyboard('3');
    await user.keyboard('4');

    expect(getDisplayInput()).toHaveValue('12:34:00');
  });

  test('announces active section value through aria-valuetext', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" defaultValue="12:35:10" />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);
    await user.keyboard('{Home}');

    await waitFor(() => {
      expect(input).toHaveAttribute('aria-valuetext', '12 hours');
    });

    await user.keyboard('{ArrowRight}');
    await waitFor(() => {
      expect(getSegment('minutes')).toHaveAttribute(
        'aria-valuetext',
        '35 minutes',
      );
    });
  });

  test('does not push a live-region announcement when focusing a segment', async () => {
    const user = userEvent.setup();
    const announceSpy = jest.fn();

    render(
      <AnnounceContext.Provider value={announceSpy}>
        <Grommet>
          <TimeInput format="12" defaultValue="12:34:56" />
        </Grommet>
      </AnnounceContext.Provider>,
    );

    await user.click(getSegment('hours'));
    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowRight}');

    // the section name/value is already conveyed natively via
    // aria-label/aria-valuetext when focus moves to a segment, so no
    // manual announcement should accompany plain segment navigation
    expect(
      announceSpy.mock.calls.some(([message]) =>
        /selected|hours|minutes|seconds/i.test(String(message)),
      ),
    ).toBe(false);
  });

  test('announces the openDrop hint once when the component first gains focus', async () => {
    const user = userEvent.setup();
    const announceSpy = jest.fn();

    render(
      <AnnounceContext.Provider value={announceSpy}>
        <Grommet>
          <TimeInput format="12" defaultValue="12:34:56" />
        </Grommet>
      </AnnounceContext.Provider>,
    );

    await user.click(getSegment('hours'));

    expect(
      announceSpy.mock.calls.filter(
        ([message]) => message === 'Press space to open time picker',
      ),
    ).toHaveLength(1);

    announceSpy.mockClear();

    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowRight}');

    // moving between segments within the already-focused component
    // should not repeat the hint
    expect(
      announceSpy.mock.calls.some(
        ([message]) => message === 'Press space to open time picker',
      ),
    ).toBe(false);
  });

  test('uses currentValue message key for current value announcements', async () => {
    const user = userEvent.setup();
    const announceSpy = jest.fn();

    render(
      <AnnounceContext.Provider value={announceSpy}>
        <Grommet>
          <TimeInput
            format="12"
            showSeconds
            defaultValue="12:34:56"
            messages={{
              currentValue: 'Now {hour}:{minute}:{second}{period}',
            }}
          />
        </Grommet>
      </AnnounceContext.Provider>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{ArrowUp}');

    await waitFor(() => {
      expect(
        announceSpy.mock.calls.some(
          ([message, mode]) =>
            mode === 'polite' &&
            /^Now \d{1,2}:34:56\s(AM|PM)$/.test(String(message)),
        ),
      ).toBe(true);
    });
  });

  test('announces the current value without seconds when hidden', async () => {
    const user = userEvent.setup();
    const announceSpy = jest.fn();

    render(
      <AnnounceContext.Provider value={announceSpy}>
        <Grommet>
          <TimeInput
            format="12"
            messages={{
              currentValueWithoutSeconds: 'Now {hour}:{minute}{period}',
            }}
          />
        </Grommet>
      </AnnounceContext.Provider>,
    );

    await user.click(getSegment('hours'));
    await user.keyboard('1234p');

    expect(announceSpy).toHaveBeenCalledWith('Now 12:34 PM', 'polite');
  });

  test('uses currentValue message key without period in 24h format', async () => {
    const user = userEvent.setup();
    const announceSpy = jest.fn();

    render(
      <AnnounceContext.Provider value={announceSpy}>
        <Grommet>
          <TimeInput
            format="24"
            showSeconds
            defaultValue="12:34:56"
            messages={{
              currentValue: 'Now {hour}:{minute}:{second}{period}',
            }}
          />
        </Grommet>
      </AnnounceContext.Provider>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{ArrowUp}');

    await waitFor(() => {
      expect(
        announceSpy.mock.calls.some(([message, mode]) => {
          const text = String(message);
          return mode === 'polite' && /^Now \d{1,2}:\d{2}:\d{2}$/.test(text);
        }),
      ).toBe(true);
    });
  });

  test('associates the FormField label once with the segment group via aria-labelledby', () => {
    const { asFragment } = render(
      <Grommet>
        <Form>
          <FormField
            htmlFor="appointment-time"
            name="value"
            label="Choose an appointment time"
          >
            <TimeInput id="appointment-time" name="value" format="24" />
          </FormField>
        </Form>
      </Grommet>,
    );

    expect(screen.getByText('Choose an appointment time')).toHaveAttribute(
      'id',
      'grommet-appointment-time__label',
    );

    const group = screen.getByRole('group');
    expect(group).toHaveAttribute(
      'aria-labelledby',
      'grommet-appointment-time__label',
    );
    expect(within(group).getByRole('spinbutton', { name: 'hours' })).toBe(
      getSegment('hours'),
    );
    // segment labels stay focused on the section name, not repeated
    // sentence text, since the group label is only announced once
    expect(getSegment('hours')).not.toHaveAttribute('aria-describedby');
    expect(getSegment('minutes')).not.toHaveAttribute('aria-describedby');

    // the FormField label takes precedence, so no fallback aria-label
    // should be set on the group
    expect(group).not.toHaveAttribute('aria-label');
    expect(asFragment()).toMatchSnapshot();
  });

  test('links FormField error text to every segment via aria-describedby/aria-invalid', () => {
    render(
      <Grommet>
        <Form>
          <FormField
            htmlFor="appointment-time"
            name="value"
            label="Choose an appointment time"
            error="Time is required"
          >
            <TimeInput id="appointment-time" name="value" format="24" />
          </FormField>
        </Form>
      </Grommet>,
    );

    const errorMessage = screen.getByText('Time is required');
    const errorId = errorMessage.getAttribute('id');
    expect(errorId).toBeTruthy();

    ['hours', 'minutes'].forEach((segmentName) => {
      const segment = screen.getByRole('spinbutton', { name: segmentName });
      expect(segment).toHaveAttribute('aria-invalid', 'true');
      expect(segment).toHaveAttribute('aria-describedby', errorId);
    });
  });
  test('links a whole-value error to every segment when the time is complete', () => {
    render(
      <Grommet>
        <Form>
          <FormField
            htmlFor="appointment-time"
            name="value"
            label="Choose an appointment time"
            error="Time is unavailable"
          >
            <TimeInput
              id="appointment-time"
              name="value"
              format="24"
              defaultValue="14:30"
            />
          </FormField>
        </Form>
      </Grommet>,
    );

    const errorId = screen.getByText('Time is unavailable').getAttribute('id');
    expect(errorId).toBeTruthy();

    ['hours', 'minutes'].forEach((segmentName) => {
      const segment = screen.getByRole('spinbutton', { name: segmentName });
      expect(segment).toHaveAttribute('aria-invalid', 'true');
      expect(segment).toHaveAttribute('aria-describedby', errorId);
    });
  });
  test('scopes the FormField error to segments still missing a value', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <Form>
          <FormField
            htmlFor="appointment-time"
            name="value"
            label="Choose an appointment time"
            error="Time is required"
          >
            <TimeInput id="appointment-time" name="value" format="24" />
          </FormField>
        </Form>
      </Grommet>,
    );

    await user.click(screen.getByRole('spinbutton', { name: 'minutes' }));
    await user.keyboard('30');

    const errorId = screen.getByText('Time is required').getAttribute('id');

    const hoursSegment = screen.getByRole('spinbutton', { name: 'hours' });
    expect(hoursSegment).toHaveAttribute('aria-invalid', 'true');
    expect(hoursSegment).toHaveAttribute('aria-describedby', errorId);

    const minutesSegment = screen.getByRole('spinbutton', { name: 'minutes' });
    expect(minutesSegment).not.toHaveAttribute('aria-invalid');
    expect(minutesSegment).not.toHaveAttribute('aria-describedby');
  });

  test('preserves a consumer aria-describedby on every segment while scoping the FormField error id', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <Form>
          <FormField
            htmlFor="appointment-time"
            name="value"
            label="Choose an appointment time"
            error="Time is required"
          >
            <TimeInput
              id="appointment-time"
              name="value"
              format="24"
              aria-describedby="time-hint"
            />
          </FormField>
        </Form>
        <span id="time-hint">24-hour format</span>
      </Grommet>,
    );

    await user.click(screen.getByRole('spinbutton', { name: 'minutes' }));
    await user.keyboard('30');

    const errorId = screen.getByText('Time is required').getAttribute('id');

    const hoursSegment = screen.getByRole('spinbutton', { name: 'hours' });
    expect(hoursSegment).toHaveAttribute(
      'aria-describedby',
      `time-hint ${errorId}`,
    );

    const minutesSegment = screen.getByRole('spinbutton', { name: 'minutes' });
    expect(minutesSegment).toHaveAttribute('aria-describedby', 'time-hint');
  });

  test('falls back to the inputLabel message when there is no FormField label', () => {
    render(
      <Grommet>
        <TimeInput format="24" showSeconds />
      </Grommet>,
    );

    expect(screen.getByRole('group')).toHaveAttribute(
      'aria-label',
      'Time input',
    );
  });

  test('uses sectionHours/sectionMinutes message keys for segment labels', async () => {
    render(
      <Grommet>
        <TimeInput
          format="12"
          defaultValue="12:34:56"
          messages={{
            sectionHours: 'heures',
            sectionMinutes: 'minutes-fr',
          }}
        />
      </Grommet>,
    );

    expect(
      screen.getByRole('spinbutton', { name: 'heures' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('spinbutton', { name: 'minutes-fr' }),
    ).toBeInTheDocument();
  });

  test('updates spinbutton range metadata for the active section', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" defaultValue="12:35:10" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Home}');

    await waitFor(() => {
      expect(input).toHaveAttribute('aria-valuenow', '12');
      expect(input).toHaveAttribute('aria-valuemin', '1');
      expect(input).toHaveAttribute('aria-valuemax', '12');
    });

    await user.keyboard('{ArrowRight}');
    await waitFor(() => {
      expect(getSegment('minutes')).toHaveAttribute('aria-valuenow', '35');
      expect(getSegment('minutes')).toHaveAttribute('aria-valuemin', '0');
      expect(getSegment('minutes')).toHaveAttribute('aria-valuemax', '59');
    });

    await user.keyboard('{End}');
    await waitFor(() => {
      expect(getSegment('meridiem')).toHaveAttribute('aria-valuenow', '1');
      expect(getSegment('meridiem')).toHaveAttribute('aria-valuemin', '0');
      expect(getSegment('meridiem')).toHaveAttribute('aria-valuemax', '1');
    });
  });

  test('selects hour section on focus in empty state', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('hh:mm:ss aa');
      expect(input).toHaveFocus();
    });

    expect(input).not.toHaveAttribute('aria-valuenow');
    expect(input).toHaveAttribute('aria-valuemin', '1');
    expect(input).toHaveAttribute('aria-valuemax', '12');
  });

  test('moves between placeholder sections with ArrowRight in empty state', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    expect(input).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(getSegment('minutes')).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(getSegment('seconds')).toHaveFocus();
  });

  test('selects minute section when clicking minute token in empty state', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.click(screen.getByText('mm'));
    expect(getSegment('minutes')).toHaveFocus();

    await user.keyboard('15');
    expect(getDisplayInput()).toHaveValue('hh:15:ss aa');
  });

  test('keeps clicked placeholder section active for hh, mm, ss, and aa', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);
    await user.click(screen.getByText('hh'));
    expect(getSegment('hours')).toHaveFocus();

    await user.click(screen.getByText('mm'));
    expect(getSegment('minutes')).toHaveFocus();

    await user.click(screen.getByText('ss'));
    expect(getSegment('seconds')).toHaveFocus();

    await user.click(screen.getByText('aa'));
    expect(getSegment('meridiem')).toHaveFocus();
  });

  test('uses directly clicked placeholder token on first click', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    await user.click(screen.getByText('ss'));
    expect(getSegment('seconds')).toHaveFocus();
  });

  test('reports partial section changes during entry and clearing', async () => {
    const user = userEvent.setup();
    const onPartialChange = jest.fn();

    render(
      <Grommet>
        <TimeInput
          format="24"
          defaultValue="12:34:00"
          {...({ onPartialChange } as object)}
        />
      </Grommet>,
    );

    const hourSegment = getSegment('hours');
    await user.click(hourSegment);
    await user.keyboard('1');

    expect(onPartialChange).toHaveBeenLastCalledWith(
      { hour: 1, minute: 34, second: 0 },
      0,
    );

    await user.keyboard('{ArrowRight}{Backspace}');

    expect(onPartialChange).toHaveBeenLastCalledWith(
      { hour: 1, minute: undefined, second: 0 },
      1,
    );
  });

  test('selects the expected section around a separator midpoint', () => {
    render(
      <Grommet>
        <TimeInput format="12" defaultValue="12:34:56" />
      </Grommet>,
    );

    const sections = [
      [getSegment('hours'), 0, 20],
      [getSegment('minutes'), 30, 50],
      [getSegment('seconds'), 60, 80],
      [getSegment('meridiem'), 90, 110],
    ] as const;

    sections.forEach(([segment, left, right]) => {
      jest.spyOn(segment, 'getBoundingClientRect').mockReturnValue({
        left,
        right,
      } as DOMRect);
    });

    const separator = screen.getAllByText(':')[0];
    fireEvent.mouseDown(separator, {
      button: 0,
      clientX: 25,
    });

    expect(getSegment('hours')).toHaveFocus();

    fireEvent.mouseDown(separator, {
      button: 0,
      clientX: 26,
    });

    expect(getSegment('minutes')).toHaveFocus();
  });

  test('supports uncontrolled initial value', () => {
    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="13:05:09" />
      </Grommet>,
    );

    expect(getDisplayInput()).toHaveValue('01:05:09 PM');
  });

  test('clears only the active section when deleting from a complete value', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="12:34:56" />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);
    await user.keyboard('{Home}');
    await user.keyboard('{Backspace}');

    expect(getDisplayInput()).toHaveValue('hh:34:56 PM');
  });

  test('keeps selection on cleared middle sections after delete', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="12:34:56" />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);
    await user.keyboard('{Home}{ArrowRight}');
    await user.keyboard('{Backspace}');

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('12:mm:56 PM');
      expect(getSegment('minutes')).toHaveFocus();
    });

    await user.keyboard('{ArrowRight}');
    await user.keyboard('{Backspace}');

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('12:mm:ss PM');
      expect(getSegment('seconds')).toHaveFocus();
    });
  });

  test('applies minuteStep to keyboard increments', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput
          format="24"
          showSeconds
          defaultValue="10:30:00"
          minuteStep={15}
        />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);
    await user.keyboard('{Home}{ArrowRight}');

    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:45:00');

    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:00:00');
  });

  test('initializes empty 24-hour sections based on arrow direction', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" />
      </Grommet>,
    );

    const hourInput = getSegment('hours');
    await user.click(hourInput);
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('00:mm');

    const minuteInput = getSegment('minutes');
    await user.click(minuteInput);
    await user.keyboard('{ArrowDown}');
    expect(getDisplayInput()).toHaveValue('00:59');
  });

  test('initializes empty 12-hour sections based on arrow direction', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    const hourInput = getSegment('hours');
    await user.click(hourInput);
    await user.keyboard('{ArrowDown}');
    expect(getDisplayInput()).toHaveValue('12:mm:ss aa');

    const minuteInput = getSegment('minutes');
    await user.click(minuteInput);
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('12:00:ss aa');
  });

  test('submits only committed value and never section placeholders', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <form aria-label="native-form">
          <TimeInput format="12" showSeconds name="alarmTime" />
        </form>
      </Grommet>,
    );

    const form = screen.getByRole('form', { name: 'native-form' });
    const input = getSegment('hours');

    await user.click(input);
    await user.keyboard('1');

    const partialFormData = new FormData(form as HTMLFormElement);
    expect(partialFormData.get('alarmTime')).toBe('');

    await user.keyboard('23456p');

    const completeFormData = new FormData(form as HTMLFormElement);
    expect(completeFormData.get('alarmTime')).toBe('12:34:56');
  });

  test('disables both spinbutton and trigger button when disabled', () => {
    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="09:45:10" disabled />
      </Grommet>,
    );

    expect(getSegment('hours')).toHaveAttribute('aria-disabled', 'true');
    expect(getSegment('minutes')).toHaveAttribute('aria-disabled', 'true');
    expect(getSegment('seconds')).toHaveAttribute('aria-disabled', 'true');
    expect(getSegment('meridiem')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Choose time' })).toBeDisabled();
  });

  test('read-only mode hides trigger and prevents keyboard edits and drop open', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput
          id="read-only-picker"
          format="12"
          showSeconds
          defaultValue="00:00:00"
          readOnly
        />
      </Grommet>,
    );

    const input = getSegment('hours');
    expect(screen.queryByRole('button', { name: 'Choose time' })).toBeNull();

    await user.click(input);
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await user.keyboard('{Home}99');

    expect(document.getElementById('read-only-picker__drop')).toBeNull();
    expect(getDisplayInput()).toHaveValue('12:00:00 AM');
  });

  test('read-only mode does not show active section highlight on focus', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" defaultValue="00:00:00" readOnly />
      </Grommet>,
    );

    const hourSegment = getSegment('hours');
    await user.click(hourSegment);

    expect(hourSegment).toHaveAttribute('data-active', 'false');
  });

  test('supports controlled updates', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    const ControlledHarness = () => {
      const [value, setValue] = React.useState('09:10:11');
      return (
        <>
          <TimeInput
            format="24"
            showSeconds
            value={value}
            onChange={({ value: nextValue }) => {
              onChange(nextValue);
              setValue(nextValue || '');
            }}
          />
          <button
            type="button"
            onClick={() => setValue('10:20:30')}
            aria-label="set-controlled-value"
          >
            set
          </button>
        </>
      );
    };

    render(
      <Grommet>
        <ControlledHarness />
      </Grommet>,
    );

    const input = getSegment('hours');
    expect(getDisplayInput()).toHaveValue('09:10:11');

    await user.click(input);
    await user.keyboard('{Home}12');

    expect(onChange).toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: 'set-controlled-value' }),
    );
    expect(getDisplayInput()).toHaveValue('10:20:30');
  });

  test('closes picker when focus leaves popup', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput
          id="focus-leave-picker"
          format="24"
          defaultValue="13:45:30"
        />
        <button type="button" aria-label="outside-focus-target">
          outside
        </button>
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');

    expect(document.getElementById('focus-leave-picker__drop')).toBeTruthy();

    await user.click(screen.getByText('outside'));
    expect(document.getElementById('focus-leave-picker__drop')).toBeNull();
  });

  test('keeps focus inside picker on continuous Tab navigation', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput
          id="tab-cycle-picker"
          format="24"
          showSeconds
          defaultValue="13:45:30"
        />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const minuteList = screen.getByRole('listbox', { name: 'minute' });
    const secondList = screen.getByRole('listbox', { name: 'second' });

    const selectedHourOption = within(hourList).getByRole('option', {
      name: '13 hours',
    });
    const selectedMinuteOption = within(minuteList).getByRole('option', {
      name: '45 minutes',
    });
    const selectedSecondOption = within(secondList).getByRole('option', {
      name: '30 seconds',
    });

    await user.click(selectedHourOption);
    expect(selectedHourOption).toHaveFocus();

    await user.tab();
    await waitFor(() => {
      expect(selectedMinuteOption).toHaveFocus();
    });
    expect(document.getElementById('tab-cycle-picker__drop')).toBeTruthy();

    await user.tab();
    await waitFor(() => {
      expect(selectedSecondOption).toHaveFocus();
    });
    expect(document.getElementById('tab-cycle-picker__drop')).toBeTruthy();

    await user.tab();
    await waitFor(() => {
      expect(selectedHourOption).toHaveFocus();
    });
    expect(document.getElementById('tab-cycle-picker__drop')).toBeTruthy();
  });

  test('moves from minute to hour with ArrowLeft in popup', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="13:45:30" />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const minuteList = screen.getByRole('listbox', { name: 'minute' });
    const selectedMinuteOption = within(minuteList)
      .getAllByRole('option')
      .find((option) => option.getAttribute('aria-selected') === 'true');

    expect(selectedMinuteOption).toBeTruthy();
    fireEvent.keyDown(selectedMinuteOption as HTMLElement, {
      key: 'ArrowLeft',
    });

    await waitFor(() => {
      expect(document.activeElement?.getAttribute('aria-label')).toMatch(
        /hours/,
      );
    });
  });

  test('moves from second to minute to hour with ArrowLeft in popup', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="13:45:30" />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const secondList = screen.getByRole('listbox', { name: 'second' });
    const selectedSecondOption = within(secondList)
      .getAllByRole('option')
      .find((option) => option.getAttribute('aria-selected') === 'true');

    expect(selectedSecondOption).toBeTruthy();
    fireEvent.keyDown(selectedSecondOption as HTMLElement, {
      key: 'ArrowLeft',
    });

    await waitFor(() => {
      expect(document.activeElement?.getAttribute('aria-label')).toMatch(
        /minutes/,
      );
    });

    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: 'ArrowLeft',
    });

    await waitFor(() => {
      expect(document.activeElement?.getAttribute('aria-label')).toMatch(
        /hours/,
      );
    });
  });

  test('supports option selection by click for touch-like interactions', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="01:00:00" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    await user.click(
      within(hourList).getByRole('option', { name: '07 hours' }),
    );

    expect(getDisplayInput()).toHaveValue('07:00:00');
  });

  test('announces popup option values with their section type', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="07:15:20" />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    expect(
      screen.getByRole('option', { name: '07 hours' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: '15 minutes' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: '20 seconds' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: 'AM meridiem' }),
    ).toBeInTheDocument();
  });

  test('updates minute and second on first click when selected values are deep in list', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="01:45:50" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');

    const minuteList = screen.getByRole('listbox', { name: 'minute' });
    const secondList = screen.getByRole('listbox', { name: 'second' });

    await user.click(
      within(minuteList).getByRole('option', { name: '10 minutes' }),
    );
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('01:10:50');
    });

    await user.click(
      within(secondList).getByRole('option', { name: '08 seconds' }),
    );
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('01:10:08');
    });
  });

  test('persists first option click after wheel scrolling in hour, minute, and second lists', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="05:55:55" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const minuteList = screen.getByRole('listbox', { name: 'minute' });
    const secondList = screen.getByRole('listbox', { name: 'second' });

    fireEvent.wheel(minuteList, { deltaY: 120 });
    await user.click(
      within(minuteList).getByRole('option', { name: '22 minutes' }),
    );
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('05:22:55');
    });

    fireEvent.wheel(secondList, { deltaY: -120 });
    await user.click(
      within(secondList).getByRole('option', { name: '11 seconds' }),
    );
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('05:22:11');
    });

    fireEvent.wheel(hourList, { deltaY: 120 });
    await user.click(
      within(hourList).getByRole('option', { name: '08 hours' }),
    );
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('08:22:11');
    });
  });

  test('auto-scrolls minute and second columns to selected values on open', async () => {
    const user = userEvent.setup();
    const offsetHeightDescriptor = Object.getOwnPropertyDescriptor(
      window.HTMLElement.prototype,
      'offsetHeight',
    );
    const clientHeightDescriptor = Object.getOwnPropertyDescriptor(
      window.HTMLElement.prototype,
      'clientHeight',
    );
    const offsetTopDescriptor = Object.getOwnPropertyDescriptor(
      window.HTMLElement.prototype,
      'offsetTop',
    );

    Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get() {
        return 40;
      },
    });

    Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get() {
        return this.getAttribute?.('role') === 'listbox' ? 200 : 40;
      },
    });

    Object.defineProperty(window.HTMLElement.prototype, 'offsetTop', {
      configurable: true,
      get() {
        const optionKey = this.getAttribute?.('data-option-key');
        if (!optionKey) return 0;

        const [, rawValue] = optionKey.split('-');
        const numericValue = Number(rawValue);
        return Number.isFinite(numericValue) ? numericValue * 40 : 0;
      },
    });

    try {
      render(
        <Grommet>
          <TimeInput format="12" showSeconds defaultValue="00:30:20" />
        </Grommet>,
      );

      await user.click(screen.getByRole('button', { name: 'Choose time' }));

      const minuteList = screen.getByRole('listbox', { name: 'minute' });
      const secondList = screen.getByRole('listbox', { name: 'second' });

      await waitFor(() => {
        expect(minuteList.scrollTop).toBeGreaterThan(0);
        expect(secondList.scrollTop).toBeGreaterThan(0);
      });
    } finally {
      if (offsetHeightDescriptor) {
        Object.defineProperty(
          window.HTMLElement.prototype,
          'offsetHeight',
          offsetHeightDescriptor,
        );
      }

      if (clientHeightDescriptor) {
        Object.defineProperty(
          window.HTMLElement.prototype,
          'clientHeight',
          clientHeightDescriptor,
        );
      }

      if (offsetTopDescriptor) {
        Object.defineProperty(
          window.HTMLElement.prototype,
          'offsetTop',
          offsetTopDescriptor,
        );
      }
    }
  });

  test('does not leak Box pad prop onto popup option DOM nodes', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="01:00:00" />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const option = within(hourList).getByRole('option', { name: '01 hours' });

    expect(option).not.toHaveAttribute('pad');
  });

  test('moves focus to hour-12 when opened via icon from placeholder state', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const hourList = screen.getByRole('listbox', { name: 'hour' });

    await waitFor(() => {
      expect(
        within(hourList).getByRole('option', { name: '12 hours' }),
      ).toHaveFocus();
    });
  });

  test('does not mark options selected when opened from placeholder state', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const minuteList = screen.getByRole('listbox', { name: 'minute' });
    const secondList = screen.getByRole('listbox', { name: 'second' });
    const periodList = screen.getByRole('listbox', { name: 'period' });

    expect(
      within(hourList)
        .getAllByRole('option')
        .some((option) => option.getAttribute('aria-selected') === 'true'),
    ).toBe(false);
    expect(
      within(minuteList)
        .getAllByRole('option')
        .some((option) => option.getAttribute('aria-selected') === 'true'),
    ).toBe(false);
    expect(
      within(secondList)
        .getAllByRole('option')
        .some((option) => option.getAttribute('aria-selected') === 'true'),
    ).toBe(false);
    expect(
      within(periodList)
        .getAllByRole('option')
        .some((option) => option.getAttribute('aria-selected') === 'true'),
    ).toBe(false);
  });

  test('allows replacing hour with leading zero in 12-hour format', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="07:30:00" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Home}05');

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('05:30:00 AM');
    });
  });

  test('emits onChange with object payload containing value', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();

    render(
      <Grommet>
        <TimeInput
          format="24"
          showSeconds
          defaultValue="00:00:00"
          onChange={onChange}
        />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    await user.keyboard('{Home}1');

    expect(onChange).toHaveBeenCalled();
    const firstCallArg = onChange.mock.calls[0][0];
    expect(firstCallArg).toHaveProperty('value');
    expect(typeof firstCallArg.value).toBe('string');
  });

  test('applies fallback logic when typing invalid 2-digit combination in hour section', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="07:30:00" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    // Type "22" in HH section
    // Expected: 2 is pending, second 2 makes 22 invalid for 12h (max 12)
    // Fallback: use first digit (2) for HH, apply second digit (2) to MM
    // Result: 02:02:00 AM
    await user.keyboard('{Home}22');

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('02:02:00 AM');
    });
  });

  test('applies fallback logic when typing invalid 2-digit combination in minute section', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="02:30:00" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    // Navigate to MM section: {Home} to go to HH, then {ArrowRight} to move to MM
    await user.keyboard('{Home}{ArrowRight}');
    // Type "66" in MM section
    // Expected: 6 is pending, second 6 makes 66 invalid (max 59)
    // Fallback: use first digit (6) for MM, apply second digit (6) to SS
    // Result: 02:06:06 AM
    await user.keyboard('66');

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('02:06:06 AM');
    });
  });

  test('handles 222 digit sequence in 24-hour format', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="07:30:00" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    // Type 222 starting at HH
    // Digit 1: "2" → HH=02, stay on HH
    // Digit 2: "2" combined with first → HH=22, move to MM
    // Digit 3: "2" → MM=02, stay on MM
    await user.keyboard('{Home}222');

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('22:02:00');
    });
  });

  test('handles 2222 digit sequence in 24-hour format', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="07:30:00" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    // Type 2222 starting at HH
    // Digit 1: "2" → HH=02, stay on HH
    // Digit 2: "2" → HH=22, move to MM
    // Digit 3: "2" → MM=02, stay on MM
    // Digit 4: "2" → MM=22, move to SS
    await user.keyboard('{Home}2222');

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('22:22:00');
    });
  });

  test('does not wrap focus back to HH after completing full time entry', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds defaultValue="00:00:00" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    // Type 12:34:56 complete time
    // After entering 56 in SS, focus should stay on SS
    await user.keyboard('{Home}123456');

    // Should be 12:34:56
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('12:34:56');
    });

    // Verify typing another digit stays on SS (doesn't wrap to HH)
    // When typing 4 on SS with value 56, it becomes the first digit buffer
    // So 56 becomes 04 (4 is first digit, 0 is pending display)
    await user.keyboard('4');
    await waitFor(() => {
      // Focus stays on SS, 4 becomes first digit (SS = 04)
      expect(getDisplayInput()).toHaveValue('12:34:04');
    });

    // Type another digit to complete the second digit in SS
    // 4 + 5 = 45 (valid)
    await user.keyboard('5');
    await waitFor(() => {
      // 4 + 5 = 45, and focus stays on SS (not wrapping back to HH)
      expect(getDisplayInput()).toHaveValue('12:34:45');
    });
  });

  test('stays on the last section when an invalid hour overflows into it', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" defaultValue="07:30" />
      </Grommet>,
    );

    const input = getSegment('hours');
    await user.click(input);
    // "25" is invalid for HH, so HH=02 and the 5 overflows into MM.
    // MM is the last section, so focus should stay there instead of
    // wrapping back to HH.
    await user.keyboard('{Home}25');

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('02:05');
    });

    // The 5 is the first digit of MM, so the next digit completes MM
    await user.keyboard('3');
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('02:53');
    });

    // Typing more digits should still edit MM, not HH
    await user.keyboard('42');
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('02:42');
    });
    expect(getSegment('minutes')).toHaveFocus();
  });

  test('treats an overflowed digit as the first digit of the next section', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" defaultValue="07:30" />
      </Grommet>,
    );

    await user.click(getSegment('hours'));
    // "24" is invalid for HH, so HH=02 and the 4 overflows into MM as its
    // first digit. The next digit completes MM instead of replacing it.
    await user.keyboard('{Home}24');
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('02:04');
    });
    expect(getSegment('minutes')).toHaveFocus();

    await user.keyboard('5');
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('02:45');
    });
    expect(getSegment('minutes')).toHaveFocus();
  });

  test('keeps focus on minutes when an invalid 12-hour value overflows into them', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" defaultValue="09:30" />
      </Grommet>,
    );

    await user.click(getSegment('hours'));
    // "15" is invalid for a 12-hour HH, so HH=01 and the 5 overflows into
    // MM as its first digit. Focus stays on MM to allow its second digit.
    await user.keyboard('{Home}15');
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('01:05 AM');
    });
    expect(getSegment('minutes')).toHaveFocus();

    // The second digit completes MM, then focus moves on to AM/PM
    await user.keyboard('3');
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('01:53 AM');
    });
    expect(getSegment('meridiem')).toHaveFocus();
  });

  test('moves past minutes when an overflowed digit completes them', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" defaultValue="09:30" />
      </Grommet>,
    );

    await user.click(getSegment('hours'));
    // "17" is invalid for a 12-hour HH, so HH=01 and MM=07. No two-digit
    // minute can start with 7, so focus moves on to AM/PM.
    await user.keyboard('{Home}17');
    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('01:07 AM');
    });
    expect(getSegment('meridiem')).toHaveFocus();
  });

  test('does not modify typed minute values that do not match minuteStep', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds minuteStep={15} />
      </Grommet>,
    );

    const input = getSegment('hours');

    // Click and type a time with minute value 22 (does not match minuteStep={15})
    await user.click(input);
    await user.keyboard('12:22:00');

    // Expect the value to remain 12:22:00 (not snapped to 12:15:00 or 12:30:00)
    expect(getDisplayInput()).toHaveValue('12:22:00');
  });

  test('does not modify typed minute values 07 that do not match minuteStep', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds minuteStep={15} />
      </Grommet>,
    );

    const input = getSegment('hours');

    // Type a minute value that doesn't match the step
    await user.click(input);
    await user.keyboard('10:07:00');

    // Expect value to remain exactly as typed (not corrected to 10:00:00 or 10:15:00)
    expect(getDisplayInput()).toHaveValue('10:07:00');
  });

  test('does not modify pasted time values with misaligned minutes', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds minuteStep={15} />
      </Grommet>,
    );

    const input = getSegment('hours');

    // Click into the component and type a time with misaligned minute
    await user.click(input);
    await user.keyboard('14:22:30');

    // Value must be preserved exactly as typed (not snapped/corrected)
    expect(getDisplayInput()).toHaveValue('14:22:30');
  });

  test('applies compact HHMMSS paste contract in 24-hour format', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);

    const cases = [
      { pasted: '123456', expected: '12:34:56' },
      { pasted: '234559', expected: '23:45:59' },
      { pasted: '004559', expected: '00:45:59' },
    ];

    cases.forEach(({ pasted, expected }) => {
      fireEvent.paste(input, {
        clipboardData: {
          getData: () => pasted,
        },
      });

      expect(getDisplayInput()).toHaveValue(expected);
    });
  });

  test('applies compact HHMMSS paste contract in 12-hour format', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);

    const cases = [
      { pasted: '123456', expected: '12:34:56 PM' },
      { pasted: '234559', expected: '11:45:59 PM' },
      { pasted: '004559', expected: '12:45:59 AM' },
    ];

    cases.forEach(({ pasted, expected }) => {
      fireEvent.paste(input, {
        clipboardData: {
          getData: () => pasted,
        },
      });

      expect(getDisplayInput()).toHaveValue(expected);
    });
  });

  test('rejects incomplete compact paste values', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="09:30:00" />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);

    fireEvent.paste(input, {
      clipboardData: {
        getData: () => '2345',
      },
    });

    expect(getDisplayInput()).toHaveValue('09:30:00 AM');
  });

  test('uses explicit meridiem token only when AM or PM is a full token', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds defaultValue="09:30:00" />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);

    fireEvent.paste(input, {
      clipboardData: {
        getData: () => '11:22:33 PM',
      },
    });

    expect(getDisplayInput()).toHaveValue('11:22:33 PM');

    fireEvent.paste(input, {
      clipboardData: {
        getData: () => '112233 spam',
      },
    });

    expect(getDisplayInput()).toHaveValue('11:22:33 AM');
  });

  test('arrow keys still respect minuteStep increment', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput
          format="24"
          showSeconds
          defaultValue="10:00:00"
          minuteStep={15}
        />
      </Grommet>,
    );

    const input = getSegment('hours');

    // Click and navigate to minute section
    await user.click(input);
    await user.keyboard('{Home}{ArrowRight}'); // Move to MM section

    // Press ArrowUp to increment by minuteStep (15)
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:15:00');

    // Press ArrowUp again
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:30:00');

    // Continue incrementing: 45, 0 (wrap), 15, 30
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:45:00');

    // Wrap around at end (minute=45 + step=15 => 0)
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:00:00');
  });

  test('dropdown options reflect minuteStep intervals', async () => {
    const user = userEvent.setup();

    // Verify the minute options array generated for minuteStep={20} has correct values
    // by rendering with a controlled default value and arrow-keying through
    render(
      <Grommet>
        <TimeInput
          format="24"
          showSeconds
          defaultValue="10:00:00"
          minuteStep={20}
        />
      </Grommet>,
    );

    const input = getSegment('hours');

    // Navigate to MM section
    await user.click(input);
    await user.keyboard('{Home}{ArrowRight}'); // Move to MM section

    // Arrow through options - should step in multiples of 20 only
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:20:00');

    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:40:00');

    // Wraps from 40 back to 0
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:00:00');
  });

  test('normalizes invalid minuteStep values to avoid crashes', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput
          format="24"
          showSeconds
          defaultValue="10:00:00"
          minuteStep={0}
        />
      </Grommet>,
    );

    const input = getSegment('hours');

    await user.click(input);
    await user.keyboard('{Home}{ArrowRight}');
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('10:01:00');
  });

  test('in 24-hour mode without showSeconds, only hour and minute are interactive', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" defaultValue="13:45:30" />
      </Grommet>,
    );

    expect(
      screen.getByRole('spinbutton', { name: 'hours' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('spinbutton', { name: 'minutes' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('spinbutton', { name: 'seconds' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('spinbutton', { name: 'meridiem' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    expect(screen.getByRole('listbox', { name: 'hour' })).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'minute' })).toBeInTheDocument();
    expect(
      screen.queryByRole('listbox', { name: 'second' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('listbox', { name: 'period' }),
    ).not.toBeInTheDocument();
  });

  test('hides seconds by default in the 12-hour field and picker', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" defaultValue="13:45:30" />
      </Grommet>,
    );

    expect(getDisplayInput()).toHaveValue('01:45 PM');
    expect(getSegment('meridiem')).toBeInTheDocument();
    expect(
      screen.queryByRole('spinbutton', { name: 'seconds' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    expect(screen.getByRole('listbox', { name: 'period' })).toBeInTheDocument();
    expect(
      screen.queryByRole('listbox', { name: 'second' }),
    ).not.toBeInTheDocument();
  });

  test('auto-scrolls selected minute and second options on open', async () => {
    const user = userEvent.setup();
    const originalScrollIntoView = window.HTMLElement.prototype.scrollIntoView;
    const scrollIntoViewSpy = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoViewSpy;

    try {
      render(
        <Grommet>
          <TimeInput format="12" showSeconds defaultValue="00:30:20" />
        </Grommet>,
      );

      await user.click(screen.getByRole('button', { name: 'Choose time' }));

      const minuteList = screen.getByRole('listbox', { name: 'minute' });
      const secondList = screen.getByRole('listbox', { name: 'second' });

      const selectedMinuteOption = within(minuteList).getByRole('option', {
        name: '30 minutes',
      });
      const selectedSecondOption = within(secondList).getByRole('option', {
        name: '20 seconds',
      });

      await waitFor(() => {
        expect(scrollIntoViewSpy).toHaveBeenCalled();
      });

      expect(scrollIntoViewSpy.mock.contexts).toContain(selectedMinuteOption);
      expect(scrollIntoViewSpy.mock.contexts).toContain(selectedSecondOption);
    } finally {
      window.HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  test('keyboard focus ring clears when switching to mouse interaction', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" defaultValue="04:30:00" />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const hour4 = within(hourList).getByRole('option', { name: '04 hours' });
    const hour7 = within(hourList).getByRole('option', { name: '07 hours' });

    // Simulate prior keyboard focus (programmatic focus, as in a real
    // keyboard session where the option was navigated to via arrow keys).
    fireEvent.focus(hour4);
    expect(hour4).toHaveFocus();
    // Mouse click — keyboard ring should dismiss (focus leaves hour 4)
    await user.click(hour7);

    expect(document.activeElement).not.toBe(hour4);
  });

  test('does not scroll popup options after clicking to select one', async () => {
    const user = userEvent.setup();
    const offsetHeightDescriptor = Object.getOwnPropertyDescriptor(
      window.HTMLElement.prototype,
      'offsetHeight',
    );
    const clientHeightDescriptor = Object.getOwnPropertyDescriptor(
      window.HTMLElement.prototype,
      'clientHeight',
    );
    const offsetTopDescriptor = Object.getOwnPropertyDescriptor(
      window.HTMLElement.prototype,
      'offsetTop',
    );

    Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get() {
        return 40;
      },
    });

    Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get() {
        return this.getAttribute?.('role') === 'listbox' ? 200 : 40;
      },
    });

    Object.defineProperty(window.HTMLElement.prototype, 'offsetTop', {
      configurable: true,
      get() {
        const optionKey = this.getAttribute?.('data-option-key');
        if (!optionKey) return 0;

        const [, rawValue] = optionKey.split('-');
        const numericValue = Number(rawValue);
        return Number.isFinite(numericValue) ? numericValue * 40 : 0;
      },
    });

    try {
      render(
        <Grommet>
          <TimeInput format="12" showSeconds defaultValue="00:30:20" />
        </Grommet>,
      );

      await user.click(screen.getByRole('button', { name: 'Choose time' }));

      const minuteList = screen.getByRole('listbox', { name: 'minute' });
      await waitFor(() => {
        expect(minuteList.scrollTop).toBeGreaterThan(0);
      });

      const initialMinuteScrollTop = minuteList.scrollTop;
      const nextMinuteOption = within(minuteList).getByRole('option', {
        name: '31 minutes',
      });

      await user.click(nextMinuteOption);

      expect(getDisplayInput()).toHaveValue('12:31:20 AM');
      expect(minuteList.scrollTop).toBe(initialMinuteScrollTop);
    } finally {
      if (offsetHeightDescriptor) {
        Object.defineProperty(
          window.HTMLElement.prototype,
          'offsetHeight',
          offsetHeightDescriptor,
        );
      }

      if (clientHeightDescriptor) {
        Object.defineProperty(
          window.HTMLElement.prototype,
          'clientHeight',
          clientHeightDescriptor,
        );
      }

      if (offsetTopDescriptor) {
        Object.defineProperty(
          window.HTMLElement.prototype,
          'offsetTop',
          offsetTopDescriptor,
        );
      }
    }
  });

  test('applies anatomy-based theme tokens across the field and popup', async () => {
    const user = userEvent.setup();

    const customTheme: ThemeType = {
      timeInput: {
        container: {
          round: 'large',
          height: '500px',
          width: '500px',
        },
        value: {
          pad: { horizontal: 'large' },
          background: '#F8F8F8',
          round: 'small',
        },
        segment: {
          pad: 'large',
          background: '#F0F0F0',
          border: { color: '#123456', size: 'small' },
          elevation: 'small',
          height: 'large',
          margin: { left: 'xsmall' },
          round: '6px',
          width: 'large',
          color: '#112233',
          placeholder: {
            color: '#445566',
          },
          active: {
            background: '#FFD700',
            border: {
              color: '#FF0000',
              side: 'bottom',
              size: '3px',
              style: 'dashed',
            },
            elevation: 'xsmall',
            pad: 'xsmall',
            round: '12px',
            color: '#223344',
            size: 'large',
            weight: 700,
          },
        },
        dropButton: {
          icon: <span>Custom icon</span>,
          background: '#445566',
          color: '#FFFFFF',
          padding: { vertical: 'small', horizontal: 'medium' },
        },
        drop: {
          width: { width: '24rem', min: '20rem', max: '100%' },
          height: { min: 'small' },
          column: {
            height: { max: 'medium' },
            background: '#FAFAFA',
            round: 'small',
          },
          option: {
            container: {
              background: '#EEEEEE',
              border: { color: '#334455', size: '2px' },
              pad: 'small',
              round: 'small',
              hover: {
                background: '#CCCCCC',
                border: { color: '#556677', size: 'small' },
                elevation: 'xsmall',
                pad: 'xsmall',
                round: 'medium',
              },
              selected: {
                background: '#0000FF',
                hover: {
                  background: '#00FF00',
                  border: { color: '#778899', size: 'medium' },
                  elevation: 'medium',
                  pad: 'small',
                  round: 'large',
                },
              },
            },
            text: {
              size: 'medium',
              selected: {
                color: '#FFFFFF',
                size: 'large',
                weight: 'bold',
              },
            },
          },
        },
      },
    };

    render(
      <Grommet theme={customTheme}>
        <TimeInput format="24" showSeconds defaultValue="10:15:20" />
      </Grommet>,
    );

    // container.round
    const container = screen.getByRole('group').parentElement
      ?.parentElement as HTMLElement;
    expect(container).toHaveStyleRule('border-radius', '48px');
    expect(container).toHaveStyleRule('height', '500px');
    expect(container).toHaveStyleRule('width', '500px');

    // Segment exposes Box-part styles in addition to text styles.
    const hourSegment = getSegment('hours');
    expect(hourSegment).toHaveStyleRule('padding', '48px');
    expect(hourSegment).toHaveStyleRule('background-color', '#F0F0F0');
    expect(hourSegment).toHaveStyleRule('border', 'solid 2px #123456');
    expect(hourSegment).toHaveStyleRule(
      'box-shadow',
      '0px 2px 4px rgba(0, 0, 0, 0.20)',
    );
    expect(hourSegment).toHaveStyleRule('height', '768px');
    expect(hourSegment).toHaveStyleRule('margin-left', '6px');
    expect(hourSegment).toHaveStyleRule('border-radius', '6px');
    expect(hourSegment).toHaveStyleRule('width', '768px');
    expect(hourSegment).toHaveStyleRule('color', '#112233');
    expect(screen.getAllByText(':')[0]).toHaveStyleRule('color', '#112233');
    expect(screen.getByRole('group')).toHaveStyleRule('padding-left', '48px');
    expect(screen.getByRole('group')).toHaveStyleRule(
      'background-color',
      '#F8F8F8',
    );
    expect(screen.getByRole('group')).toHaveStyleRule('border-radius', '12px');
    const dropButton = screen.getByRole('button', { name: 'Choose time' });
    expect(dropButton).toHaveStyleRule('background-color', '#445566');
    expect(dropButton).toHaveStyleRule('color', '#FFFFFF');
    expect(within(dropButton).getByText('Custom icon')).toBeInTheDocument();

    // Active Box and text styles, background, and underline only render on
    // the currently focused/active segment.
    await user.click(hourSegment);
    expect(hourSegment).toHaveStyleRule('padding', '6px');
    expect(hourSegment).toHaveStyleRule(
      'box-shadow',
      '0px 1px 2px rgba(0, 0, 0, 0.20)',
    );
    expect(hourSegment).toHaveStyleRule('color', '#223344');
    expect(hourSegment).toHaveStyleRule('font-size', '22px');
    expect(hourSegment).toHaveStyleRule('font-weight', '700');
    expect(hourSegment).toHaveStyleRule('background-color', '#FFD700', {
      modifier: '::before',
    });
    expect(hourSegment).toHaveStyleRule('border-radius', '12px', {
      modifier: '::before',
    });
    expect(hourSegment).toHaveStyleRule('border-bottom', 'dashed 3px #FF0000', {
      modifier: '::after',
    });
    expect(hourSegment).toHaveStyleRule('border-radius', '12px', {
      modifier: '::before',
    });
    expect(hourSegment).toHaveStyleRule('border-radius', '12px', {
      modifier: '::after',
    });

    // open the drop to check drop.option theme tokens
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const selectedOption = within(hourList).getByRole('option', {
      name: '10 hours',
    });
    const unselectedOption = within(hourList).getByRole('option', {
      name: '11 hours',
    });
    const dialog = screen.getByRole('dialog');

    expect(dialog).toHaveStyleRule('width', '24rem');
    expect(dialog).toHaveStyleRule('min-width', '20rem');
    expect(dialog).toHaveStyleRule('min-height', '192px');
    expect(hourList).toHaveStyleRule('max-height', '384px');
    expect(hourList).toHaveStyleRule('background-color', '#FAFAFA');
    expect(hourList).toHaveStyleRule('border-radius', '12px');

    expect(unselectedOption).toHaveStyleRule('background-color', '#EEEEEE');
    expect(unselectedOption).toHaveStyleRule('padding', '12px');
    expect(unselectedOption).toHaveStyleRule('border', 'solid 2px #334455');
    expect(unselectedOption).toHaveStyleRule('border-radius', '12px');
    expect(selectedOption).toHaveStyleRule('background-color', '#0000FF');
    expect(unselectedOption).toHaveStyleRule('background-color', '#CCCCCC', {
      modifier: ':hover',
    });
    expect(unselectedOption).toHaveStyleRule('border', 'solid 2px #556677', {
      modifier: ':hover',
    });
    expect(unselectedOption).toHaveStyleRule('padding', '6px', {
      modifier: ':hover',
    });
    expect(unselectedOption).toHaveStyleRule('border-radius', '24px', {
      modifier: ':hover',
    });
    expect(unselectedOption).toHaveStyleRule(
      'box-shadow',
      '0px 1px 2px rgba(0, 0, 0, 0.20)',
      { modifier: ':hover' },
    );
    expect(selectedOption).toHaveStyleRule('background-color', '#00FF00', {
      modifier: ':hover',
    });
    expect(selectedOption).toHaveStyleRule('border', 'solid 4px #778899', {
      modifier: ':hover',
    });
    expect(selectedOption).toHaveStyleRule('padding', '12px', {
      modifier: ':hover',
    });
    expect(selectedOption).toHaveStyleRule('border-radius', '48px', {
      modifier: ':hover',
    });
    const selectedText = within(selectedOption).getByText('10');
    expect(selectedText).toHaveStyleRule('color', '#FFFFFF');
    expect(selectedText).toHaveStyleRule('font-size', '22px');
    expect(selectedText).toHaveStyleRule('font-weight', 'bold');
  });

  test('uses the segment placeholder color when the input is empty', () => {
    render(
      <Grommet
        theme={{
          timeInput: {
            segment: {
              placeholder: {
                color: '#778899',
                size: 'large',
                weight: 700,
              },
            },
          },
        }}
      >
        <TimeInput format="24" />
      </Grommet>,
    );

    const hourSegment = getSegment('hours');
    expect(hourSegment).toHaveStyleRule('color', '#778899');
    expect(hourSegment).toHaveStyleRule('font-size', '22px');
    expect(hourSegment).toHaveStyleRule('font-weight', '700');

    const separator = screen.getAllByText(':')[0];
    expect(separator).toHaveStyleRule('color', '#778899');
    expect(separator).toHaveStyleRule('font-size', '22px');
    expect(separator).toHaveStyleRule('font-weight', '700');
  });

  test('keeps default segment padding horizontal-only', () => {
    render(
      <Grommet>
        <TimeInput format="24" defaultValue="10:15" />
      </Grommet>,
    );

    const hourSegment = getSegment('hours');
    expect(hourSegment).toHaveStyleRule('padding-left', '3px');
    expect(hourSegment).toHaveStyleRule('padding-right', '3px');
    expect(hourSegment).not.toHaveStyleRule('padding-top', '3px');
    expect(hourSegment).not.toHaveStyleRule('padding-bottom', '3px');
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
        <TimeInput format="24" />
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

  test('timeInput.value.pad overrides global input padding on the display', () => {
    render(
      <Grommet
        theme={{
          global: { input: { pad: { horizontal: '5px', vertical: '7px' } } },
          timeInput: {
            value: { pad: { horizontal: '2px', vertical: '3px' } },
          },
        }}
      >
        <TimeInput format="24" />
      </Grommet>,
    );

    const display = screen.getByRole('group');
    expect(getComputedStyle(display).paddingLeft).toBe('2px');
    expect(getComputedStyle(display).paddingTop).toBe('3px');
  });

  test('updates displayed value when picking a new hour from the popup after a single-digit keystroke', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds />
      </Grommet>,
    );

    const hourSegment = getSegment('hours');
    await user.click(hourSegment);
    // A single-digit keystroke commits immediately (e.g. hour "1" -> "01")
    // without waiting for a second digit, since 1 * 10 is not > the max
    // hour value. This used to leave a stale pending-digit overlay in
    // place that masked any later update to the same section.
    await user.keyboard('1');
    expect(getDisplayInput()).toHaveValue('01:mm:ss');

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const hourList = screen.getByRole('listbox', { name: 'hour' });
    await user.click(
      within(hourList).getByRole('option', { name: '06 hours' }),
    );

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('06:mm:ss');
    });
    expect(hourSegment).toHaveTextContent('06');
  });

  test('updates displayed value on arrow-key increment after a single-digit keystroke', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds />
      </Grommet>,
    );

    const hourSegment = getSegment('hours');
    await user.click(hourSegment);
    await user.keyboard('1');
    expect(getDisplayInput()).toHaveValue('01:mm:ss');

    await user.keyboard('{ArrowUp}');

    expect(getDisplayInput()).toHaveValue('02:mm:ss');
    expect(hourSegment).toHaveTextContent('02');
  });

  test('updates displayed value when picking a new minute from the popup after a single-digit keystroke', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds />
      </Grommet>,
    );

    const minuteSegment = getSegment('minutes');
    await user.click(minuteSegment);
    // A single-digit keystroke commits immediately (e.g. minute "1" -> "01")
    // without waiting for a second digit, since 1 * 10 is not > the max
    // minute value.
    await user.keyboard('1');
    expect(getDisplayInput()).toHaveValue('hh:01:ss');

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const minuteList = screen.getByRole('listbox', { name: 'minute' });
    await user.click(
      within(minuteList).getByRole('option', { name: '06 minutes' }),
    );

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('hh:06:ss');
    });
    expect(minuteSegment).toHaveTextContent('06');
  });

  test('updates displayed value on arrow-key increment after a single-digit keystroke in minutes', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds />
      </Grommet>,
    );

    const minuteSegment = getSegment('minutes');
    await user.click(minuteSegment);
    await user.keyboard('1');
    expect(getDisplayInput()).toHaveValue('hh:01:ss');

    await user.keyboard('{ArrowUp}');

    expect(getDisplayInput()).toHaveValue('hh:02:ss');
    expect(minuteSegment).toHaveTextContent('02');
  });

  test('updates displayed value when picking a new second from the popup after a single-digit keystroke', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds />
      </Grommet>,
    );

    const secondSegment = getSegment('seconds');
    await user.click(secondSegment);
    // A single-digit keystroke commits immediately (e.g. second "1" -> "01")
    // without waiting for a second digit, since 1 * 10 is not > the max
    // second value.
    await user.keyboard('1');
    expect(getDisplayInput()).toHaveValue('hh:mm:01');

    await user.click(screen.getByRole('button', { name: 'Choose time' }));

    const secondList = screen.getByRole('listbox', { name: 'second' });
    await user.click(
      within(secondList).getByRole('option', { name: '06 seconds' }),
    );

    await waitFor(() => {
      expect(getDisplayInput()).toHaveValue('hh:mm:06');
    });
    expect(secondSegment).toHaveTextContent('06');
  });

  test('updates displayed value on arrow-key increment after a single-digit keystroke in seconds', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" showSeconds />
      </Grommet>,
    );

    const secondSegment = getSegment('seconds');
    await user.click(secondSegment);
    await user.keyboard('1');
    expect(getDisplayInput()).toHaveValue('hh:mm:01');

    await user.keyboard('{ArrowUp}');

    expect(getDisplayInput()).toHaveValue('hh:mm:02');
    expect(secondSegment).toHaveTextContent('02');
  });

  test('updates displayed value on ArrowDown in hour inside drop', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" />
      </Grommet>,
    );

    const chooseTimeButton = screen.getByRole('button', {
      name: 'Choose time',
    });
    await user.click(chooseTimeButton);
    expect(getDisplayInput()).toHaveValue('hh:mm');

    // Focus moves into the drop asynchronously (rAF-scheduled); wait for it
    // to land before sending arrow keys, or the first one has nothing to
    // bubble to and is silently dropped.
    const dialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });

    await user.keyboard('{ArrowDown}');
    expect(getDisplayInput()).toHaveValue('00:mm');
    await user.keyboard('{ArrowDown}');
    expect(getDisplayInput()).toHaveValue('01:mm');
  });

  test.each(['inner', 'outer'])(
    'FormField delegates keyboard focus to the drop button with %s borders',
    async (position) => {
      const user = userEvent.setup();
      const validate = jest.fn(() => undefined);
      render(
        <Grommet
          theme={
            {
              global: { focus: { border: { color: '#123456' } } },
              formField: {
                border: { position },
                focus: { border: { color: '#123456' } },
              },
            } as any
          }
        >
          <Form>
            <FormField
              name="time"
              htmlFor="time-focus"
              label="Time"
              validate={validate}
              validateOn="blur"
            >
              <TimeInput id="time-focus" name="time" format="24" />
              <TextInput aria-label="Within field" />
            </FormField>
            <Button label="After field" />
          </Form>
        </Grommet>,
      );

      await user.tab();
      expect(screen.getByRole('spinbutton', { name: 'hours' })).toHaveFocus();
      const fieldContent = screen.getByRole('group', { name: 'Time' })
        .parentElement?.parentElement?.parentElement
        ?.parentElement as HTMLElement;
      const indicator =
        position === 'inner' ? fieldContent : fieldContent.parentElement;
      expect(indicator).toHaveStyleRule('border-color', '#123456');
      await user.tab();
      expect(screen.getByRole('button', { name: 'Choose time' })).toHaveFocus();
      expect(indicator).not.toHaveStyleRule('border-color', '#123456');
      expect(validate).not.toHaveBeenCalled();
      await user.tab();
      expect(
        screen.getByRole('textbox', { name: 'Within field' }),
      ).toHaveFocus();
      expect(indicator).toHaveStyleRule('border-color', '#123456');
      expect(validate).not.toHaveBeenCalled();
      await user.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'Choose time' })).toHaveFocus();
      expect(indicator).not.toHaveStyleRule('border-color', '#123456');
      await user.tab({ shift: true });
      expect(screen.getByRole('spinbutton', { name: 'hours' })).toHaveFocus();
      expect(indicator).toHaveStyleRule('border-color', '#123456');
      await user.tab();
      expect(screen.getByRole('button', { name: 'Choose time' })).toHaveFocus();
      expect(indicator).not.toHaveStyleRule('border-color', '#123456');
      await user.tab();
      expect(
        screen.getByRole('textbox', { name: 'Within field' }),
      ).toHaveFocus();
      expect(indicator).toHaveStyleRule('border-color', '#123456');
      await user.tab();
      expect(screen.getByRole('button', { name: 'After field' })).toHaveFocus();
      await waitFor(() => expect(validate).toHaveBeenCalled());
      expect(indicator).not.toHaveStyleRule('border-color', '#123456');
    },
  );
  test('does not retain a Box focus shadow after arrowing to another option', async () => {
    const user = userEvent.setup();
    render(
      <Grommet
        theme={{
          global: {
            focus: {
              twoColor: true,
              shadow: { color: '#123456', size: '2px' },
              inset: {
                twoColor: true,
                shadow: { color: '#123456', size: '2px' },
              },
            },
          },
        }}
      >
        <TimeInput format="24" defaultValue="10:15:00" />
      </Grommet>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose time' }));
    const hourList = screen.getByRole('listbox', { name: 'hour' });
    const initialOption = within(hourList).getByRole('option', {
      name: '10 hours',
    });
    const previousOption = within(hourList).getByRole('option', {
      name: '11 hours',
    });
    const nextOption = within(hourList).getByRole('option', {
      name: '12 hours',
    });
    await waitFor(() => expect(initialOption).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(previousOption).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(nextOption).toHaveFocus());

    expect(previousOption).toHaveAttribute('tabindex', '-1');
    expect(previousOption).not.toHaveStyleRule('box-shadow');
    expect(nextOption).not.toHaveStyleRule('box-shadow');
    expect(nextOption).toHaveStyleRule('box-shadow', expect.any(String), {
      modifier: ':focus-visible',
    });
  });

  test('initialises hour with zero on ArrowUp in hour inside drop', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" />
      </Grommet>,
    );

    const chooseTimeButton = screen.getByRole('button', {
      name: 'Choose time',
    });

    await user.click(chooseTimeButton);
    expect(getDisplayInput()).toHaveValue('hh:mm');

    // Focus moves into the drop asynchronously (rAF-scheduled); wait for it
    // to land before sending arrow keys, or the first one has nothing to
    // bubble to and is silently dropped.
    const dialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });

    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('00:mm');
  });

  test('updates displayed value on ArrowUp in hour inside drop', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="24" />
      </Grommet>,
    );

    const chooseTimeButton = screen.getByRole('button', {
      name: 'Choose time',
    });

    await user.click(chooseTimeButton);
    expect(getDisplayInput()).toHaveValue('hh:mm');

    // Focus moves into the drop asynchronously (rAF-scheduled); wait for it
    // to land before sending arrow keys, or the first one has nothing to
    // bubble to and is silently dropped.
    const dialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });

    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('00:mm');

    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('23:mm');
  });

  test('initializes minutes and seconds with zero on ArrowUp', async () => {
    const user = userEvent.setup();

    render(
      <Grommet>
        <TimeInput format="12" showSeconds />
      </Grommet>,
    );

    expect(getDisplayInput()).toHaveValue('hh:mm:ss aa');

    const minutesSegment = getSegment('minutes');
    await user.click(minutesSegment);
    await user.keyboard('{ArrowUp}');
    expect(getDisplayInput()).toHaveValue('hh:00:ss aa');

    const secondsSegment = getSegment('seconds');

    await user.click(secondsSegment);
    await user.keyboard('{ArrowUp}');

    expect(getDisplayInput()).toHaveValue('hh:00:00 aa');
  });
});

test('renders inline as bare popup content, no button or dialog role', () => {
  const { asFragment } = render(
    <Grommet>
      <TimeInput format="24" inline />
    </Grommet>,
  );

  expect(screen.queryByRole('button', { name: 'Choose time' })).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('listbox', { name: 'hour' })).toBeTruthy();
  expect(screen.getByRole('listbox', { name: 'minute' })).toBeTruthy();
  expect(asFragment()).toMatchSnapshot();
});

test('does not automatically move focus when rendered inline', async () => {
  const { rerender } = render(
    <Grommet>
      <button type="button">Keep focus</button>
    </Grommet>,
  );

  const button = screen.getByRole('button', { name: 'Keep focus' });
  button.focus();

  rerender(
    <Grommet>
      <button type="button">Keep focus</button>
      <TimeInput format="24" inline />
    </Grommet>,
  );

  await act(
    async () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => resolve());
      }),
  );

  expect(button).toHaveFocus();
});
