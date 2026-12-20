/*!
 * Copyright (c) 2023 Digital Bazaar, Inc. All rights reserved.
 */
import {named as vcNamedContexts} from '@digitalbazaar/credentials-context';

// Z and T must be uppercase
// xml schema date time RegExp
// @see https://www.w3.org/TR/xmlschema11-2/#dateTime
export const dateRegex = new RegExp(
  '-?([1-9][0-9]{3,}|0[0-9]{3})' +
  '-(0[1-9]|1[0-2])' +
  '-(0[1-9]|[12][0-9]|3[01])' +
  'T(([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](\.[0-9]+)?|(24:00:00(\.0+)?))' +
  '(Z|(\\+|-)((0[0-9]|1[0-3]):[0-5][0-9]|14:00))?');

const CREDENTIALS_CONTEXT_V1_URL = vcNamedContexts.get('v1').id;
const CREDENTIALS_CONTEXT_V2_URL = vcNamedContexts.get('v2').id;

// mappings between credentials contexts and version numbers
const credentialsContextUrlToVersion = new Map([
  [CREDENTIALS_CONTEXT_V1_URL, 1.0],
  [CREDENTIALS_CONTEXT_V2_URL, 2.0]
]);
const credentialsVersionToContextUrl = new Map([
  [1.0, CREDENTIALS_CONTEXT_V1_URL],
  [2.0, CREDENTIALS_CONTEXT_V2_URL]
]);

/**
 * Asserts that a context array's first item is a credentials context.
 *
 * @param {object} options - Options.
 * @param {Array} options.context - An array of contexts.
 *
 * @throws {Error} - Throws if the first context
 *   is not a credentials context.
 *
 * @returns {undefined}
 */
export function assertCredentialContext({context}) {
  // ensure first context is credentials context url
  if(!credentialsContextUrlToVersion.has(context[0])) {
    // throw if the first context is not a credentials context
    throw new Error(
      `"${CREDENTIALS_CONTEXT_V1_URL}" or "${CREDENTIALS_CONTEXT_V2_URL}"` +
      ' needs to be first in the list of contexts.');
  }
}

/**
 * Throws if a Date is not in the correct format.
 *
 * @param {object} options - Options.
 * @param {object} options.credential - A VC.
 * @param {string} options.prop - A prop in the object.
 *
 * @throws {Error} Throws if the date is not a proper date string.
 * @returns {undefined}
 */
export function assertDateString({credential, prop}) {
  const value = credential[prop];
  const match = dateRegex.exec(value);
  if(!match || !_isCalendarDate(match[1], match[2], match[3])) {
    throw new Error(`"${prop}" must be a valid date: ${value}`);
  }
}

/**
 * Check the day before Date can normalize it into the next month.
 *
 * @param {string} year - Year digits without a sign.
 * @param {string} month - Two-digit month.
 * @param {string} day - Two-digit day.
 * @returns {boolean} Whether the day exists in this month.
 */
function _isCalendarDate(year, month, day) {
  if(day <= '28') {
    return true;
  }
  if(month === '02') {
    // The Gregorian leap year cycle repeats every 400 years. The last
    // four digits suffice even for years beyond Number's safe range.
    const y = Number(year.slice(-4));
    return day === '29' && y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  }
  return day !== '31' || !['04', '06', '09', '11'].includes(month);
}

/**
 * Turns the first context in a VC into a numbered version.
 *
 * @param {object} options - Options.
 * @param {object} options.credential - A VC.
 *
 * @returns {number} A number representing the version.
 */
function getContextVersion({credential} = {}) {
  const firstContext = credential?.['@context']?.[0];
  return credentialsContextUrlToVersion.get(firstContext);
}

/**
 * Turns the first context in a VC into a numbered version.
 *
 * @param {object} options - Options.
 * @param {number} options.version - A credentials context version.
 *
 * @returns {number} A number representing the version.
 */
export function getContextForVersion({version}) {
  return credentialsVersionToContextUrl.get(version);
}

/**
 * Checks if a VC is using a specific context version.
 *
 * @param {object} options - Options.
 * @param {object} options.credential - A VC.
 * @param {number} options.version - A VC Context version
 *
 * @returns {boolean} If the first context matches the version.
 */
export function checkContextVersion({credential, version}) {
  return getContextVersion({credential}) === version;
}

/**
 * Compares two times with consideration of max clock skew
 *
 * @param {object} options - Options.
 * @param {number} options.t1 - time 1
 * @param {number} options.t2 - time 2
 * @param {number} options.maxClockSkew - number of seconds
 * @returns {number} - A number greater or less than zero
 */
export function compareTime({t1, t2, maxClockSkew}) {
  // `maxClockSkew` is in seconds, so transform to milliseconds
  if(Math.abs(t1 - t2) < (maxClockSkew * 1000)) {
    // times are equal within the max clock skew
    return 0;
  }
  return t1 < t2 ? -1 : 1;
}
