package com.poughkeepsie.senabarpos.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.poughkeepsie.senabarpos.R
import com.poughkeepsie.senabarpos.data.AppMode
import com.poughkeepsie.senabarpos.data.AppSection
import com.poughkeepsie.senabarpos.data.FacilityEntity
import com.poughkeepsie.senabarpos.data.KenyanBarSeedData
import com.poughkeepsie.senabarpos.data.MenuItemEntity
import com.poughkeepsie.senabarpos.data.PaymentMethod
import com.poughkeepsie.senabarpos.data.StaffEntity
import com.poughkeepsie.senabarpos.data.TransactionEntity
import com.poughkeepsie.senabarpos.data.UserRole
import com.poughkeepsie.senabarpos.domain.PosLogic
import com.poughkeepsie.senabarpos.export.ReportExportManager
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private val SenaCharcoal = Color(0xFF161412)
private val SenaCanvas = Color(0xFFF6F5F2)
private val SenaBorder = Color(0xFFE6E2DC)
private val SenaOrange = Color(0xFFEA580C)
private val MpesaGreen = Color(0xFF15803D)
private val MutedInk = Color(0xFF66605A)

@Composable
fun SenaBarPosApp(
    viewModel: PosViewModel,
    onLaunchGoogleSignIn: () -> Unit,
    onSignOutGoogle: () -> Unit
) {
    val colorScheme = lightColorScheme(
        primary = SenaOrange,
        onPrimary = Color.White,
        background = SenaCanvas,
        surface = Color.White,
        onBackground = Color(0xFF181614),
        onSurface = Color(0xFF181614)
    )

    MaterialTheme(colorScheme = colorScheme) {
        val currentUser by viewModel.currentUser.collectAsState()
        val facility by viewModel.facility.collectAsState()
        val staffList by viewModel.staffList.collectAsState()
        val mode by viewModel.mode.collectAsState()

        if (currentUser == null) {
            PinLoginScreen(
                facility = facility,
                staffList = staffList,
                mode = mode,
                onModeChange = viewModel::setMode,
                onLogin = viewModel::loginWithPin
            )
        } else {
            AuthenticatedPosShell(
                viewModel = viewModel,
                currentUser = currentUser!!,
                onLaunchGoogleSignIn = onLaunchGoogleSignIn,
                onSignOutGoogle = onSignOutGoogle
            )
        }
    }
}

@Composable
private fun PinLoginScreen(
    facility: FacilityEntity,
    staffList: List<StaffEntity>,
    mode: AppMode,
    onModeChange: (AppMode) -> Unit,
    onLogin: (StaffEntity, String) -> String?
) {
    val activeStaff = staffList.filter { it.active }
    var selectedStaffId by remember(activeStaff) { mutableStateOf(activeStaff.firstOrNull()?.id ?: "") }
    var pin by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val selectedStaff = activeStaff.find { it.id == selectedStaffId } ?: activeStaff.firstOrNull()

    Scaffold(
        containerColor = SenaCanvas,
        bottomBar = { PoughkeepsieFooter() }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
        ) {
            // Top Dark Facility Header Banner
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(SenaCharcoal)
                    .padding(20.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Image(
                        painter = painterResource(id = R.drawable.sena_logo),
                        contentDescription = "Sena-Bar POS logo",
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(10.dp))
                    )
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text(
                            text = "Sena-Bar POS V1.1",
                            color = Color.White,
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "Native Android · KES · No Taxes Billed · No Firebase",
                            color = Color(0xFFA8A29E),
                            fontSize = 12.sp
                        )
                    }
                }
                Spacer(Modifier.height(14.dp))
                Text(facility.name, color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                Text(
                    "${facility.telephone} · ${facility.address}",
                    color = Color(0xFFC7C1B9),
                    fontSize = 12.sp
                )
            }

            // Login Card
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.dp, SenaBorder),
                shape = RoundedCornerShape(12.dp)
            ) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Staff Terminal Sign-In", fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        ModeToggleRow(mode = mode, onModeChange = onModeChange)
                    }

                    Text("Select Staff Profile (3-Layer RBAC)", fontSize = 12.sp, color = MutedInk)

                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        activeStaff.forEach { member ->
                            val selected = member.id == selectedStaff?.id
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = if (selected) Color(0xFFFFF7ED) else Color.White,
                                border = BorderStroke(1.dp, if (selected) SenaOrange else SenaBorder),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        selectedStaffId = member.id
                                        pin = ""
                                        errorMsg = null
                                    }
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(member.name, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                                    Text(member.userRole().label, fontSize = 12.sp, color = MutedInk)
                                }
                            }
                        }
                    }

                    OutlinedTextField(
                        value = pin,
                        onValueChange = {
                            pin = it.filter(Char::isDigit).take(4)
                            errorMsg = null
                        },
                        label = { Text("4-Digit Staff PIN") },
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    // Touch-friendly 3x4 Bar Terminal PIN Keypad
                    val keypadRows = listOf(
                        listOf("1", "2", "3"),
                        listOf("4", "5", "6"),
                        listOf("7", "8", "9"),
                        listOf("CLR", "0", "DEL")
                    )
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        keypadRows.forEach { rowKeys ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                rowKeys.forEach { key ->
                                    OutlinedButton(
                                        onClick = {
                                            errorMsg = null
                                            when (key) {
                                                "CLR" -> pin = ""
                                                "DEL" -> if (pin.isNotEmpty()) pin = pin.dropLast(1)
                                                else -> if (pin.length < 4) pin += key
                                            }
                                        },
                                        shape = RoundedCornerShape(8.dp),
                                        border = BorderStroke(1.dp, SenaBorder),
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(44.dp)
                                    ) {
                                        Text(
                                            text = key,
                                            fontFamily = FontFamily.Monospace,
                                            fontWeight = FontWeight.Bold,
                                            color = Color(0xFF181614)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    if (errorMsg != null) {
                        Text(errorMsg!!, color = Color(0xFFB91C1C), fontSize = 12.sp)
                    }

                    Button(
                        onClick = {
                            val target = selectedStaff
                            if (target == null) errorMsg = "Select a staff profile."
                            else errorMsg = onLogin(target, pin)
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = SenaOrange),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            "Sign In as ${selectedStaff?.userRole()?.label ?: "Staff"}",
                            fontWeight = FontWeight.SemiBold
                        )
                    }

                    Text(
                        "Default PINs — Admin: 1111 · Supervisor: 2222 · Waiter: 3333 / 4444",
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace,
                        color = MutedInk
                    )
                }
            }
        }
    }
}

@Composable
private fun AuthenticatedPosShell(
    viewModel: PosViewModel,
    currentUser: StaffEntity,
    onLaunchGoogleSignIn: () -> Unit,
    onSignOutGoogle: () -> Unit
) {
    val facility by viewModel.facility.collectAsState()
    val mode by viewModel.mode.collectAsState()
    val activeSection by viewModel.activeSection.collectAsState()
    val notice by viewModel.notice.collectAsState()
    val allowed = PosLogic.allowedSections(currentUser.userRole())

    Scaffold(
        containerColor = SenaCanvas,
        topBar = {
            Column(modifier = Modifier.background(Color.White)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = facility.name,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = "${facility.telephone} · ${facility.address}",
                            fontSize = 11.sp,
                            color = MutedInk,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    Spacer(Modifier.width(8.dp))
                    ModeToggleRow(mode = mode, onModeChange = viewModel::setMode)
                }

                // RBAC Navigation Strip
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(SenaCharcoal)
                        .horizontalScroll(rememberScrollState())
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    allowed.forEach { section ->
                        val selected = section == activeSection
                        Surface(
                            shape = RoundedCornerShape(6.dp),
                            color = if (selected) SenaOrange else Color(0xFF262320),
                            modifier = Modifier.clickable { viewModel.selectSection(section) }
                        ) {
                            Text(
                                text = section.label,
                                color = Color.White,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                            )
                        }
                    }
                    Surface(
                        shape = RoundedCornerShape(6.dp),
                        color = Color(0xFF332E2A),
                        modifier = Modifier.clickable { viewModel.logoutStaff() }
                    ) {
                        Text(
                            text = "Lock (${currentUser.name.substringBefore(" ")})",
                            color = Color(0xFFE7E5E4),
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
                        )
                    }
                }

                if (notice != null) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Color(0xFF292524))
                            .padding(horizontal = 14.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(notice!!, color = Color.White, fontSize = 12.sp, modifier = Modifier.weight(1f))
                        Text(
                            "Dismiss",
                            color = Color(0xFFFDBA74),
                            fontSize = 12.sp,
                            modifier = Modifier.clickable { viewModel.dismissNotice() }
                        )
                    }
                }
            }
        },
        bottomBar = { PoughkeepsieFooter() }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            when (activeSection) {
                AppSection.POS -> PosTerminalSection(viewModel, currentUser)
                AppSection.ORDERS -> OrdersSection(viewModel, currentUser)
                AppSection.INVENTORY -> InventorySection(viewModel, currentUser)
                AppSection.ANALYTICS -> AnalyticsSection(viewModel, currentUser)
                AppSection.SYNC -> SyncSection(viewModel, onLaunchGoogleSignIn, onSignOutGoogle)
                AppSection.SETUP -> SetupSection(viewModel)
            }
        }
    }
}

@Composable
private fun PosTerminalSection(viewModel: PosViewModel, currentUser: StaffEntity) {
    val menuItems by viewModel.menuItems.collectAsState()
    val cart by viewModel.cart.collectAsState()
    val openTabs by viewModel.openTabs.collectAsState()
    val activeTable by viewModel.activeTable.collectAsState()
    val facility by viewModel.facility.collectAsState()

    var selectedCategory by remember { mutableStateOf("All") }
    var search by remember { mutableStateOf("") }
    var showCheckout by remember { mutableStateOf(false) }
    var receiptTx by remember { mutableStateOf<TransactionEntity?>(null) }

    val filtered = menuItems.filter { item ->
        (selectedCategory == "All" || item.category == selectedCategory) &&
            (search.isBlank() || item.name.contains(search, ignoreCase = true))
    }
    val totals = PosLogic.calculateCartTotals(cart)

    Column(modifier = Modifier.fillMaxSize()) {
        // Search & Category filter
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.White)
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                placeholder = { Text("Search drinks, spirits, nyama choma...") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                KenyanBarSeedData.categories.forEach { cat ->
                    val active = cat == selectedCategory
                    Surface(
                        shape = RoundedCornerShape(6.dp),
                        color = if (active) SenaCharcoal else Color(0xFFF3F0EB),
                        modifier = Modifier.clickable { selectedCategory = cat }
                    ) {
                        Text(
                            text = cat,
                            color = if (active) Color.White else Color(0xFF44403C),
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        )
                    }
                }
            }
            // Table selector strip
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                KenyanBarSeedData.barTables.forEach { tbl ->
                    val active = tbl == activeTable
                    Surface(
                        shape = RoundedCornerShape(6.dp),
                        color = if (active) Color(0xFFFFF7ED) else Color.White,
                        border = BorderStroke(1.dp, if (active) SenaOrange else SenaBorder),
                        modifier = Modifier.clickable { viewModel.setActiveTable(tbl) }
                    ) {
                        Text(
                            text = tbl,
                            fontSize = 11.sp,
                            fontWeight = if (active) FontWeight.Bold else FontWeight.Normal,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }
                }
            }
            if (openTabs.isNotEmpty()) {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    openTabs.forEach { tab ->
                        val tabSum = PosLogic.calculateCartTotals(tab.items).totalKES
                        OutlinedButton(
                            onClick = { viewModel.loadOpenTab(tab) },
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                        ) {
                            Text("Resume ${tab.tableName} (${PosLogic.formatKES(tabSum)})", fontSize = 11.sp)
                        }
                    }
                }
            }
        }

        // Menu items list
        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(filtered, key = { it.id }) { item ->
                val qty = cart.find { it.menuItemId == item.id }?.quantity ?: 0
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, if (qty > 0) SenaOrange else SenaBorder),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(enabled = item.stock > qty) { viewModel.addToCart(item) }
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.name, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                            Text(
                                "${item.category} · ${item.stock - qty} ${item.unit} left",
                                fontSize = 11.sp,
                                color = MutedInk
                            )
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(
                                PosLogic.formatKES(item.priceKES),
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp
                            )
                            if (qty > 0) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    TextButton(onClick = { viewModel.updateCartQty(item.id, -1) }) { Text("-") }
                                    Text("x$qty", fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                                    TextButton(onClick = { viewModel.updateCartQty(item.id, 1) }) { Text("+") }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Bottom Ticket Summary & Checkout Bar
        Surface(
            color = Color.White,
            shadowElevation = 4.dp,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(
                        "$activeTable · ${totals.itemCount} items · Tax: KES 0 (No Tax)",
                        fontSize = 12.sp,
                        color = MutedInk
                    )
                    Text(
                        PosLogic.formatKES(totals.totalKES),
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(
                        onClick = { viewModel.holdCurrentTab() },
                        enabled = cart.isNotEmpty(),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Hold Tab", fontSize = 12.sp)
                    }
                    Button(
                        onClick = { showCheckout = true },
                        enabled = cart.isNotEmpty(),
                        colors = ButtonDefaults.buttonColors(containerColor = SenaOrange),
                        modifier = Modifier.weight(2f)
                    ) {
                        Text("Settle (M-Pesa / Cash)", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    }
                }
            }
        }
    }

    if (showCheckout) {
        CheckoutDialog(
            tableName = activeTable,
            totalKES = totals.totalKES,
            facility = facility,
            onDismiss = { showCheckout = false },
            onConfirm = { method, code, phone, cash ->
                val res = viewModel.completeOrder(method, code, phone, cash)
                res.onSuccess { tx ->
                    showCheckout = false
                    receiptTx = tx
                }
                res.exceptionOrNull()?.message
            }
        )
    }

    if (receiptTx != null) {
        ReceiptDialog(
            tx = receiptTx!!,
            facility = facility,
            onDismiss = { receiptTx = null }
        )
    }
}

@Composable
private fun CheckoutDialog(
    tableName: String,
    totalKES: Int,
    facility: FacilityEntity,
    onDismiss: () -> Unit,
    onConfirm: (PaymentMethod, String, String, Int) -> String?
) {
    var method by remember { mutableStateOf(PaymentMethod.MPESA) }
    var mpesaCode by remember { mutableStateOf("") }
    var mpesaPhone by remember { mutableStateOf("") }
    var cashStr by remember { mutableStateOf(totalKES.toString()) }
    var err by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Settle $tableName · ${PosLogic.formatKES(totalKES)}", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("M-Pesa and Cash only · KES · Tax: KES 0 (No Tax Billed)", fontSize = 11.sp, color = MutedInk)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(
                        onClick = { method = PaymentMethod.MPESA; err = null },
                        border = BorderStroke(1.5.dp, if (method == PaymentMethod.MPESA) MpesaGreen else SenaBorder),
                        modifier = Modifier.weight(1f)
                    ) { Text("M-Pesa", color = if (method == PaymentMethod.MPESA) MpesaGreen else MutedInk) }

                    OutlinedButton(
                        onClick = { method = PaymentMethod.CASH; err = null },
                        border = BorderStroke(1.5.dp, if (method == PaymentMethod.CASH) SenaOrange else SenaBorder),
                        modifier = Modifier.weight(1f)
                    ) { Text("Cash", color = if (method == PaymentMethod.CASH) SenaOrange else MutedInk) }
                }

                if (method == PaymentMethod.MPESA) {
                    Text(
                        "Till: ${facility.mpesaTillNumber} (${facility.mpesaBusinessName})",
                        fontSize = 12.sp,
                        fontFamily = FontFamily.Monospace
                    )
                    OutlinedTextField(
                        value = mpesaCode,
                        onValueChange = { mpesaCode = it.uppercase(Locale.US); err = null },
                        label = { Text("M-Pesa Confirmation Code") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = mpesaPhone,
                        onValueChange = { mpesaPhone = it; err = null },
                        label = { Text("Customer Phone (Optional)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                } else {
                    OutlinedTextField(
                        value = cashStr,
                        onValueChange = { cashStr = it.filter(Char::isDigit); err = null },
                        label = { Text("Cash Tendered (KES)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    val tendered = cashStr.toIntOrNull() ?: 0
                    val changeText = if (tendered >= totalKES) {
                        "Change Due: ${PosLogic.formatKES(tendered - totalKES)}"
                    } else {
                        "Short by ${PosLogic.formatKES(totalKES - tendered)}"
                    }
                    Text(changeText, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                }

                if (err != null) {
                    Text(err!!, color = Color(0xFFB91C1C), fontSize = 12.sp)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    err = onConfirm(method, mpesaCode, mpesaPhone, cashStr.toIntOrNull() ?: 0)
                },
                colors = ButtonDefaults.buttonColors(containerColor = if (method == PaymentMethod.MPESA) MpesaGreen else SenaOrange)
            ) {
                Text("Complete Sale")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@Composable
private fun ReceiptDialog(tx: TransactionEntity, facility: FacilityEntity, onDismiss: () -> Unit) {
    val fmt = remember { SimpleDateFormat("dd MMM yyyy HH:mm", Locale.US) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Receipt ${tx.receiptNo}", fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(facility.name, fontWeight = FontWeight.Bold)
                Text("${facility.address} · ${facility.telephone}", fontSize = 11.sp, color = MutedInk)
                HorizontalDivider()
                Text("Table: ${tx.tableName} · Staff: ${tx.waiterName}", fontSize = 12.sp)
                Text("Time: ${fmt.format(Date(tx.createdAtEpochMs))}", fontSize = 11.sp, color = MutedInk)
                Text("Items: ${tx.itemsSummary}", fontSize = 12.sp)
                HorizontalDivider()
                Text("Subtotal: ${PosLogic.formatKES(tx.subtotalKES)}", fontFamily = FontFamily.Monospace, fontSize = 12.sp)
                Text("Tax (No Taxes Billed): KES 0", fontFamily = FontFamily.Monospace, fontSize = 12.sp)
                Text("TOTAL: ${PosLogic.formatKES(tx.totalKES)}", fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                Text(
                    if (tx.method() == PaymentMethod.MPESA) "M-Pesa Ref: ${tx.mpesaCode}"
                    else "Cash: ${PosLogic.formatKES(tx.cashTenderedKES)} · Change: ${PosLogic.formatKES(tx.cashChangeKES)}",
                    fontSize = 12.sp
                )
                HorizontalDivider()
                Text("Made by Poughkeepsie Limited", fontSize = 11.sp, color = MutedInk)
            }
        },
        confirmButton = { Button(onClick = onDismiss) { Text("Done") } }
    )
}

@Composable
private fun OrdersSection(viewModel: PosViewModel, currentUser: StaffEntity) {
    val txs by viewModel.transactions.collectAsState()
    val perms = PosLogic.permissionsFor(currentUser.userRole())
    val visible = if (perms.canViewAllOrders) txs else txs.filter { it.waiterId == currentUser.id }
    var voidTarget by remember { mutableStateOf<TransactionEntity?>(null) }
    var voidReason by remember { mutableStateOf("") }

    LazyColumn(
        contentPadding = PaddingValues(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        items(visible, key = { it.id }) { tx ->
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.dp, SenaBorder)
            ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${tx.receiptNo} · ${tx.tableName}", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        Text(
                            PosLogic.formatKES(tx.totalKES),
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Text("${tx.method().label} ${tx.mpesaCode} · ${tx.waiterName}", fontSize = 12.sp, color = MutedInk)
                    Text(tx.itemsSummary, fontSize = 12.sp)
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            "${tx.status} · ${if (tx.syncedToSheet) "Synced" else "Offline Queue"}",
                            fontSize = 11.sp,
                            color = if (tx.status == "VOIDED") Color(0xFFB91C1C) else MpesaGreen
                        )
                        if (perms.canVoidTransactions && tx.status == "COMPLETED") {
                            TextButton(onClick = { voidTarget = tx; voidReason = "" }) {
                                Text("Void", color = Color(0xFFB91C1C), fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
        }
    }

    if (voidTarget != null) {
        AlertDialog(
            onDismissRequest = { voidTarget = null },
            title = { Text("Void ${voidTarget!!.receiptNo}") },
            text = {
                OutlinedTextField(
                    value = voidReason,
                    onValueChange = { voidReason = it },
                    label = { Text("Audit Reason (Required)") },
                    singleLine = true
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.voidTransaction(voidTarget!!, voidReason)
                        voidTarget = null
                    },
                    enabled = voidReason.trim().length >= 3
                ) { Text("Confirm Void") }
            },
            dismissButton = { TextButton(onClick = { voidTarget = null }) { Text("Cancel") } }
        )
    }
}

@Composable
private fun InventorySection(viewModel: PosViewModel, currentUser: StaffEntity) {
    val menu by viewModel.menuItems.collectAsState()
    val perms = PosLogic.permissionsFor(currentUser.userRole())
    var showAdd by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var price by remember { mutableStateOf("300") }
    var stock by remember { mutableStateOf("24") }

    Column(modifier = Modifier.fillMaxSize()) {
        if (perms.canEditMenuAndPrices) {
            Row(modifier = Modifier.fillMaxWidth().padding(12.dp), horizontalArrangement = Arrangement.End) {
                Button(onClick = { showAdd = true }, colors = ButtonDefaults.buttonColors(containerColor = SenaOrange)) {
                    Text("+ Add Bar Item")
                }
            }
        }
        LazyColumn(contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(menu, key = { it.id }) { item ->
                Card(colors = CardDefaults.cardColors(containerColor = Color.White), border = BorderStroke(1.dp, SenaBorder)) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.name, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                            Text("${item.category} · ${PosLogic.formatKES(item.priceKES)}", fontSize = 12.sp, color = MutedInk)
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("${item.stock} ${item.unit}", fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                            OutlinedButton(onClick = { viewModel.restockItem(item, 12) }) { Text("+12", fontSize = 12.sp) }
                        }
                    }
                }
            }
        }
    }

    if (showAdd) {
        AlertDialog(
            onDismissRequest = { showAdd = false },
            title = { Text("Add Bar Menu Item") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Item Name") })
                    OutlinedTextField(
                        value = price,
                        onValueChange = { price = it.filter(Char::isDigit) },
                        label = { Text("Price (KES · Tax-free)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                    )
                    OutlinedTextField(
                        value = stock,
                        onValueChange = { stock = it.filter(Char::isDigit) },
                        label = { Text("Opening Stock") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    viewModel.saveMenuItem(name, "Local Beers", price.toIntOrNull() ?: 300, stock.toIntOrNull() ?: 24, "bottle")
                    name = ""; showAdd = false
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { showAdd = false }) { Text("Cancel") } }
        )
    }
}

@Composable
private fun AnalyticsSection(viewModel: PosViewModel, currentUser: StaffEntity) {
    val context = LocalContext.current
    val facility by viewModel.facility.collectAsState()
    val txs by viewModel.transactions.collectAsState()
    val summary = PosLogic.computeAnalytics(txs)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Sales Analytics & Reports (KES · Tax: KES 0)", fontWeight = FontWeight.Bold, fontSize = 17.sp)

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = { ReportExportManager.exportAndSharePdf(context, facility, txs, currentUser.name) },
                colors = ButtonDefaults.buttonColors(containerColor = SenaCharcoal),
                modifier = Modifier.weight(1f)
            ) { Text("Export PDF", fontSize = 12.sp) }

            Button(
                onClick = { ReportExportManager.exportAndShareExcelCsv(context, facility, txs) },
                colors = ButtonDefaults.buttonColors(containerColor = MpesaGreen),
                modifier = Modifier.weight(1f)
            ) { Text("Export Excel", fontSize = 12.sp) }
        }

        MetricCard("Total Revenue (No Tax Billed)", PosLogic.formatKES(summary.totalRevenueKES), "${summary.completedCount} orders · Avg ${PosLogic.formatKES(summary.averageTicketKES)}")
        MetricCard("M-Pesa Collections", PosLogic.formatKES(summary.mpesaRevenueKES), "${summary.mpesaSharePct}% of total revenue")
        MetricCard("Cash Collections (KES)", PosLogic.formatKES(summary.cashRevenueKES), "${summary.cashSharePct}% of total revenue")
        // Visual Payment Split Bar (M-Pesa vs Cash only)
        Card(
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, SenaBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Payment Channel Split (M-Pesa vs Cash)", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(14.dp)
                        .clip(RoundedCornerShape(7.dp))
                        .background(Color(0xFFF3F0EB))
                ) {
                    if (summary.mpesaSharePct > 0) {
                        Box(
                            modifier = Modifier
                                .weight(summary.mpesaSharePct.toFloat())
                                .fillMaxSize()
                                .background(MpesaGreen)
                        )
                    }
                    if (summary.cashSharePct > 0) {
                        Box(
                            modifier = Modifier
                                .weight(summary.cashSharePct.toFloat())
                                .fillMaxSize()
                                .background(SenaOrange)
                        )
                    }
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("M-Pesa: ${summary.mpesaSharePct}%", fontSize = 12.sp, color = MpesaGreen, fontWeight = FontWeight.Medium)
                    Text("Cash: ${summary.cashSharePct}%", fontSize = 12.sp, color = SenaOrange, fontWeight = FontWeight.Medium)
                }
            }
        }
        MetricCard("Units Sold & Voids", "${summary.totalUnitsSold} units", "${summary.voidedCount} voided orders excluded from net revenue")
    }
}

@Composable
private fun MetricCard(title: String, value: String, subtitle: String) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, SenaBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Text(title, fontSize = 12.sp, color = MutedInk)
            Text(value, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, fontSize = 22.sp)
            Text(subtitle, fontSize = 11.sp, color = MutedInk)
        }
    }
}

@Composable
private fun SyncSection(
    viewModel: PosViewModel,
    onLaunchGoogleSignIn: () -> Unit,
    onSignOutGoogle: () -> Unit
) {
    val facility by viewModel.facility.collectAsState()
    val txs by viewModel.transactions.collectAsState()
    val mode by viewModel.mode.collectAsState()
    val networkOnline by viewModel.isNetworkAvailable.collectAsState()
    val googleEmail by viewModel.googleAccountEmail.collectAsState()
    val isSyncing by viewModel.isSyncing.collectAsState()
    var confirmSync by remember { mutableStateOf(false) }
    var shareEmails by remember { mutableStateOf(true) }
    var sheetLinkInput by remember(facility.spreadsheetId) { mutableStateOf(facility.spreadsheetId) }

    val queued = txs.count { !it.syncedToSheet }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Card(colors = CardDefaults.cardColors(containerColor = Color.White), border = BorderStroke(1.dp, SenaBorder)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Google Drive & Sheets Sync (Direct OAuth · No Firebase)", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Text(
                    "Mode: ${mode.label} · Device Network: ${if (networkOnline) "Connected" else "Offline"} · $queued queued",
                    fontSize = 12.sp,
                    fontFamily = FontFamily.Monospace
                )
                Text("Assigned Emails: ${facility.assignedEmailsCsv.ifBlank { "None" }}", fontSize = 12.sp, color = MutedInk)
                if (facility.spreadsheetId.isNotBlank()) {
                    Text("Target Sheet ID: ${facility.spreadsheetId}", fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = MpesaGreen)
                }

                HorizontalDivider()

                OutlinedTextField(
                    value = sheetLinkInput,
                    onValueChange = { sheetLinkInput = it },
                    label = { Text("Optional: Link Existing Google Sheet URL or ID") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedButton(
                    onClick = { viewModel.linkExistingSpreadsheet(sheetLinkInput) },
                    enabled = sheetLinkInput.isNotBlank()
                ) {
                    Text("Link Target Sheet", fontSize = 12.sp)
                }

                HorizontalDivider()

                if (googleEmail == null) {
                    Text(
                        "Connect your Google account directly via Google Identity OAuth (no Firebase) to create or update the Sena-Bar POS V1.1 Google Sheet and share with assigned emails.",
                        fontSize = 12.sp,
                        color = MutedInk
                    )
                    Button(
                        onClick = onLaunchGoogleSignIn,
                        enabled = networkOnline,
                        colors = ButtonDefaults.buttonColors(containerColor = SenaCharcoal)
                    ) {
                        Text(if (networkOnline) "Sign in with Google" else "Reconnect Internet to Sign In")
                    }
                } else {
                    Text("Connected: $googleEmail", color = MpesaGreen, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { confirmSync = true },
                            enabled = mode == AppMode.ONLINE && networkOnline && !isSyncing,
                            colors = ButtonDefaults.buttonColors(containerColor = SenaOrange)
                        ) {
                            Text(if (isSyncing) "Syncing..." else "Sync to Google Sheets")
                        }
                        OutlinedButton(onClick = onSignOutGoogle) { Text("Disconnect") }
                    }
                }
            }
        }
    }

    if (confirmSync) {
        AlertDialog(
            onDismissRequest = { confirmSync = false },
            title = { Text("Confirm Google Sheets Update") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "This will write ${txs.size} transactions (KES, Tax KES 0) and bar inventory to Google Sheets.",
                        fontSize = 13.sp
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(checked = shareEmails, onCheckedChange = { shareEmails = it })
                        Text("Share with ${facility.assignedEmailsCsv}", fontSize = 12.sp)
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    confirmSync = false
                    viewModel.syncToGoogleDriveSheets(shareEmails)
                }) { Text("Confirm & Sync") }
            },
            dismissButton = { TextButton(onClick = { confirmSync = false }) { Text("Cancel") } }
        )
    }
}

@Composable
private fun SetupSection(viewModel: PosViewModel) {
    val facility by viewModel.facility.collectAsState()
    val staff by viewModel.staffList.collectAsState()

    var name by remember(facility) { mutableStateOf(facility.name) }
    var tel by remember(facility) { mutableStateOf(facility.telephone) }
    var addr by remember(facility) { mutableStateOf(facility.address) }
    var till by remember(facility) { mutableStateOf(facility.mpesaTillNumber) }
    var emails by remember(facility) { mutableStateOf(facility.assignedEmailsCsv) }

    var newStaffName by remember { mutableStateOf("") }
    var newStaffPin by remember { mutableStateOf("") }
    var newStaffRole by remember { mutableStateOf(UserRole.WAITER) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Card(colors = CardDefaults.cardColors(containerColor = Color.White), border = BorderStroke(1.dp, SenaBorder)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Facility Header Setup Window", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Facility Name") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = tel, onValueChange = { tel = it }, label = { Text("Facility Telephone") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = addr, onValueChange = { addr = it }, label = { Text("Facility Address") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = till, onValueChange = { till = it }, label = { Text("M-Pesa Till Number") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = emails, onValueChange = { emails = it }, label = { Text("Assigned Google Drive Emails (comma separated)") }, modifier = Modifier.fillMaxWidth())
                Button(
                    onClick = {
                        viewModel.saveFacility(
                            facility.copy(
                                name = name.trim().ifBlank { facility.name },
                                telephone = tel.trim().ifBlank { facility.telephone },
                                address = addr.trim().ifBlank { facility.address },
                                mpesaTillNumber = till.trim().ifBlank { facility.mpesaTillNumber },
                                assignedEmailsCsv = emails.trim()
                            )
                        )
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = SenaOrange),
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Save Facility Header & Sync Emails") }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = Color.White), border = BorderStroke(1.dp, SenaBorder)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("RBAC Staff & PIN Accounts (${staff.size})", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                OutlinedTextField(value = newStaffName, onValueChange = { newStaffName = it }, label = { Text("Staff Name") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(
                    value = newStaffPin,
                    onValueChange = { newStaffPin = it.filter(Char::isDigit).take(4) },
                    label = { Text("4-Digit PIN") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    UserRole.entries.forEach { role ->
                        OutlinedButton(
                            onClick = { newStaffRole = role },
                            border = BorderStroke(1.5.dp, if (newStaffRole == role) SenaOrange else SenaBorder)
                        ) { Text(role.label, fontSize = 11.sp) }
                    }
                }
                Button(
                    onClick = {
                        viewModel.addStaffMember(newStaffName, newStaffRole.name, newStaffPin, "")
                        newStaffName = ""; newStaffPin = ""
                    },
                    enabled = newStaffName.isNotBlank() && newStaffPin.length == 4
                ) { Text("Add Staff Member") }
            }
        }
    }
}

@Composable
private fun ModeToggleRow(mode: AppMode, onModeChange: (AppMode) -> Unit) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(8.dp))
            .background(Color(0xFFF3F0EB))
            .padding(2.dp),
        horizontalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        AppMode.entries.forEach { entry ->
            val selected = entry == mode
            Surface(
                shape = RoundedCornerShape(6.dp),
                color = if (selected) Color.White else Color.Transparent,
                modifier = Modifier.clickable { onModeChange(entry) }
            ) {
                Text(
                    text = entry.label,
                    fontSize = 11.sp,
                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
                    color = if (selected && entry == AppMode.ONLINE) MpesaGreen else Color(0xFF181614),
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                )
            }
        }
    }
}

@Composable
private fun PoughkeepsieFooter() {
    Surface(color = Color.White, border = BorderStroke(0.5.dp, SenaBorder), modifier = Modifier.fillMaxWidth()) {
        Text(
            text = "Made by Poughkeepsie Limited",
            fontSize = 11.sp,
            color = MutedInk,
            modifier = Modifier.padding(vertical = 10.dp, horizontal = 16.dp)
        )
    }
}
