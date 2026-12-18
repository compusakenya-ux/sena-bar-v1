package com.poughkeepsie.senabarpos.data

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class UserRole(val label: String) {
    WAITER("Waiter"),
    SUPERVISOR("Supervisor"),
    ADMIN("Admin / Manager")
}

enum class PaymentMethod(val label: String) {
    MPESA("M-Pesa"),
    CASH("Cash (KES)")
}

enum class AppMode(val label: String) {
    OFFLINE("Offline"),
    ONLINE("Online")
}

enum class AppSection(val label: String) {
    POS("POS Terminal"),
    ORDERS("Orders & Audit"),
    INVENTORY("Menu & Stock"),
    ANALYTICS("Analytics & Reports"),
    SYNC("Google Sync"),
    SETUP("Facility Setup")
}

@Entity(tableName = "facility_config")
data class FacilityEntity(
    @PrimaryKey val id: Int = 1,
    val name: String = "Sena Lounge & Grill",
    val telephone: String = "+254 712 345 678",
    val address: String = "Nyali Links Road, Mombasa, Kenya",
    val mpesaTillNumber: String = "5284190",
    val mpesaBusinessName: String = "SENA LOUNGE MOMBASA",
    val assignedEmailsCsv: String = "pkmombasa@gmail.com",
    val spreadsheetId: String = "",
    val spreadsheetUrl: String = "",
    val lastSyncedAtEpochMs: Long? = null
) {
    fun assignedEmailList(): List<String> =
        assignedEmailsCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }
}

@Entity(tableName = "staff_members")
data class StaffEntity(
    @PrimaryKey val id: String,
    val name: String,
    val role: String, // UserRole.name
    val pin: String,
    val phone: String = "",
    val active: Boolean = true
) {
    fun userRole(): UserRole = runCatching { UserRole.valueOf(role) }.getOrDefault(UserRole.WAITER)
}

@Entity(tableName = "menu_items")
data class MenuItemEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String,
    val priceKES: Int,
    val stock: Int,
    val unit: String,
    val active: Boolean = true
)

@Entity(tableName = "transactions")
data class TransactionEntity(
    @PrimaryKey val id: String,
    val receiptNo: String,
    val tableName: String,
    val itemsSummary: String, // "2x Tusker Lager (500ml) @300; 1x Mbuzi Choma (1/2 Kg) @850"
    val totalUnits: Int,
    val subtotalKES: Int,
    val taxKES: Int = 0, // Strictly zero tax billed
    val totalKES: Int,
    val paymentMethod: String, // PaymentMethod.name (MPESA or CASH only)
    val mpesaCode: String = "",
    val mpesaPhone: String = "",
    val cashTenderedKES: Int = 0,
    val cashChangeKES: Int = 0,
    val waiterId: String,
    val waiterName: String,
    val waiterRole: String,
    val createdAtEpochMs: Long,
    val status: String = "COMPLETED", // COMPLETED or VOIDED
    val voidReason: String = "",
    val voidedBy: String = "",
    val syncedToSheet: Boolean = false,
    val recordedInMode: String = AppMode.OFFLINE.name
) {
    fun method(): PaymentMethod =
        runCatching { PaymentMethod.valueOf(paymentMethod) }.getOrDefault(PaymentMethod.CASH)
}

data class CartLine(
    val menuItemId: String,
    val name: String,
    val category: String,
    val unitPriceKES: Int,
    val quantity: Int
) {
    val lineTotalKES: Int get() = unitPriceKES * quantity
}

data class OpenTab(
    val id: String,
    val tableName: String,
    val waiterId: String,
    val waiterName: String,
    val items: List<CartLine>,
    val updatedAtEpochMs: Long
)
