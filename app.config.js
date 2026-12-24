/**
 * Dynamic Expo config supporting separate build variants for MonGone Meow Edition:
 *
 * - Default (APP_VARIANT=meow or unset):
 *   Keeps android.package = "com.mongone.app" so existing Google Sign-In / Drive
 *   OAuth SHA-1 registrations and NotificationListenerService work with zero rework.
 *
 * - Side-by-side install (APP_VARIANT=meow-standalone):
 *   Sets android.package = "com.mongone.app.meow" and scheme = "mongone-meow" so
 *   Meow Edition can be installed alongside Retro Edition on the same Android phone.
 *   Requires registering com.mongone.app.meow + SHA-1 in Google Cloud Console for OAuth.
 */
module.exports = ({ config }) => {
  const variant = process.env.APP_VARIANT || "meow";
  const isStandalone = variant === "meow-standalone";

  return {
    ...config,
    name: "MonGone Meow",
    scheme: isStandalone ? "mongone-meow" : config.scheme,
    android: {
      ...config.android,
      package: isStandalone ? "com.mongone.app.meow" : "com.mongone.app",
    },
    extra: {
      ...config.extra,
      edition: "meow",
      variant,
    },
  };
};
