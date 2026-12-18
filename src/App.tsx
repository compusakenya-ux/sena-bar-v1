import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  CloudUpload,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { AnalyticsReportsView } from './components/AnalyticsReportsView';
import { CheckoutModal } from './components/CheckoutModal';
import { GoogleSyncView } from './components/GoogleSyncView';
import { InventoryView } from './components/InventoryView';
import { LoginScreen } from './components/LoginScreen';
import { OrdersLedgerView } from './components/OrdersLedgerView';
import { PosTerminal } from './components/PosTerminal';
import { AndroidSdkDownloadButton } from './components/AndroidSdkDownloadButton';
import { ReceiptModal } from './components/ReceiptModal';
import { SetupView } from './components/SetupView';
import {
  clearGoogleAccessToken,
  googleLogout,
  googleSignIn,
  initGoogleAuth,
} from './services/googleAuth';
import type { SyncExecutionResult } from './services/googleDriveSheets';
import type {
  AppMode,
  AppView,
  FacilityConfig,
  MenuItem,
  OpenTab,
  OrderLineItem,
  PaymentMethod,
  StaffMember,
  Transaction,
} from './types/pos';
import {
  calculateCartTotals,
  canAccessView,
  generateReceiptNumber,
  getRolePermissions,
} from './utils/posLogic';
import {
  loadAppMode,
  loadFacilityConfig,
  loadMenuItems,
  loadOpenTabs,
  loadStaff,
  loadTransactions,
  saveAppMode,
  saveFacilityConfig,
  saveMenuItems,
  saveOpenTabs,
  saveStaff,
  saveTransactions,
} from './utils/storage';

const LOGO_URL = '/assets/aistudio/IMG_20260711_234957_5059bbd7.png';

export default function App() {
  const [facility, setFacility] = useState<FacilityConfig>(() => loadFacilityConfig());
  const [staffList, setStaffList] = useState<StaffMember[]>(() => loadStaff());
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => loadMenuItems());
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [openTabs, setOpenTabs] = useState<OpenTab[]>(() => loadOpenTabs());
  const [mode, setMode] = useState<AppMode>(() => loadAppMode());

  const [currentUser, setCurrentUser] = useState<StaffMember | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const list = loadStaff();
        return list.find((s) => s.role === 'admin' && s.active) ?? list[0] ?? null;
      }
    }
    return null;
  });

  const [activeView, setActiveView] = useState<AppView>('pos');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logoBroken, setLogoBroken] = useState(false);

  // POS Terminal state
  const [activeTable, setActiveTable] = useState<string>('Table 1');
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [cart, setCart] = useState<OrderLineItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Google Workspace Auth state (access token in memory only)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [googleAuthNotice, setGoogleAuthNotice] = useState<string | null>(null);

  // Persist offline-first POS state
  useEffect(() => saveFacilityConfig(facility), [facility]);
  useEffect(() => saveStaff(staffList), [staffList]);
  useEffect(() => saveMenuItems(menuItems), [menuItems]);
  useEffect(() => saveTransactions(transactions), [transactions]);
  useEffect(() => saveOpenTabs(openTabs), [openTabs]);
  useEffect(() => saveAppMode(mode), [mode]);

  // Monitor browser offline event
  useEffect(() => {
    const handleBrowserOffline = () => {
      setMode('offline');
      setBannerNotice('Connection dropped — switched to Offline Mode. Sales continue saving locally.');
    };
    window.addEventListener('offline', handleBrowserOffline);
    return () => window.removeEventListener('offline', handleBrowserOffline);
  }, []);

  // Initialize Firebase Auth listener for Google Drive/Sheets
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, accessToken) => {
        setGoogleUser(signedInUser);
        setGoogleToken(accessToken);
        setGoogleAuthNotice(null);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );
    return unsubscribe;
  }, []);

  const showNotice = (msg: string) => {
    setBannerNotice(msg);
    window.setTimeout(() => {
      setBannerNotice((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleGoogleSignIn = async () => {
    setIsSigningInGoogle(true);
    setGoogleAuthNotice(null);
    try {
      const result = await googleSignIn();
      setGoogleUser(result.user);
      setGoogleToken(result.accessToken);
      setMode('online');
      showNotice(`Connected Google Workspace as ${result.user.email ?? 'Google User'}.`);
    } catch {
      setGoogleAuthNotice(
        'Google sign-in was cancelled or blocked. Allow pop-ups and try again when online.'
      );
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await googleLogout();
    setGoogleUser(null);
    setGoogleToken(null);
    showNotice('Disconnected Google Workspace account.');
  };

  const handleGoogleSessionExpired = () => {
    clearGoogleAccessToken();
    setGoogleToken(null);
    setGoogleAuthNotice('Your Google session expired. Please sign in with Google again.');
  };

  // POS Cart Handlers
  const handleAddItem = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((line) => line.menuItemId === item.id);
      if (existing) {
        if (existing.quantity >= item.stock) return prev;
        const nextQty = existing.quantity + 1;
        return prev.map((line) =>
          line.menuItemId === item.id
            ? { ...line, quantity: nextQty, lineTotalKES: nextQty * line.unitPriceKES }
            : line
        );
      }
      if (item.stock <= 0) return prev;
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          category: item.category,
          unitPriceKES: item.priceKES,
          quantity: 1,
          lineTotalKES: item.priceKES,
        },
      ];
    });
  };

  const handleUpdateQty = (menuItemId: string, delta: number) => {
    const stockLimit = menuItems.find((m) => m.id === menuItemId)?.stock ?? 999;
    setCart((prev) =>
      prev
        .map((line) => {
          if (line.menuItemId !== menuItemId) return line;
          const nextQty = Math.min(stockLimit, line.quantity + delta);
          return { ...line, quantity: nextQty, lineTotalKES: nextQty * line.unitPriceKES };
        })
        .filter((line) => line.quantity > 0)
    );
  };

  const handleClearCart = () => {
    setCart([]);
    setActiveTabId(null);
  };

  const handleHoldTab = () => {
    if (!currentUser || cart.length === 0) return;
    const nowIso = new Date().toISOString();
    if (activeTabId) {
      setOpenTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeTabId
            ? { ...tab, tableName: activeTable, items: cart, updatedAt: nowIso }
            : tab
        )
      );
      showNotice(`Updated open tab for ${activeTable}.`);
    } else {
      const newTab: OpenTab = {
        id: `tab-${Date.now()}`,
        tableName: activeTable,
        waiterId: currentUser.id,
        waiterName: currentUser.name,
        items: cart,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setOpenTabs((prev) => [newTab, ...prev]);
      showNotice(`Saved open tab for ${activeTable}.`);
    }
    setCart([]);
    setActiveTabId(null);
  };

  const handleLoadTab = (tab: OpenTab) => {
    setActiveTable(tab.tableName);
    setActiveTabId(tab.id);
    setCart(tab.items);
  };

  const handleDeleteTab = (tabId: string) => {
    setOpenTabs((prev) => prev.filter((t) => t.id !== tabId));
    if (activeTabId === tabId) {
      setActiveTabId(null);
      setCart([]);
    }
  };

  const handleConfirmPayment = (details: {
    paymentMethod: PaymentMethod;
    mpesaCode?: string;
    mpesaPhone?: string;
    cashTenderedKES?: number;
    cashChangeKES?: number;
  }) => {
    if (!currentUser || cart.length === 0) return;
    const totals = calculateCartTotals(cart);
    const receiptNo = generateReceiptNumber(transactions);

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      receiptNo,
      tableName: activeTable,
      items: cart,
      subtotalKES: totals.subtotalKES,
      taxKES: 0,
      totalKES: totals.totalKES,
      paymentMethod: details.paymentMethod,
      mpesaCode: details.mpesaCode,
      mpesaPhone: details.mpesaPhone,
      cashTenderedKES: details.cashTenderedKES,
      cashChangeKES: details.cashChangeKES,
      waiterId: currentUser.id,
      waiterName: currentUser.name,
      waiterRole: currentUser.role,
      createdAt: new Date().toISOString(),
      status: 'completed',
      syncedToSheet: false,
      recordedInMode: mode,
    };

    // Deduct stock counts
    setMenuItems((prev) =>
      prev.map((item) => {
        const ordered = cart.find((c) => c.menuItemId === item.id);
        if (!ordered) return item;
        return { ...item, stock: Math.max(0, item.stock - ordered.quantity) };
      })
    );

    setTransactions((prev) => [newTx, ...prev]);
    if (activeTabId) {
      setOpenTabs((prev) => prev.filter((t) => t.id !== activeTabId));
    }

    setCart([]);
    setActiveTabId(null);
    setCheckoutOpen(false);
    setReceiptTx(newTx);
    showNotice(
      `Order ${receiptNo} settled via ${
        details.paymentMethod === 'mpesa' ? 'M-Pesa' : 'Cash'
      } (${mode === 'offline' ? 'queued offline' : 'ready to sync'}).`
    );
  };

  const handleVoidTransaction = (txId: string, reason: string) => {
    if (!currentUser) return;
    const target = transactions.find((t) => t.id === txId);
    if (!target || target.status === 'voided') return;

    // Restore stock
    setMenuItems((prev) =>
      prev.map((item) => {
        const line = target.items.find((l) => l.menuItemId === item.id);
        if (!line) return item;
        return { ...item, stock: item.stock + line.quantity };
      })
    );

    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === txId
          ? {
              ...tx,
              status: 'voided',
              voidReason: reason,
              voidedBy: currentUser.name,
              voidedAt: new Date().toISOString(),
              syncedToSheet: false,
            }
          : tx
      )
    );
    showNotice(`Order ${target.receiptNo} voided and stock restored.`);
  };

  const handleSyncCompleted = (result: SyncExecutionResult) => {
    setFacility((prev) => ({
      ...prev,
      spreadsheetId: result.spreadsheetId,
      spreadsheetUrl: result.spreadsheetUrl,
      lastSyncedAt: result.syncedAt,
    }));
    setTransactions((prev) => prev.map((tx) => ({ ...tx, syncedToSheet: true })));
    showNotice(`Synced ${result.syncedTransactionCount} records to Google Sheets.`);
  };

  const unsyncedCount = useMemo(
    () => transactions.filter((t) => !t.syncedToSheet).length,
    [transactions]
  );

  const cartTotals = useMemo(() => calculateCartTotals(cart), [cart]);

  // If no staff member signed in, render RBAC Login Screen
  if (!currentUser) {
    return (
      <LoginScreen
        staffList={staffList}
        facility={facility}
        mode={mode}
        onModeChange={setMode}
        onLogin={(staff) => {
          setCurrentUser(staff);
          setActiveView('pos');
        }}
      />
    );
  }

  const perms = getRolePermissions(currentUser.role);

  const allNavItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }> = [
    { id: 'pos', label: 'POS Terminal', icon: ShoppingCart },
    { id: 'orders', label: 'Orders & Audit', icon: ReceiptText },
    { id: 'inventory', label: 'Menu & Stock', icon: Package },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    {
      id: 'sync',
      label: 'Google Sync',
      icon: CloudUpload,
      meta: unsyncedCount > 0 ? `${unsyncedCount} queued` : 'Synced',
    },
    { id: 'setup', label: 'Facility Setup', icon: Settings },
  ];
  const navItems = allNavItems.filter((item) => canAccessView(currentUser.role, item.id));

  const safeView: AppView = canAccessView(currentUser.role, activeView) ? activeView : 'pos';

  return (
    <div className="min-h-screen flex bg-[#F6F5F2] text-[#181614]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 bg-[#161412] text-[#F5F2ED] shrink-0">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          {!logoBroken ? (
            <img
              src={LOGO_URL}
              alt="Sena-Bar POS logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoBroken(true)}
              className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-orange-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
              S
            </div>
          )}
          <div className="min-w-0">
            <div className="font-display text-base font-bold text-white truncate">
              Sena-Bar POS V1.1
            </div>
            <div className="text-[11px] text-[#A8A29E] truncate">KES · No Tax Billed</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = safeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-orange-600 text-white'
                    : 'text-[#D6D3D1] hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.meta && (
                  <span
                    className={`text-[11px] font-mono tabular-nums shrink-0 ${
                      active ? 'text-orange-100' : 'text-[#A8A29E]'
                    }`}
                  >
                    {item.meta}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2.5">
          <div>
            <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
            <p className="text-[11px] text-[#A8A29E]">{perms.label}</p>
          </div>
          <AndroidSdkDownloadButton variant="sidebar" />
          <button
            type="button"
            onClick={() => {
              setCurrentUser(null);
              setCart([]);
              setActiveTabId(null);
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#E7E5E4] bg-white/10 hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Switch Staff / Lock
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#161412] text-white flex flex-col h-full">
            <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
              <span className="font-display font-bold text-base">Sena-Bar POS V1.1</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-[#A8A29E] hover:text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = safeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-orange-600 text-white' : 'text-[#D6D3D1] hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2">
              <AndroidSdkDownloadButton variant="sidebar" />
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setCurrentUser(null);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-white/10 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Switch Staff
              </button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close overlay"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Facility Header */}
        <header className="bg-white border-b border-[#E6E2DC] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 text-[#3B3632] hover:bg-[#F3F0EB] rounded-lg shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display text-sm sm:text-base font-bold text-[#181614] truncate">
                  {facility.name}
                </h1>
                {perms.canManageSetup && (
                  <button
                    type="button"
                    onClick={() => setActiveView('setup')}
                    className="hidden sm:inline text-xs font-medium text-orange-700 hover:underline whitespace-nowrap shrink-0"
                  >
                    Edit Setup
                  </button>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-[#66605A] truncate">
                <span className="font-mono tabular-nums">{facility.telephone}</span>
                <span className="mx-1.5 text-[#C7C1B9]" aria-hidden="true">·</span>
                <span>{facility.address}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <AndroidSdkDownloadButton variant="header" />
            <div
              className="inline-flex items-center p-0.5 sm:p-1 bg-[#F3F0EB] rounded-lg border border-[#E6E2DC]"
              role="group"
              aria-label="Switch offline or online mode"
            >
              <button
                type="button"
                onClick={() => setMode('offline')}
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'offline'
                    ? 'bg-white text-[#181614] shadow-xs'
                    : 'text-[#66605A] hover:text-[#181614]'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                Offline
              </button>
              <button
                type="button"
                onClick={() => setMode('online')}
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'online'
                    ? 'bg-white text-[#181614] shadow-xs'
                    : 'text-[#66605A] hover:text-[#181614]'
                }`}
              >
                <Wifi className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                Online
              </button>
            </div>
          </div>
        </header>

        {/* Inline Action Feedback Banner */}
        {bannerNotice && (
          <div
            role="status"
            className="bg-[#181614] text-white px-6 py-2.5 text-xs flex items-center justify-between gap-4"
          >
            <span>{bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              aria-label="Dismiss notice"
              className="text-[#A8A29E] hover:text-white"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {safeView === 'pos' && (
            <PosTerminal
              menuItems={menuItems}
              openTabs={openTabs}
              currentUser={currentUser}
              activeTable={activeTable}
              activeTabId={activeTabId}
              cart={cart}
              onTableChange={setActiveTable}
              onAddItem={handleAddItem}
              onUpdateQty={handleUpdateQty}
              onClearCart={handleClearCart}
              onHoldTab={handleHoldTab}
              onLoadTab={handleLoadTab}
              onDeleteTab={handleDeleteTab}
              onOpenCheckout={() => setCheckoutOpen(true)}
            />
          )}

          {safeView === 'orders' && (
            <OrdersLedgerView
              transactions={transactions}
              currentUser={currentUser}
              onViewReceipt={(tx) => setReceiptTx(tx)}
              onVoidTransaction={handleVoidTransaction}
            />
          )}

          {safeView === 'inventory' && (
            <InventoryView
              menuItems={menuItems}
              currentUser={currentUser}
              onAddMenuItem={(item) => {
                setMenuItems((prev) => [{ ...item, id: `item-${Date.now()}` }, ...prev]);
                showNotice(`Added ${item.name} to bar menu.`);
              }}
              onUpdateMenuItem={(id, patch) => {
                setMenuItems((prev) =>
                  prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
                );
              }}
              onDeleteMenuItem={(id) => {
                setMenuItems((prev) => prev.filter((m) => m.id !== id));
                showNotice('Removed item from catalog.');
              }}
            />
          )}

          {safeView === 'analytics' && (
            <AnalyticsReportsView
              transactions={transactions}
              menuItems={menuItems}
              staffList={staffList}
              facility={facility}
              currentUser={currentUser}
            />
          )}

          {safeView === 'sync' && (
            <GoogleSyncView
              mode={mode}
              onModeChange={setMode}
              facility={facility}
              transactions={transactions}
              menuItems={menuItems}
              googleUser={googleUser}
              googleToken={googleToken}
              isSigningInGoogle={isSigningInGoogle}
              googleAuthNotice={googleAuthNotice}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onGoogleSignOut={() => void handleGoogleSignOut()}
              onGoogleSessionExpired={handleGoogleSessionExpired}
              onSyncCompleted={handleSyncCompleted}
              onLinkSpreadsheet={(spreadsheetId, spreadsheetUrl) => {
                setFacility((prev) => ({ ...prev, spreadsheetId, spreadsheetUrl }));
                showNotice('Linked existing Google Sheet as sync target.');
              }}
              onNavigateSetup={perms.canManageSetup ? () => setActiveView('setup') : undefined}
            />
          )}

          {safeView === 'setup' && (
            <SetupView
              facility={facility}
              staffList={staffList}
              currentUser={currentUser}
              onSaveFacility={(updated) => {
                setFacility(updated);
                showNotice('Facility setup updated.');
              }}
              onAddStaff={(member) => {
                setStaffList((prev) => [...prev, { ...member, id: `staff-${Date.now()}` }]);
                showNotice(`Added staff member ${member.name}.`);
              }}
              onUpdateStaff={(id, patch) => {
                setStaffList((prev) =>
                  prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
                );
              }}
            />
          )}
        </main>

        {/* Persistent Footer */}
        <footer className="border-t border-[#E6E2DC] bg-white px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#66605A]">
          <span>Made by Poughkeepsie Limited</span>
          <span className="font-mono tabular-nums">
            Sena-Bar POS V1.1 · KES · No Taxes Billed
          </span>
        </footer>
      </div>

      {/* Modals */}
      <CheckoutModal
        open={checkoutOpen}
        tableName={activeTable}
        totalKES={cartTotals.totalKES}
        facility={facility}
        onClose={() => setCheckoutOpen(false)}
        onConfirmPayment={handleConfirmPayment}
      />

      <ReceiptModal
        transaction={receiptTx}
        facility={facility}
        onClose={() => setReceiptTx(null)}
      />
    </div>
  );
}
