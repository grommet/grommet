"use strict";

exports.__esModule = true;
exports.DateTimeInputPropTypes = void 0;
var _propTypes = _interopRequireDefault(require("prop-types"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0

var PropType = {};
if (process.env.NODE_ENV !== 'production') {
  PropType = {
    calendarProps: _propTypes["default"].shape({}),
    defaultValue: _propTypes["default"].string,
    disabled: _propTypes["default"].bool,
    dropProps: _propTypes["default"].shape({}),
    format: _propTypes["default"].oneOf(['12', '24']),
    id: _propTypes["default"].string,
    locale: _propTypes["default"].string,
    inline: _propTypes["default"].bool,
    messages: _propTypes["default"].shape({
      activeSection: _propTypes["default"].string,
      activeSectionValue: _propTypes["default"].string,
      chooseDateTime: _propTypes["default"].string,
      inputLabel: _propTypes["default"].string,
      invalidDateTime: _propTypes["default"].string,
      openDrop: _propTypes["default"].string,
      sectionDay: _propTypes["default"].string,
      sectionHours: _propTypes["default"].string,
      sectionMeridiem: _propTypes["default"].string,
      sectionMinutes: _propTypes["default"].string,
      sectionMonth: _propTypes["default"].string,
      sectionSeconds: _propTypes["default"].string,
      sectionYear: _propTypes["default"].string
    }),
    minuteStep: _propTypes["default"].number,
    name: _propTypes["default"].string,
    onChange: _propTypes["default"].func,
    readOnly: _propTypes["default"].bool,
    showSeconds: _propTypes["default"].bool,
    value: _propTypes["default"].string
  };
}
var DateTimeInputPropTypes = exports.DateTimeInputPropTypes = PropType;