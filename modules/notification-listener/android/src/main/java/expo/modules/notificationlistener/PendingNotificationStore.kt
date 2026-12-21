package expo.modules.notificationlistener

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest

object PendingNotificationStore {
  private const val PREFS_NAME = "mongone_pending_notifications"
  private const val KEY_QUEUE = "queue_json"
  private const val KEY_DEDUP = "dedup_json"
  private const val KEY_LAST_CAPTURED_AT = "last_captured_at"
  private const val MAX_QUEUE_SIZE = 100
  private const val DEDUP_WINDOW_MS = 60_000L

  private val lock = Any()

  fun enqueue(
    context: Context,
    packageName: String,
    title: String,
    text: String,
    postedAt: Long
  ): Boolean = synchronized(lock) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val now = System.currentTimeMillis()
    val rawHash = sha256("$packageName|$title|$text")

    val dedupMap = parseDedupMap(prefs.getString(KEY_DEDUP, null), now)
    val previousSeen = dedupMap[rawHash]
    if (previousSeen != null && (now - previousSeen) < DEDUP_WINDOW_MS) {
      return false
    }
    dedupMap[rawHash] = now

    val queue = parseQueue(prefs.getString(KEY_QUEUE, null))
    val item = JSONObject().apply {
      put("packageName", packageName)
      put("title", title)
      put("text", text)
      put("postedAt", postedAt)
      put("rawHash", rawHash)
    }
    queue.add(item)

    while (queue.size > MAX_QUEUE_SIZE) {
      queue.removeAt(0)
    }

    val queueArray = JSONArray()
    for (entry in queue) {
      queueArray.put(entry)
    }

    val dedupJson = JSONObject()
    for ((hash, ts) in dedupMap) {
      dedupJson.put(hash, ts)
    }

    prefs.edit()
      .putString(KEY_QUEUE, queueArray.toString())
      .putString(KEY_DEDUP, dedupJson.toString())
      .putLong(KEY_LAST_CAPTURED_AT, now)
      .apply()

    true
  }

  fun getAllAndClear(context: Context): List<Map<String, Any>> = synchronized(lock) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val queue = parseQueue(prefs.getString(KEY_QUEUE, null))
    if (queue.isEmpty()) return emptyList()

    prefs.edit().remove(KEY_QUEUE).apply()

    queue.map { obj ->
      mapOf(
        "packageName" to obj.optString("packageName", ""),
        "title" to obj.optString("title", ""),
        "text" to obj.optString("text", ""),
        "postedAt" to obj.optLong("postedAt", 0L).toDouble(),
        "rawHash" to obj.optString("rawHash", "")
      )
    }
  }

  fun getLastCapturedAt(context: Context): Long = synchronized(lock) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.getLong(KEY_LAST_CAPTURED_AT, 0L)
  }

  private fun parseQueue(raw: String?): MutableList<JSONObject> {
    if (raw.isNullOrBlank()) return mutableListOf()
    return try {
      val arr = JSONArray(raw)
      val list = ArrayList<JSONObject>(arr.length())
      for (i in 0 until arr.length()) {
        val obj = arr.optJSONObject(i)
        if (obj != null) list.add(obj)
      }
      list
    } catch (_: Exception) {
      mutableListOf()
    }
  }

  private fun parseDedupMap(raw: String?, now: Long): MutableMap<String, Long> {
    val result = mutableMapOf<String, Long>()
    if (raw.isNullOrBlank()) return result
    return try {
      val obj = JSONObject(raw)
      val keys = obj.keys()
      while (keys.hasNext()) {
        val key = keys.next()
        val ts = obj.optLong(key, 0L)
        if (ts > 0L && (now - ts) < DEDUP_WINDOW_MS) {
          result[key] = ts
        }
      }
      result
    } catch (_: Exception) {
      mutableMapOf()
    }
  }

  private fun sha256(input: String): String {
    val digest = MessageDigest.getInstance("SHA-256")
    val bytes = digest.digest(input.toByteArray(Charsets.UTF_8))
    return bytes.joinToString("") { "%02x".format(it) }
  }
}
