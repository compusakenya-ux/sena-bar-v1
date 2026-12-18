package com.poughkeepsie.senabarpos.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.poughkeepsie.senabarpos.data.AppMode
import com.poughkeepsie.senabarpos.data.AppSection
import com.poughkeepsie.senabarpos.data.CartLine
import com.poughkeepsie.senabarpos.data.FacilityEntity
import com.poughkeepsie.senabarpos.data.KenyanBarSeedData
import com.poughkeepsie.senabarpos.data.MenuItemEntity
import com.poughkeepsie.senabarpos.data.NetworkMonitor
import com.poughkeepsie.senabarpos.data.OpenTab
import com.poughkeepsie.senabarpos.data.PaymentMethod
import com.poughkeepsie.senabarpos.data.PosDatabase
import com.poughkeepsie.senabarpos.data.StaffEntity
import com.poughkeepsie.senabarpos.data.TransactionEntity
import com.poughkeepsie.senabarpos.domain.PosLogic
import com.poughkeepsie.senabarpos.sync.GoogleSheetsSyncManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class PosViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = PosDatabase.getInstance(application).posDao()
    private val networkMonitor = NetworkMonitor(application)
    private val syncManager = GoogleSheetsSyncManager()

    val isNetworkAvailable: StateFlow<Boolean> = networkMonitor.observeOnlineStatus()
        .stateIn(viewModelScope, SharingStarted.Eagerly, networkMonitor.isCurrentlyOnline())

    val facility: StateFlow<FacilityEntity> = dao.observeFacility()
        .map { it ?: FacilityEntity() }
        .stateIn(viewModelScope, SharingStarted.Eagerly, FacilityEntity())

    val staffList: StateFlow<List<StaffEntity>> = dao.observeStaff()
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    val menuItems: StateFlow<List<MenuItemEntity>> = dao.observeMenu()
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    val transactions: StateFlow<List<TransactionEntity>> = dao.observeTransactions()
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    private val _currentUser = MutableStateFlow<StaffEntity?>(null)
    val currentUser: StateFlow<StaffEntity?> = _currentUser.asStateFlow()

    private val _mode = MutableStateFlow(
        if (networkMonitor.isCurrentlyOnline()) AppMode.ONLINE else AppMode.OFFLINE
    )
    val mode: StateFlow<AppMode> = _mode.asStateFlow()

    private val _activeSection = MutableStateFlow(AppSection.POS)
    val activeSection: StateFlow<AppSection> = _activeSection.asStateFlow()

    private val _activeTable = MutableStateFlow("Table 1")
    val activeTable: StateFlow<String> = _activeTable.asStateFlow()

    private val _cart = MutableStateFlow<List<CartLine>>(emptyList())
    val cart: StateFlow<List<CartLine>> = _cart.asStateFlow()

    private val _openTabs = MutableStateFlow<List<OpenTab>>(emptyList())
    val openTabs: StateFlow<List<OpenTab>> = _openTabs.asStateFlow()

    private val _notice = MutableStateFlow<String?>(null)
    val notice: StateFlow<String?> = _notice.asStateFlow()

    // Google OAuth token kept strictly in memory (NO Firebase, NO disk storage)
    private val _googleAccountEmail = MutableStateFlow<String?>(null)
    val googleAccountEmail: StateFlow<String?> = _googleAccountEmail.asStateFlow()

    private var googleAccessToken: String? = null

    private val _isSyncing = MutableStateFlow(false)
    val isSyncing: StateFlow<Boolean> = _isSyncing.asStateFlow()

    init {
        viewModelScope.launch {
            if (dao.getFacilityOnce() == null) {
                dao.saveFacility(FacilityEntity())
            }
            if (dao.countStaff() == 0) {
                dao.upsertStaffAll(KenyanBarSeedData.defaultStaff())
            }
            if (dao.countMenu() == 0) {
                dao.upsertMenuAll(KenyanBarSeedData.defaultMenu())
            }
            if (dao.countTransactions() == 0) {
                dao.upsertTransactionsAll(KenyanBarSeedData.seedTransactions())
            }
        }
        viewModelScope.launch {
            isNetworkAvailable.collect { online ->
                if (!online && _mode.value == AppMode.ONLINE) {
                    _mode.value = AppMode.OFFLINE
                    postNotice("Internet lost — switched to Offline Mode. Sales continue saving locally.")
                }
            }
        }
    }

    fun setMode(newMode: AppMode) {
        if (newMode == AppMode.ONLINE && !isNetworkAvailable.value) {
            postNotice("No device internet detected — staying in Offline Mode until connectivity returns.")
            _mode.value = AppMode.OFFLINE
            return
        }
        _mode.value = newMode
    }

    fun linkExistingSpreadsheet(rawInput: String) {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) return
        val extractedId = Regex("/spreadsheets/d/([a-zA-Z0-9-_]+)")
            .find(trimmed)?.groupValues?.getOrNull(1) ?: trimmed
        val url = "https://docs.google.com/spreadsheets/d/$extractedId/edit"
        viewModelScope.launch {
            dao.saveFacility(
                facility.value.copy(
                    spreadsheetId = extractedId,
                    spreadsheetUrl = url
                )
            )
            postNotice("Linked Google Sheet ID $extractedId.")
        }
    }

    fun selectSection(section: AppSection) {
        val role = _currentUser.value?.userRole() ?: return
        if (section in PosLogic.allowedSections(role)) {
            _activeSection.value = section
        }
    }

    fun loginWithPin(staff: StaffEntity, pin: String): String? {
        if (!staff.active) return "Account is inactive."
        if (staff.pin != pin.trim()) return "Incorrect PIN for ${staff.name}."
        _currentUser.value = staff
        _activeSection.value = AppSection.POS
        return null
    }

    fun logoutStaff() {
        _currentUser.value = null
        _cart.value = emptyList()
    }

    fun setActiveTable(table: String) {
        _activeTable.value = table
    }

    fun addToCart(item: MenuItemEntity) {
        val current = _cart.value
        val existing = current.find { it.menuItemId == item.id }
        if (existing != null) {
            if (existing.quantity >= item.stock) return
            _cart.value = current.map {
                if (it.menuItemId == item.id) it.copy(quantity = it.quantity + 1) else it
            }
        } else if (item.stock > 0) {
            _cart.value = current + CartLine(
                menuItemId = item.id,
                name = item.name,
                category = item.category,
                unitPriceKES = item.priceKES,
                quantity = 1
            )
        }
    }

    fun updateCartQty(menuItemId: String, delta: Int) {
        val stockLimit = menuItems.value.find { it.id == menuItemId }?.stock ?: 999
        _cart.value = _cart.value.mapNotNull { line ->
            if (line.menuItemId != menuItemId) line
            else {
                val next = (line.quantity + delta).coerceAtMost(stockLimit)
                if (next <= 0) null else line.copy(quantity = next)
            }
        }
    }

    fun clearCart() {
        _cart.value = emptyList()
    }

    fun holdCurrentTab() {
        val user = _currentUser.value ?: return
        val items = _cart.value
        if (items.isEmpty()) return
        val tab = OpenTab(
            id = "tab-${System.currentTimeMillis()}",
            tableName = _activeTable.value,
            waiterId = user.id,
            waiterName = user.name,
            items = items,
            updatedAtEpochMs = System.currentTimeMillis()
        )
        _openTabs.value = listOf(tab) + _openTabs.value.filterNot { it.tableName == tab.tableName }
        _cart.value = emptyList()
        postNotice("Held open tab for ${tab.tableName}.")
    }

    fun loadOpenTab(tab: OpenTab) {
        _activeTable.value = tab.tableName
        _cart.value = tab.items
        _openTabs.value = _openTabs.value.filterNot { it.id == tab.id }
    }

    fun completeOrder(
        method: PaymentMethod,
        mpesaCode: String = "",
        mpesaPhone: String = "",
        cashTenderedKES: Int = 0
    ): Result<TransactionEntity> {
        val user = _currentUser.value ?: return Result.failure(IllegalStateException("Not signed in."))
        val items = _cart.value
        if (items.isEmpty()) return Result.failure(IllegalArgumentException("Cart is empty."))

        val totals = PosLogic.calculateCartTotals(items)
        var normalizedCode = ""
        var normalizedPhone = ""
        var changeKES = 0

        if (method == PaymentMethod.MPESA) {
            val checked = PosLogic.validateMpesa(mpesaCode, mpesaPhone)
            if (checked.isFailure) return Result.failure(checked.exceptionOrNull()!!)
            val pair = checked.getOrThrow()
            normalizedCode = pair.first
            normalizedPhone = pair.second
        } else {
            val checked = PosLogic.validateCash(totals.totalKES, cashTenderedKES)
            if (checked.isFailure) return Result.failure(checked.exceptionOrNull()!!)
            changeKES = checked.getOrThrow()
        }

        val receiptNo = PosLogic.nextReceiptNo(transactions.value)
        val tx = TransactionEntity(
            id = "tx-${System.currentTimeMillis()}",
            receiptNo = receiptNo,
            tableName = _activeTable.value,
            itemsSummary = items.joinToString("; ") { "${it.quantity}x ${it.name}" },
            totalUnits = totals.itemCount,
            subtotalKES = totals.subtotalKES,
            taxKES = 0, // Strictly NO taxes billed
            totalKES = totals.totalKES,
            paymentMethod = method.name,
            mpesaCode = normalizedCode,
            mpesaPhone = normalizedPhone,
            cashTenderedKES = if (method == PaymentMethod.CASH) cashTenderedKES else 0,
            cashChangeKES = changeKES,
            waiterId = user.id,
            waiterName = user.name,
            waiterRole = user.role,
            createdAtEpochMs = System.currentTimeMillis(),
            status = "COMPLETED",
            syncedToSheet = false,
            recordedInMode = _mode.value.name
        )

        viewModelScope.launch {
            dao.upsertTransaction(tx)
            val currentMenu = menuItems.value
            for (line in items) {
                val found = currentMenu.find { it.id == line.menuItemId } ?: continue
                dao.upsertMenuItem(found.copy(stock = (found.stock - line.quantity).coerceAtLeast(0)))
            }
        }

        _cart.value = emptyList()
        postNotice("Order $receiptNo settled via ${method.label} (${PosLogic.formatKES(tx.totalKES)}).")
        return Result.success(tx)
    }

    fun voidTransaction(tx: TransactionEntity, reason: String) {
        val user = _currentUser.value ?: return
        if (!PosLogic.permissionsFor(user.userRole()).canVoidTransactions) return
        if (reason.trim().length < 3) return

        viewModelScope.launch {
            dao.upsertTransaction(
                tx.copy(
                    status = "VOIDED",
                    voidReason = reason.trim(),
                    voidedBy = user.name,
                    syncedToSheet = false
                )
            )
            postNotice("Order ${tx.receiptNo} voided.")
        }
    }

    fun restockItem(item: MenuItemEntity, addQty: Int) {
        viewModelScope.launch {
            dao.upsertMenuItem(item.copy(stock = (item.stock + addQty).coerceAtLeast(0)))
        }
    }

    fun saveMenuItem(name: String, category: String, priceKES: Int, stock: Int, unit: String) {
        if (name.isBlank() || priceKES <= 0) return
        viewModelScope.launch {
            dao.upsertMenuItem(
                MenuItemEntity(
                    id = "item-${System.currentTimeMillis()}",
                    name = name.trim(),
                    category = category,
                    priceKES = priceKES,
                    stock = stock.coerceAtLeast(0),
                    unit = unit.ifBlank { "unit" }
                )
            )
            postNotice("Added $name to Kenyan bar menu.")
        }
    }

    fun saveFacility(updated: FacilityEntity) {
        viewModelScope.launch {
            dao.saveFacility(updated)
            postNotice("Facility setup saved.")
        }
    }

    fun addStaffMember(name: String, role: String, pin: String, phone: String) {
        if (name.isBlank() || pin.length != 4) return
        viewModelScope.launch {
            dao.upsertStaff(
                StaffEntity(
                    id = "staff-${System.currentTimeMillis()}",
                    name = name.trim(),
                    role = role,
                    pin = pin,
                    phone = phone.trim(),
                    active = true
                )
            )
            postNotice("Added staff profile $name.")
        }
    }

    fun setGoogleSession(email: String, token: String) {
        _googleAccountEmail.value = email
        googleAccessToken = token
        _mode.value = AppMode.ONLINE
        postNotice("Connected Google Drive & Sheets as $email.")
    }

    fun clearGoogleSession() {
        _googleAccountEmail.value = null
        googleAccessToken = null
        postNotice("Disconnected Google account.")
    }

    fun syncToGoogleDriveSheets(shareWithAssigned: Boolean) {
        val token = googleAccessToken
        if (token.isNullOrBlank()) {
            postNotice("Sign in with Google first to sync.")
            return
        }
        viewModelScope.launch {
            _isSyncing.value = true
            val result = syncManager.syncAndShare(
                accessToken = token,
                facility = facility.value,
                transactions = transactions.value,
                menuItems = menuItems.value,
                shareWithAssignedEmails = shareWithAssigned
            )
            _isSyncing.value = false
            result.onSuccess { outcome ->
                dao.saveFacility(
                    facility.value.copy(
                        spreadsheetId = outcome.spreadsheetId,
                        spreadsheetUrl = outcome.spreadsheetUrl,
                        lastSyncedAtEpochMs = outcome.syncedAtMs
                    )
                )
                dao.markAllTransactionsSynced()
                val shareMsg = if (outcome.sharedEmails.isNotEmpty()) {
                    " & shared with ${outcome.sharedEmails.joinToString(", ")}"
                } else ""
                postNotice("Synced ${outcome.syncedCount} orders to Google Sheets$shareMsg.")
            }.onFailure { err ->
                postNotice("Sync failed: ${err.message}")
            }
        }
    }

    fun postNotice(message: String) {
        _notice.value = message
    }

    fun dismissNotice() {
        _notice.value = null
    }
}
