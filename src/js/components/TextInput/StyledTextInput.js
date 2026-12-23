// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import styled, { css } from 'styled-components';

import {
  controlBorderStyle,
  disabledStyle,
  getInputPadBySide,
  inputAppearanceStyle,
  inputStyle,
  parseMetricToNum,
  plainInputStyle,
  textAlignStyle,
  widthStyle,
  styledComponentsConfig,
} from '../../utils';
import { inputPadForIcon } from '../../utils/styles';
import { readOnlyStyle } from '../../utils/readOnly';

const getPlainStyle = (plain) => {
  if (plain === 'full') {
    return css`
      ${plainInputStyle};
      padding: 0;
    `;
  }
  return plain && plainInputStyle;
};

const StyledTextInput = styled.input.withConfig(styledComponentsConfig)`
  ${inputStyle}
  ${(props) => (props.hasButton || props.readOnlyCopy) && 'flex: 1 1 auto;'}
  ${(props) => (props.hasButton || props.readOnlyCopy) && 'min-width: 0;'}
  // readOnly border is handled by StyledTextInputContainer
  ${(props) => (props.readOnly || props.hasButton) && `border: none;`}
  ${(props) => getPlainStyle(props.plain)}
  ${(props) => props.icon && !props.hasActionsGroup && inputPadForIcon}
  ${(props) =>
    // the static leading icon already pads the side facing the text
    props.hasLeadingIcon &&
    props.hasActionsGroup &&
    'padding-inline-start: 0px;'}
  ${(props) =>
    // avoid a second, native clear button on type="search" in WebKit/Blink
    props.hasClear &&
    `&::-webkit-search-cancel-button {
      -webkit-appearance: none;
      appearance: none;
    }`}
  ${(props) =>
    props.disabled &&
    disabledStyle(
      props.theme.textInput.disabled && props.theme.textInput.disabled.opacity,
    )}
  ${(props) => props.textAlign && textAlignStyle}
  ${(props) =>
    props.widthProp &&
    !props.readOnly &&
    widthStyle(props.widthProp, props.theme)}
  ${(props) => props.theme.textInput && props.theme.textInput.extend};
`;

const StyledTextInputContainer = styled.div.withConfig(styledComponentsConfig)`
  position: relative;
  width: 100%;

  ${(props) =>
    props.widthProp &&
    props.readOnlyProp &&
    widthStyle(props.widthProp, props.theme)}

  ${(props) =>
    // The container owns the border so the actions group remains inside
    // the field.
    (props.readOnlyProp || props.hasButton) &&
    !props.plain &&
    controlBorderStyle};

  ${(props) =>
    (props.readOnlyCopy || props.hasButton) &&
    `
    box-sizing: border-box;
    flex-direction: row;
    display: flex;
    align-items: stretch;
  `};

  ${(props) => props.readOnlyProp && !props.plain && readOnlyStyle(props.theme)}

  ${(props) => {
    const appearance =
      (props.readOnlyProp || props.hasButton) &&
      inputAppearanceStyle(props, { wrapper: true, skipPadding: true });
    const extend = props.theme.textInput?.container?.extend;
    return appearance
      ? css`
          ${appearance}${extend}
        `
      : extend;
  }};
`;

const StyledPlaceholder = styled.div.withConfig(styledComponentsConfig)`
  position: absolute;
  left: ${(props) =>
    parseMetricToNum(getInputPadBySide(props, 'left')) -
    parseMetricToNum(props.theme.global.control.border.width)}px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  justify-content: center;
  pointer-events: none;

  ${(props) =>
    props.theme.textInput &&
    props.theme.textInput.placeholder &&
    props.theme.textInput.placeholder.extend};
`;

const StyledIcon = styled.div.withConfig(styledComponentsConfig)`
  position: absolute;
  display: flex;
  justify: center;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  ${(props) => {
    if (props.hasActionsGroup) {
      return `
        position: static;
        align-items: center;
        transform: none;
        padding-left: ${getInputPadBySide(props, 'left')};
        padding-right: ${getInputPadBySide(props, 'right')};
      `;
    }
    return props.reverse
      ? `right: ${getInputPadBySide(props, 'right')};`
      : `left: ${getInputPadBySide(props, 'left')};`;
  }}
`;

const StyledActionsGroup = styled.div.withConfig(styledComponentsConfig)`
  display: flex;
  align-items: stretch;
  z-index: 1;
`;

const StyledSuggestions = styled.ol.withConfig(styledComponentsConfig)`
  border-top-left-radius: 0;
  border-top-right-radius: 0;
  margin: 0;
  padding: 0;
  list-style-type: none;

  ${(props) =>
    props.theme.textInput &&
    props.theme.textInput.suggestions &&
    props.theme.textInput.suggestions.extend};
`;

export {
  StyledTextInput,
  StyledTextInputContainer,
  StyledPlaceholder,
  StyledIcon,
  StyledActionsGroup,
  StyledSuggestions,
};
