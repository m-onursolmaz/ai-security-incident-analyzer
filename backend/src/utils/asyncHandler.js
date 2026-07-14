/**
 * Async route handler'lardaki hataları merkezi error handler'a iletir.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
