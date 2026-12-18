package com.poughkeepsie.senabarpos.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Dao
interface PosDao {
    @Query("SELECT * FROM facility_config WHERE id = 1")
    fun observeFacility(): Flow<FacilityEntity?>

    @Query("SELECT * FROM facility_config WHERE id = 1")
    suspend fun getFacilityOnce(): FacilityEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveFacility(config: FacilityEntity)

    @Query("SELECT * FROM staff_members ORDER BY role ASC, name ASC")
    fun observeStaff(): Flow<List<StaffEntity>>

    @Query("SELECT COUNT(*) FROM staff_members")
    suspend fun countStaff(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertStaff(staff: StaffEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertStaffAll(staff: List<StaffEntity>)

    @Query("SELECT * FROM menu_items WHERE active = 1 ORDER BY category ASC, name ASC")
    fun observeMenu(): Flow<List<MenuItemEntity>>

    @Query("SELECT COUNT(*) FROM menu_items")
    suspend fun countMenu(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMenuItem(item: MenuItemEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMenuAll(items: List<MenuItemEntity>)

    @Query("DELETE FROM menu_items WHERE id = :id")
    suspend fun deleteMenuItem(id: String)

    @Query("SELECT * FROM transactions ORDER BY createdAtEpochMs DESC")
    fun observeTransactions(): Flow<List<TransactionEntity>>

    @Query("SELECT COUNT(*) FROM transactions")
    suspend fun countTransactions(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTransaction(tx: TransactionEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTransactionsAll(txs: List<TransactionEntity>)

    @Query("UPDATE transactions SET syncedToSheet = 1")
    suspend fun markAllTransactionsSynced()
}

@Database(
    entities = [
        FacilityEntity::class,
        StaffEntity::class,
        MenuItemEntity::class,
        TransactionEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class PosDatabase : RoomDatabase() {
    abstract fun posDao(): PosDao

    companion object {
        @Volatile
        private var INSTANCE: PosDatabase? = null

        fun getInstance(context: Context): PosDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    PosDatabase::class.java,
                    "sena_bar_pos_offline.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}

object KenyanBarSeedData {
    val barTables = listOf(
        "Counter", "Table 1", "Table 2", "Table 3", "Table 4",
        "Table 5", "Table 6", "Terrace 1", "Terrace 2", "VIP Lounge"
    )

    val categories = listOf(
        "All",
        "Local Beers",
        "Spirits & Tots",
        "Wines & Ciders",
        "Soft Drinks & Mixers",
        "Nyama Choma & Bites"
    )

    fun defaultStaff(): List<StaffEntity> = listOf(
        StaffEntity("staff-admin-1", "David Otieno", UserRole.ADMIN.name, "1111", "+254 722 100 111", true),
        StaffEntity("staff-sup-1", "Grace Wanjiku", UserRole.SUPERVISOR.name, "2222", "+254 722 200 222", true),
        StaffEntity("staff-waiter-1", "Brian Kamau", UserRole.WAITER.name, "3333", "+254 722 300 333", true),
        StaffEntity("staff-waiter-2", "Amina Hassan", UserRole.WAITER.name, "4444", "+254 722 400 444", true)
    )

    fun defaultMenu(): List<MenuItemEntity> = listOf(
        MenuItemEntity("item-tusker-500", "Tusker Lager (500ml)", "Local Beers", 300, 96, "bottle"),
        MenuItemEntity("item-tusker-lite", "Tusker Lite (330ml)", "Local Beers", 320, 72, "bottle"),
        MenuItemEntity("item-tusker-malt", "Tusker Malt (330ml)", "Local Beers", 320, 60, "bottle"),
        MenuItemEntity("item-whitecap", "White Cap Lager (500ml)", "Local Beers", 300, 84, "bottle"),
        MenuItemEntity("item-balozi", "Balozi Lager (500ml)", "Local Beers", 280, 64, "bottle"),
        MenuItemEntity("item-pilsner", "Pilsner Lager (500ml)", "Local Beers", 280, 58, "bottle"),
        MenuItemEntity("item-guinness", "Guinness Kubwa (500ml)", "Local Beers", 350, 48, "bottle"),
        MenuItemEntity("item-snapp", "Snapp Apple (300ml)", "Local Beers", 300, 42, "bottle"),
        MenuItemEntity("item-kc-750", "Kenya Cane (750ml)", "Spirits & Tots", 1400, 24, "bottle"),
        MenuItemEntity("item-kc-250", "Kenya Cane (250ml)", "Spirits & Tots", 500, 36, "bottle"),
        MenuItemEntity("item-chrome-250", "Chrome Vodka (250ml)", "Spirits & Tots", 400, 40, "bottle"),
        MenuItemEntity("item-gilbeys-750", "Gilbey's Gin (750ml)", "Spirits & Tots", 2200, 18, "bottle"),
        MenuItemEntity("item-jameson-750", "Jameson Whiskey (750ml)", "Spirits & Tots", 4200, 14, "bottle"),
        MenuItemEntity("item-jameson-tot", "Jameson Tot (30ml)", "Spirits & Tots", 300, 90, "tot"),
        MenuItemEntity("item-jw-red", "Johnnie Walker Red (750ml)", "Spirits & Tots", 3200, 15, "bottle"),
        MenuItemEntity("item-four-cousins", "Four Cousins Sweet Red (750ml)", "Wines & Ciders", 1800, 20, "bottle"),
        MenuItemEntity("item-savanna", "Savanna Dry Cider (330ml)", "Wines & Ciders", 380, 54, "bottle"),
        MenuItemEntity("item-soda", "Soda Assorted (300ml)", "Soft Drinks & Mixers", 100, 120, "bottle"),
        MenuItemEntity("item-water", "Keringet Water (500ml)", "Soft Drinks & Mixers", 100, 110, "bottle"),
        MenuItemEntity("item-redbull", "Red Bull Energy (250ml)", "Soft Drinks & Mixers", 350, 48, "can"),
        MenuItemEntity("item-dawa", "Fresh Dawa (Honey & Ginger)", "Soft Drinks & Mixers", 250, 50, "glass"),
        MenuItemEntity("item-mbuzi-half", "Mbuzi Choma (1/2 Kg)", "Nyama Choma & Bites", 850, 25, "portion"),
        MenuItemEntity("item-mbuzi-full", "Mbuzi Choma (1 Kg)", "Nyama Choma & Bites", 1600, 18, "portion"),
        MenuItemEntity("item-beef-ugali", "Wet Fry Beef & Ugali", "Nyama Choma & Bites", 550, 30, "plate"),
        MenuItemEntity("item-kuku-half", "Kuku Kienyeji (1/2)", "Nyama Choma & Bites", 900, 15, "portion"),
        MenuItemEntity("item-chips-masala", "Chips Masala", "Nyama Choma & Bites", 350, 45, "plate"),
        MenuItemEntity("item-mutura", "Mutura Platter", "Nyama Choma & Bites", 300, 35, "platter")
    )

    fun seedTransactions(nowMs: Long = System.currentTimeMillis()): List<TransactionEntity> = listOf(
        TransactionEntity(
            id = "tx-seed-1",
            receiptNo = "SNB-1001",
            tableName = "Table 2",
            itemsSummary = "4x Tusker Lager (500ml); 1x Mbuzi Choma (1/2 Kg)",
            totalUnits = 5,
            subtotalKES = 2050,
            taxKES = 0,
            totalKES = 2050,
            paymentMethod = PaymentMethod.MPESA.name,
            mpesaCode = "TL48KM92PQ",
            mpesaPhone = "0722891042",
            waiterId = "staff-waiter-1",
            waiterName = "Brian Kamau",
            waiterRole = UserRole.WAITER.name,
            createdAtEpochMs = nowMs - 3 * 3600_000L,
            status = "COMPLETED",
            syncedToSheet = false,
            recordedInMode = AppMode.OFFLINE.name
        ),
        TransactionEntity(
            id = "tx-seed-2",
            receiptNo = "SNB-1002",
            tableName = "Counter",
            itemsSummary = "1x Kenya Cane (250ml); 2x Soda Assorted (300ml)",
            totalUnits = 3,
            subtotalKES = 700,
            taxKES = 0,
            totalKES = 700,
            paymentMethod = PaymentMethod.CASH.name,
            cashTenderedKES = 1000,
            cashChangeKES = 300,
            waiterId = "staff-waiter-2",
            waiterName = "Amina Hassan",
            waiterRole = UserRole.WAITER.name,
            createdAtEpochMs = nowMs - 2 * 3600_000L,
            status = "COMPLETED",
            syncedToSheet = false,
            recordedInMode = AppMode.OFFLINE.name
        ),
        TransactionEntity(
            id = "tx-seed-3",
            receiptNo = "SNB-1003",
            tableName = "VIP Lounge",
            itemsSummary = "1x Jameson Whiskey (750ml); 2x Red Bull Energy (250ml); 1x Mbuzi Choma (1 Kg)",
            totalUnits = 4,
            subtotalKES = 6500,
            taxKES = 0,
            totalKES = 6500,
            paymentMethod = PaymentMethod.MPESA.name,
            mpesaCode = "TL49RT71VX",
            mpesaPhone = "0711340928",
            waiterId = "staff-waiter-2",
            waiterName = "Amina Hassan",
            waiterRole = UserRole.WAITER.name,
            createdAtEpochMs = nowMs - 1 * 3600_000L,
            status = "COMPLETED",
            syncedToSheet = false,
            recordedInMode = AppMode.OFFLINE.name
        )
    )
}
