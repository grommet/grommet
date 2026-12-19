// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

import 'jest-styled-components';
import 'jest-axe/extend-expect';
import 'regenerator-runtime/runtime';
import '@testing-library/jest-dom';

import { Grommet } from '../../Grommet';
import { Form } from '../../Form';
import { Button } from '../../Button';
import { StarRating } from '..';
import { FormField } from '../../FormField';
import { Add, AddCircle } from 'grommet-icons';

// Star and StarOutline share the "Star" aria-label, so use distinct icons to
// count filled vs. unfilled stars.
const iconTheme = {
  starRating: { icons: { selected: AddCircle, unselected: Add } },
};

describe('StarRating', () => {
  test('StarRating should have no accessibility violations', async () => {
    const { container } = render(
      <Grommet>
        <StarRating name="test" />
      </Grommet>,
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
    expect(container).toMatchSnapshot();
  });

  test('should use theme icons', async () => {
    render(
      <Grommet
        theme={{
          starRating: { icons: { selected: AddCircle, unselected: Add } },
        }}
      >
        <StarRating name="test" defaultValue={3} />
      </Grommet>,
    );

    expect(screen.getAllByLabelText('AddCircle')).toHaveLength(3);
    expect(screen.getAllByLabelText('Add')).toHaveLength(2);
  });

  test('StarRating is present', () => {
    const { container, getByTestId } = render(
      <Grommet>
        <StarRating name="test" data-testid="starRating-icon" />
      </Grommet>,
    );

    expect(getByTestId('starRating-icon')).toBeTruthy();
    expect(container).toMatchSnapshot();
  });

  test('renders without grommet wrapper', () => {
    const { container } = render(
      <StarRating name="test" data-testid="starRating-icon" />,
    );

    expect(container.firstChild).toMatchSnapshot();
  });

  test('value for rating', async () => {
    const onSubmit = jest.fn();
    const user = userEvent.setup();
    const Test = () => (
      <Form onSubmit={({ value }) => onSubmit({ value })}>
        <FormField label="test-starRating">
          <StarRating name="test" />
        </FormField>
        <Button label="submit" type="submit" />
      </Form>
    );
    const { container, getByText } = render(
      <Grommet>
        <Test />
      </Grommet>,
    );
    expect(container.firstChild).toMatchSnapshot();
    await user.tab();
    await user.keyboard('{arrowdown}');
    fireEvent.click(getByText('submit'));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        value: { test: 2 },
      }),
    );
  });

  test('StarRating has default value', async () => {
    const { container } = render(
      <Grommet>
        <StarRating name="test" defaultValue={3} />
      </Grommet>,
    );
    expect(container).toMatchSnapshot();
  });
  test('fills stars on click when a caller onChange is provided', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    render(
      <Grommet theme={iconTheme}>
        <StarRating name="test" onChange={onChange} />
      </Grommet>,
    );

    await user.click(screen.getAllByRole('radio')[2]);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ value: 3 }),
    );
    expect(screen.getAllByLabelText('AddCircle')).toHaveLength(3);
    expect(screen.getAllByLabelText('Add')).toHaveLength(2);
  });

  test('submits the clicked value inside a Form with a caller onChange', async () => {
    const onChange = jest.fn();
    const onSubmit = jest.fn();
    const user = userEvent.setup();
    render(
      <Grommet theme={iconTheme}>
        <Form onSubmit={({ value }) => onSubmit(value)}>
          <StarRating name="test" onChange={onChange} />
          <Button label="submit" type="submit" />
        </Form>
      </Grommet>,
    );

    await user.click(screen.getAllByRole('radio')[3]);
    fireEvent.click(screen.getByText('submit'));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ value: 4 }),
    );
    expect(onSubmit).toHaveBeenCalledWith({ test: 4 });
    expect(screen.getAllByLabelText('AddCircle')).toHaveLength(4);
  });

  test('keeps the radio checked state in sync with a controlled value', () => {
    const Test = () => {
      const [value, setValue] = React.useState(2);
      return (
        <>
          <StarRating
            name="test"
            value={value}
            onChange={(event) =>
              setValue((event as unknown as { value: number }).value)
            }
          />
          <Button label="reset" onClick={() => setValue(5)} />
        </>
      );
    };
    render(
      <Grommet theme={iconTheme}>
        <Test />
      </Grommet>,
    );

    const radios = screen.getAllByRole('radio');
    expect(radios[1]).toBeChecked();

    act(() => {
      fireEvent.click(screen.getByText('reset'));
    });

    expect(radios[4]).toBeChecked();
    expect(radios[1]).not.toBeChecked();
    expect(screen.getAllByLabelText('AddCircle')).toHaveLength(5);
  });

  test('moves from defaultValue with the keyboard', async () => {
    const user = userEvent.setup();
    render(
      <Grommet theme={iconTheme}>
        <StarRating name="test" defaultValue={3} />
      </Grommet>,
    );

    await user.tab();
    expect(screen.getAllByRole('radio')[2]).toHaveFocus();

    await user.keyboard('{arrowright}');

    expect(screen.getAllByRole('radio')[3]).toBeChecked();
    expect(screen.getAllByLabelText('AddCircle')).toHaveLength(4);
  });
});
