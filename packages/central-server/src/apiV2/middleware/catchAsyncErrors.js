/**
 * All routes will be wrapped with an error catcher that simply passes the error to the next()
 * function, causing error handling middleware to be fired. Otherwise, async errors will be
 * swallowed.
 * @see https://expressjs.com/en/4x/guide/error-handling/#catching-errors
 */
export const catchAsyncErrors = routeHandler => (req, res, next) => {
  // oxlint-disable-next-line promise/no-callback-in-promise
  Promise.resolve(routeHandler(req, res, next)).catch(next);
};
