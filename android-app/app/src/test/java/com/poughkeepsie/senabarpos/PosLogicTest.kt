package com.poughkeepsie.senabarpos

import com.poughkeepsie.senabarpos.data.AppSection
import com.poughkeepsie.senabarpos.data.CartLine
import com.poughkeepsie.senabarpos.data.PaymentMethod
import com.poughkeepsie.senabarpos.data.TransactionEntity
import com.poughkeepsie.senabarpos.data.UserRole
import com.poughkeepsie.senabarpos.domain.PosLogic
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PosLogicTest {

    @Test
    fun cartTotalsAreAlwaysZeroTaxInKES() {
        val items = listOf(
            CartLine("1", "Tusker Lager (500ml)", "Local Beers", 300, 3),
            CartLine("2", "Mbuzi Choma (1/2 Kg)", "Nyama Choma & Bites", 850, 1)
        )
        val totals = PosLogic.calculateCartTotals(items)
        assertEquals(4, totals.itemCount)
        assertEquals(1750, totals.subtotalKES)
        assertEquals(0, totals.taxKES)
        assertEquals(1750, totals.totalKES)
    }

    @Test
    fun cashValidationComputesExactChangeAndRejectsShortfalls() {
        val ok = PosLogic.validateCash(totalKES = 1350, tenderedKES = 2000)
        assertTrue(ok.isSuccess)
        assertEquals(650, ok.getOrThrow())

        val short = PosLogic.validateCash(totalKES = 1350, tenderedKES = 1000)
        assertTrue(short.isFailure)
    }

    @Test
    fun mpesaValidationAcceptsKenyanCodesAndPhones() {
        val ok = PosLogic.validateMpesa("tl48km92pq", "0712345678")
        assertTrue(ok.isSuccess)
        assertEquals("TL48KM92PQ", ok.getOrThrow().first)
        assertEquals("0712345678", ok.getOrThrow().second)

        val badCode = PosLogic.validateMpesa("12", "")
        assertTrue(badCode.isFailure)
    }

    @Test
    fun rbacThreeLayersEnforceStrictSectionAccess() {
        val waiterSections = PosLogic.allowedSections(UserRole.WAITER)
        assertEquals(listOf(AppSection.POS, AppSection.ORDERS), waiterSections)
        assertFalse(PosLogic.permissionsFor(UserRole.WAITER).canVoidTransactions)

        val supSections = PosLogic.allowedSections(UserRole.SUPERVISOR)
        assertTrue(supSections.contains(AppSection.ANALYTICS))
        assertTrue(supSections.contains(AppSection.SYNC))
        assertFalse(supSections.contains(AppSection.SETUP))

        val adminSections = PosLogic.allowedSections(UserRole.ADMIN)
        assertTrue(adminSections.contains(AppSection.SETUP))
        assertTrue(PosLogic.permissionsFor(UserRole.ADMIN).canManageStaff)
    }

    @Test
    fun analyticsExcludesVoidedAndSplitsMpesaAndCash() {
        val txs = listOf(
            TransactionEntity(
                id = "1", receiptNo = "SNB-1001", tableName = "Table 1", itemsSummary = "2x Tusker",
                totalUnits = 2, subtotalKES = 600, taxKES = 0, totalKES = 600,
                paymentMethod = PaymentMethod.MPESA.name, mpesaCode = "ABC12345",
                waiterId = "w1", waiterName = "Brian", waiterRole = UserRole.WAITER.name,
                createdAtEpochMs = 1L, status = "COMPLETED"
            ),
            TransactionEntity(
                id = "2", receiptNo = "SNB-1002", tableName = "Counter", itemsSummary = "1x Soda",
                totalUnits = 1, subtotalKES = 400, taxKES = 0, totalKES = 400,
                paymentMethod = PaymentMethod.CASH.name,
                waiterId = "w1", waiterName = "Brian", waiterRole = UserRole.WAITER.name,
                createdAtEpochMs = 2L, status = "COMPLETED"
            ),
            TransactionEntity(
                id = "3", receiptNo = "SNB-1003", tableName = "Table 3", itemsSummary = "Voided",
                totalUnits = 1, subtotalKES = 500, taxKES = 0, totalKES = 500,
                paymentMethod = PaymentMethod.CASH.name,
                waiterId = "w1", waiterName = "Brian", waiterRole = UserRole.WAITER.name,
                createdAtEpochMs = 3L, status = "VOIDED"
            )
        )
        val summary = PosLogic.computeAnalytics(txs)
        assertEquals(1000, summary.totalRevenueKES)
        assertEquals(600, summary.mpesaRevenueKES)
        assertEquals(400, summary.cashRevenueKES)
        assertEquals(60, summary.mpesaSharePct)
        assertEquals(40, summary.cashSharePct)
        assertEquals(2, summary.completedCount)
        assertEquals(1, summary.voidedCount)
        assertEquals("SNB-1004", PosLogic.nextReceiptNo(txs))
    }
}
