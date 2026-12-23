package expo.modules.notificationlistener

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NotificationListenerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NotificationListener")

    Function("isPermissionGranted") {
      val context = appContext.reactContext ?: return@Function false
      val flat = Settings.Secure.getString(
        context.contentResolver,
        "enabled_notification_listeners"
      ) ?: return@Function false
      val expectedComponent = ComponentName(context, BankNotificationService::class.java)
      flat.split(":").any { entry ->
        val component = ComponentName.unflattenFromString(entry)
        component != null &&
          component.packageName == expectedComponent.packageName &&
          component.className == expectedComponent.className
      }
    }

    Function("isBatteryOptimizationIgnored") {
      val context = appContext.reactContext ?: return@Function false
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
        return@Function true
      }
      val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
        ?: return@Function false
      pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    Function("openNotificationSettings") {
      val context = appContext.reactContext ?: return@Function false
      val primary = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      try {
        context.startActivity(primary)
        true
      } catch (_: ActivityNotFoundException) {
        try {
          val fallback = Intent(Settings.ACTION_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          context.startActivity(fallback)
          true
        } catch (_: Exception) {
          false
        }
      }
    }

    Function("openBatteryOptimizationSettings") {
      val context = appContext.reactContext ?: return@Function false
      val intents = buildList {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
          add(
            Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).apply {
              addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
          )
        }
        add(
          Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.fromParts("package", context.packageName, null)
          ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
        )
      }
      for (intent in intents) {
        try {
          context.startActivity(intent)
          return@Function true
        } catch (_: Exception) {
          // Try next fallback intent for aggressive OEM ROMs
        }
      }
      false
    }

    Function("getPendingNotifications") {
      val context = appContext.reactContext ?: return@Function emptyList<Map<String, Any>>()
      PendingNotificationStore.getAllAndClear(context)
    }

    Function("getLastCapturedAt") {
      val context = appContext.reactContext ?: return@Function 0.0
      PendingNotificationStore.getLastCapturedAt(context).toDouble()
    }
  }
}
