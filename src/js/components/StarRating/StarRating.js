// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React, { useContext } from 'react';
import styled from 'styled-components';
import { Star } from 'grommet-icons/icons/Star';
import { StarOutline } from 'grommet-icons/icons/StarOutline';
import { Box } from '../Box';
import { FormContext } from '../Form/FormContext';
import { RadioButtonGroup } from '../RadioButtonGroup';
import { useThemeValue } from '../../utils/useThemeValue';
import { useKeyboard, focusStyle } from '../../utils';

const StyledStarRatingBox = styled(Box)`
  ${(props) => props.focus && focusStyle()};
`;

const StarRating = ({
  name,
  defaultValue,
  onChange,
  value: valueProp,
  ...rest
}) => {
  const formContext = useContext(FormContext);
  const { theme } = useThemeValue();
  const usingKeyboard = useKeyboard();
  const [value, setValue] = formContext.useFormInput({
    name,
    value: valueProp,
    initialValue: defaultValue ?? 0,
  });
  const { inForm } = formContext.useFormField({});
  // Inside a Form with a name, RadioButtonGroup reads the same form value, so
  // it is already in sync and passing value would write it into the form.
  // Otherwise, drive RadioButtonGroup with our value so the checked radio
  // matches the rendered stars. 0 (no rating) maps to '' so the first radio
  // stays reachable with the Tab key.
  const radioValue = inForm && name ? undefined : value || '';
  const SelectedIcon = theme.starRating?.icons?.selected || Star;
  const UnselectedIcon = theme.starRating?.icons?.unselected || StarOutline;

  const options = [];
  for (let i = 1; i < 6; i += 1) {
    options.push(i);
  }
  return (
    <RadioButtonGroup
      direction="row"
      options={options}
      {...rest}
      name={name}
      value={radioValue}
      onChange={(event) => {
        // always update the internal value first so the stars render, then
        // notify the caller. The caller's onChange must not replace this.
        setValue(event.value);
        if (onChange) onChange(event);
      }}
    >
      {(option, { focus }) => (
        <StyledStarRatingBox focus={focus && usingKeyboard}>
          {option <= value ? (
            <SelectedIcon color={theme.starRating?.color} />
          ) : (
            <UnselectedIcon color={theme.starRating?.color} />
          )}
        </StyledStarRatingBox>
      )}
    </RadioButtonGroup>
  );
};

StarRating.displayName = 'StarRating';
export { StarRating };
