// The facts that no person can change. All other numbers are in a table or in a theme.

/** A flight has one take-off and one landing. */
export const MOVEMENTS_IN_FLIGHT = 2;
/** A route goes from one airport to a different one, and back. */
export const DIRECTIONS_OF_ROUTE = 2;
export const DAYS_IN_YEAR = 365;
export const MILLISECONDS_IN_DAY = 86_400_000;
export const DEGREES_IN_CIRCLE = 360;
export const DEGREES_IN_HALF_CIRCLE = 180;
export const PERCENT = 100;
/** A line of text cannot end at this space. */
export const FIXED_SPACE = '\u00a0';
export const METERS_IN_FOOT = 0.3048;
/** One degree of latitude, or one degree of longitude at the equator. */
export const METERS_IN_DEGREE = 111_320;
/** The name of a runway is its direction, divided by this number. */
export const DEGREES_IN_RUNWAY_NUMBER = 10;

/**
 * The standard ISO 8601 gives these formats. The model compares dates as text. Thus, each year must have
 * 4 numbers, also after the model adds months.
 */
export const DATE_FORMAT = /^2\d{3}-\d{2}-\d{2}$/;
export const TIME_FORMAT = /^2\d{3}-\d{2}-\d{2}T\d{2}:\d{2}Z$/;

/** Git gives these modes to a usual file and to a file that is not there. */
export const MODE_OF_FILE = '100644';
export const MODE_OF_REMOVED_FILE = '000000';
