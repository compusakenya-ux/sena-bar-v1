package com.poughkeepsie.senabarpos.domain

import com.poughkeepsie.senabarpos.data.AppSection
import com.poughkeepsie.senabarpos.data.CartLine
import com.poughkeepsie.senabarpos.data.PaymentMethod
import com.poughkeepsie.senabarpos.data.TransactionEntity
import com.poughkeepsie.senabarpos.data.UserRole
import java.text.NumberFormat
import java.util.Locale

data class CartTotals(
    val itemCount: Int,
    val subtotalKES: Int,
    val taxKES: Int = 0, // Strictly zero tax billed
    val totalKES: Int
)

data class RolePermissions(
    val canTakeOrders: Boolean,
    val canViewAllOrders: Boolean,
    val canVoidTransactions: Boolean,
    val canAdjustStock: Boolean,
    val canEditMenuAndPrices: Boolean,
    val canViewAnalytics: Boolean,
    val canExportReports: Boolean,
    val canSyncGoogleDrive: Boolean,
    val canManageSetup: Boolean,
    val canManageStaff: Boolean
)

data class AnalyticsSummary(
    val totalRevenueKES: Int,
    val mpesaRevenueKES: Int,
    val cashRevenueKES: Int,
    val mpesaSharePct: Int,
    val cashSharePct: Int,
    val completedCount: Int,
    val voidedCount: Int,
    val averageTicketKES: Int,
    val totalUnitsSold: Int
)

object PosLogic {
    private val kenyaNumberFormat: NumberFormat = NumberFormat.getIntegerInstance(Locale.US)

    fun formatKES(amount: Int): String = "KES ${kenyaNumberFormat.format(amount)}"

    fun calculateCartTotals(items: List<CartLine>): CartTotals {
        var count = 0
        var subtotal = 0
        for (line in items) {
            val q = line.quantity.coerceAtLeast(0)
            val p = line.unitPriceKES.coerceAtLeast(0)
            count += q
            subtotal += q * p
        }
        return CartTotals(itemCount = count, subtotalKES = subtotal, taxKES = 0, totalKES = subtotal)
    }

    fun validateCash(totalKES: Int, tenderedKES: Int): Result<Int> {
        if (totalKES <= 0) return Result.failure(IllegalArgumentException("Order total must be greater than KES 0."))
        if (tenderedKES < totalKES) {
            return Result.failure(IllegalArgumentException("Insufficient cash. Short by ${formatKES(totalKES - tenderedKES)}."))
        }
        return Result.success(tenderedKES - totalKES)
    }

    fun validateMpesa(rawCode: String, rawPhone: String): Result<Pair<String, String>> {
        val code = rawCode.trim().uppercase(Locale.US).replace("\\s+".toRegex(), "")
        val phone = rawPhone.trim().replace("\\s+".toRegex(), "")
        if (!Regex("^[A-Z0-9]{6,14}$").matches(code)) {
            return Result.failure(IllegalArgumentException("Enter a valid M-Pesa code (6–14 letters/numbers)."))
        }
        if (phone.isNotEmpty() && !Regex("^(\\+?254|0)[17]\\d{8}$").matches(phone)) {
            return Result.failure(IllegalArgumentException("Enter a valid Kenyan phone (e.g. 0712345678) or leave blank."))
        }
        return Result.success(code to phone)
    }

    fun permissionsFor(role: UserRole): RolePermissions = when (role) {
        UserRole.WAITER -> RolePermissions(
            canTakeOrders = true,
            canViewAllOrders = false,
            canVoidTransactions = false,
            canAdjustStock = false,
            canEditMenuAndPrices = false,
            canViewAnalytics = false,
            canExportReports = false,
            canSyncGoogleDrive = false,
            canManageSetup = false,
            canManageStaff = false
        )
        UserRole.SUPERVISOR -> RolePermissions(
            canTakeOrders = true,
            canViewAllOrders = true,
            canVoidTransactions = true,
            canAdjustStock = true,
            canEditMenuAndPrices = false,
            canViewAnalytics = true,
            canExportReports = true,
            canSyncGoogleDrive = true,
            canManageSetup = false,
            canManageStaff = false
        )
        UserRole.ADMIN -> RolePermissions(
            canTakeOrders = true,
            canViewAllOrders = true,
            canVoidTransactions = true,
            canAdjustStock = true,
            canEditMenuAndPrices = true,
            canViewAnalytics = true,
            canExportReports = true,
            canSyncGoogleDrive = true,
            canManageSetup = true,
            canManageStaff = true
        )
    }

    fun allowedSections(role: UserRole): List<AppSection> {
        val p = permissionsFor(role)
        return buildList {
            if (p.canTakeOrders) add(AppSection.POS)
            add(AppSection.ORDERS)
            if (p.canAdjustStock || p.canEditMenuAndPrices) add(AppSection.INVENTORY)
            if (p.canViewAnalytics) add(AppSection.ANALYTICS)
            if (p.canSyncGoogleDrive) add(AppSection.SYNC)
            if (p.canManageSetup) add(AppSection.SETUP)
        }
    }

    fun nextReceiptNo(existing: List<TransactionEntity>): String {
        val maxNum = existing.mapNotNull { tx ->
            Regex("^SNB-(\\d+)$").find(tx.receiptNo)?.groupValues?.getOrNull(1)?.toIntOrNull()
        }.maxOrNull() ?: 1000
        return "SNB-${maxNum + 1}"
    }

    fun computeAnalytics(transactions: List<TransactionEntity>): AnalyticsSummary {
        var total = 0
        var mpesa = 0
        var cash = 0
        var completed = 0
        var voided = 0
        var units = 0
        for (tx in transactions) {
            if (tx.status == "VOIDED") {
                voided += 1
                continue
            }
            completed += 1
            total += tx.totalKES
            units += tx.totalUnits
            if (tx.method() == PaymentMethod.MPESA) mpesa += tx.totalKES else cash += tx.totalKES
        }
        val mpesaPct = if (total > 0) ((mpesa * 100.0) / total).toInt() else 0
        val cashPct = if (total > 0) 100 - mpesaPct else 0
        val avg = if (completed > 0) total / completed else 0
        return AnalyticsSummary(
            totalRevenueKES = total,
            mpesaRevenueKES = mpesa,
            cashRevenueKES = cash,
            mpesaSharePct = mpesaPct,
            cashSharePct = cashPct,
            completedCount = completed,
            voidedCount = voided,
            averageTicketKES = avg,
            totalUnitsSold = units
        )
    }
}
