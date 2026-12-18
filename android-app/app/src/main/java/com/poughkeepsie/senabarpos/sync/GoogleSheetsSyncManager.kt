package com.poughkeepsie.senabarpos.sync

import com.poughkeepsie.senabarpos.data.FacilityEntity
import com.poughkeepsie.senabarpos.data.MenuItemEntity
import com.poughkeepsie.senabarpos.data.TransactionEntity
import com.poughkeepsie.senabarpos.domain.PosLogic
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class GoogleSyncOutcome(
    val spreadsheetId: String,
    val spreadsheetUrl: String,
    val syncedCount: Int,
    val sharedEmails: List<String>,
    val syncedAtMs: Long
)

class GoogleSheetsSyncManager(
    private val http: OkHttpClient = OkHttpClient()
) {
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()
    private val dateFmt = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US)

    suspend fun syncAndShare(
        accessToken: String,
        facility: FacilityEntity,
        transactions: List<TransactionEntity>,
        menuItems: List<MenuItemEntity>,
        shareWithAssignedEmails: Boolean
    ): Result<GoogleSyncOutcome> = withContext(Dispatchers.IO) {
        runCatching {
            var spreadsheetId = facility.spreadsheetId.trim()
            var spreadsheetUrl = facility.spreadsheetUrl.trim()

            if (spreadsheetId.isEmpty()) {
                val created = createSpreadsheet(accessToken, facility.name)
                spreadsheetId = created.first
                spreadsheetUrl = created.second
            }

            if (spreadsheetUrl.isEmpty()) {
                spreadsheetUrl = "https://docs.google.com/spreadsheets/d/$spreadsheetId/edit"
            }

            val nowMs = System.currentTimeMillis()
            val analytics = PosLogic.computeAnalytics(transactions)

            val salesRows = JSONArray().apply {
                put(
                    JSONArray(
                        listOf(
                            "Receipt No", "Date & Time", "Table", "Staff", "Role",
                            "Payment Method", "M-Pesa Code", "Customer Phone",
                            "Subtotal (KES)", "Tax (KES - No Tax)", "Total (KES)",
                            "Status", "Void Reason", "Mode", "Items"
                        )
                    )
                )
                for (tx in transactions) {
                    put(
                        JSONArray(
                            listOf(
                                tx.receiptNo,
                                dateFmt.format(Date(tx.createdAtEpochMs)),
                                tx.tableName,
                                tx.waiterName,
                                tx.waiterRole,
                                tx.method().label,
                                tx.mpesaCode,
                                tx.mpesaPhone,
                                tx.subtotalKES,
                                0,
                                tx.totalKES,
                                tx.status,
                                tx.voidReason,
                                tx.recordedInMode,
                                tx.itemsSummary
                            )
                        )
                    )
                }
            }

            val inventoryRows = JSONArray().apply {
                put(JSONArray(listOf("ID", "Item Name", "Category", "Unit", "Price (KES)", "Stock")))
                for (item in menuItems) {
                    put(JSONArray(listOf(item.id, item.name, item.category, item.unit, item.priceKES, item.stock)))
                }
            }

            val summaryRows = JSONArray().apply {
                put(JSONArray(listOf("Sena-Bar POS V1.1 — Facility Summary", "")))
                put(JSONArray(listOf("Facility Name", facility.name)))
                put(JSONArray(listOf("Telephone", facility.telephone)))
                put(JSONArray(listOf("Address", facility.address)))
                put(JSONArray(listOf("M-Pesa Till", facility.mpesaTillNumber)))
                put(JSONArray(listOf("Currency", "KES")))
                put(JSONArray(listOf("Tax Policy", "NO TAXES BILLED (KES 0)")))
                put(JSONArray(listOf("Total Completed Revenue (KES)", analytics.totalRevenueKES)))
                put(JSONArray(listOf("M-Pesa Total (KES)", analytics.mpesaRevenueKES)))
                put(JSONArray(listOf("Cash Total (KES)", analytics.cashRevenueKES)))
                put(JSONArray(listOf("Last Synced", dateFmt.format(Date(nowMs)))))
                put(JSONArray(listOf("Attribution", "Made by Poughkeepsie Limited")))
            }

            val batchBody = JSONObject().apply {
                put("valueInputOption", "USER_ENTERED")
                put(
                    "data",
                    JSONArray().apply {
                        put(JSONObject().put("range", "Sales_Ledger!A1").put("values", salesRows))
                        put(JSONObject().put("range", "Menu_Inventory!A1").put("values", inventoryRows))
                        put(JSONObject().put("range", "Facility_Summary!A1").put("values", summaryRows))
                    }
                )
            }

            val updateReq = Request.Builder()
                .url("https://sheets.googleapis.com/v4/spreadsheets/$spreadsheetId/values:batchUpdate")
                .addHeader("Authorization", "Bearer $accessToken")
                .post(batchBody.toString().toRequestBody(jsonMediaType))
                .build()

            http.newCall(updateReq).execute().use { resp ->
                if (!resp.isSuccessful) {
                    error("Google Sheets update failed (${resp.code}): ${resp.body?.string().orEmpty()}")
                }
            }

            val shared = mutableListOf<String>()
            if (shareWithAssignedEmails) {
                for (email in facility.assignedEmailList()) {
                    val permBody = JSONObject()
                        .put("type", "user")
                        .put("role", "writer")
                        .put("emailAddress", email)

                    val shareReq = Request.Builder()
                        .url("https://www.googleapis.com/drive/v3/files/$spreadsheetId/permissions?sendNotificationEmail=true")
                        .addHeader("Authorization", "Bearer $accessToken")
                        .post(permBody.toString().toRequestBody(jsonMediaType))
                        .build()

                    http.newCall(shareReq).execute().use { resp ->
                        if (resp.isSuccessful) shared.add(email)
                    }
                }
            }

            GoogleSyncOutcome(
                spreadsheetId = spreadsheetId,
                spreadsheetUrl = spreadsheetUrl,
                syncedCount = transactions.size,
                sharedEmails = shared,
                syncedAtMs = nowMs
            )
        }
    }

    private fun createSpreadsheet(accessToken: String, facilityName: String): Pair<String, String> {
        val body = JSONObject().apply {
            put("properties", JSONObject().put("title", "Sena-Bar POS V1.1 — ${facilityName.ifBlank { "Bar Ledger" }}"))
            put(
                "sheets",
                JSONArray().apply {
                    put(JSONObject().put("properties", JSONObject().put("title", "Sales_Ledger")))
                    put(JSONObject().put("properties", JSONObject().put("title", "Menu_Inventory")))
                    put(JSONObject().put("properties", JSONObject().put("title", "Facility_Summary")))
                }
            )
        }

        val req = Request.Builder()
            .url("https://sheets.googleapis.com/v4/spreadsheets")
            .addHeader("Authorization", "Bearer $accessToken")
            .post(body.toString().toRequestBody(jsonMediaType))
            .build()

        http.newCall(req).execute().use { resp ->
            val raw = resp.body?.string().orEmpty()
            if (!resp.isSuccessful) {
                error("Could not create Google Sheet (${resp.code}): $raw")
            }
            val parsed = JSONObject(raw)
            return parsed.getString("spreadsheetId") to parsed.optString("spreadsheetUrl", "")
        }
    }
}
