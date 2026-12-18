// Bundlers replace `process.env.NODE_ENV`, so it must stay one expression.
// Without a bundler, `process` is not defined in a browser.
declare const process: { env: { NODE_ENV?: string } };

export const isDevelopment = () => {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
};
