const { withAndroidManifest } = require("@expo/config-plugins");

const SERVICE_NAME = "expo.modules.notificationlistener.BankNotificationService";
const SERVICE_PERMISSION = "android.permission.BIND_NOTIFICATION_LISTENER_SERVICE";
const LISTENER_ACTION = "android.service.notification.NotificationListenerService";

function withNotificationListener(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    const application = manifest.application?.[0];
    if (!application) {
      return modConfig;
    }

    if (!Array.isArray(application.service)) {
      application.service = [];
    }

    const exists = application.service.some(
      (svc) => svc.$?.["android:name"] === SERVICE_NAME
    );

    if (!exists) {
      application.service.push({
        $: {
          "android:name": SERVICE_NAME,
          "android:label": "MonGone Notification Listener",
          "android:permission": SERVICE_PERMISSION,
          "android:exported": "true",
        },
        "intent-filter": [
          {
            action: [
              {
                $: {
                  "android:name": LISTENER_ACTION,
                },
              },
            ],
          },
        ],
      });
    }

    return modConfig;
  });
}

module.exports = withNotificationListener;
