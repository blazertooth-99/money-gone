package expo.modules.notificationlistener

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class BankNotificationService : NotificationListenerService() {

  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    val packageName = sbn?.packageName ?: return
    if (packageName !in WHITELIST_PACKAGES) return

    val notification = sbn.notification ?: return
    if (sbn.isOngoing) return
    val flags = notification.flags
    if ((flags and Notification.FLAG_ONGOING_EVENT) != 0) return
    if ((flags and Notification.FLAG_GROUP_SUMMARY) != 0) return

    val extras = notification.extras ?: return
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
    val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()?.trim().orEmpty()
    val shortText = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()?.trim().orEmpty()
    val body = if (bigText.isNotEmpty()) bigText else shortText
    if (body.isEmpty() && title.isEmpty()) return

    val combined = "$title $body"
    val lower = combined.lowercase()
    if (TRANSACTION_KEYWORDS.none { lower.contains(it) }) return

    if (packageName in RP_REQUIRED_PACKAGES && !RP_REGEX.containsMatchIn(combined)) {
      return
    }

    val postedAt = if (sbn.postTime > 0L) sbn.postTime else System.currentTimeMillis()
    PendingNotificationStore.enqueue(
      context = applicationContext,
      packageName = packageName,
      title = title,
      text = body,
      postedAt = postedAt
    )
  }

  companion object {
    val WHITELIST_PACKAGES: Set<String> = setOf(
      "com.bca",
      "com.bca.mybca.omni.android",
      "id.co.cimbniaga.mobile.android",
      "com.gojek.gopay",
      "com.gojek.app",
      "com.shopee.id",
      "id.dana"
    )

    private val RP_REQUIRED_PACKAGES: Set<String> = setOf(
      "com.shopee.id",
      "com.gojek.app"
    )

    private val TRANSACTION_KEYWORDS: List<String> = listOf(
      "rp",
      "transfer",
      "bayar",
      "terima",
      "masuk",
      "keluar",
      "berhasil",
      "top up",
      "topup",
      "qris",
      "debit",
      "kredit",
      "pembayaran",
      "transaksi"
    )

    private val RP_REGEX = Regex("""\brp\.?\s*\d""", RegexOption.IGNORE_CASE)
  }
}
