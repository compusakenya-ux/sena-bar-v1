import type { FacilityConfig, MenuItem, Transaction } from '../types/pos';
import { computeAnalytics } from '../utils/posLogic';

export class GoogleAuthExpiredError extends Error {
  constructor(message = 'Your Google session expired. Please sign in with Google again.') {
    super(message);
    this.name = 'GoogleAuthExpiredError';
  }
}

export interface DriveSpreadsheetItem {
  id: string;
  name: string;
  webViewLink: string;
  modifiedTime: string;
}

export interface EmailShareResult {
  email: string;
  ok: boolean;
  message: string;
}

export interface SyncExecutionResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  syncedTransactionCount: number;
  shareResults: EmailShareResult[];
  syncedAt: string;
}

async function googleFetch(url: string, accessToken: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 401) {
    throw new GoogleAuthExpiredError();
  }

  return response;
}

export async function listAppSpreadsheets(accessToken: string): Promise<DriveSpreadsheetItem[]> {
  const query = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,webViewLink,modifiedTime)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime desc&pageSize=20`;

  const res = await googleFetch(url, accessToken);
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Could not list Google Drive spreadsheets (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { files?: DriveSpreadsheetItem[] };
  return data.files ?? [];
}

async function ensureRequiredTabs(accessToken: string, spreadsheetId: string): Promise<string[]> {
  const metaRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=sheets.properties.title`,
    accessToken
  );

  if (!metaRes.ok) {
    const errText = await metaRes.text();
    throw new Error(`Unable to read target spreadsheet metadata (${metaRes.status}): ${errText}`);
  }

  const meta = (await metaRes.json()) as {
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const existingTitles = (meta.sheets ?? [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => Boolean(t));

  const requiredTabs = ['Sales_Ledger', 'Menu_Inventory', 'Facility_Summary'];
  const missingTabs = requiredTabs.filter((tab) => !existingTitles.includes(tab));

  if (missingTabs.length > 0) {
    const batchRes = await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: { properties: { title } },
          })),
        }),
      }
    );
    if (!batchRes.ok) {
      const errText = await batchRes.text();
      throw new Error(`Unable to create worksheet tabs (${batchRes.status}): ${errText}`);
    }
  }

  return requiredTabs;
}

export async function createPosSpreadsheet(
  accessToken: string,
  facility: FacilityConfig
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const title = `Sena-Bar POS — ${facility.name || 'Bar Ledger'}`;
  const res = await googleFetch('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [
        { properties: { title: 'Sales_Ledger' } },
        { properties: { title: 'Menu_Inventory' } },
        { properties: { title: 'Facility_Summary' } },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create Google Sheet (${res.status}): ${errText}`);
  }

  const created = (await res.json()) as {
    spreadsheetId: string;
    spreadsheetUrl: string;
  };
  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
  };
}

export async function shareSpreadsheetWithEmails(
  accessToken: string,
  fileId: string,
  emails: string[]
): Promise<EmailShareResult[]> {
  const results: EmailShareResult[] = [];
  for (const rawEmail of emails) {
    const email = rawEmail.trim();
    if (!email) continue;
    try {
      const res = await googleFetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          fileId
        )}/permissions?sendNotificationEmail=true`,
        accessToken,
        {
          method: 'POST',
          body: JSON.stringify({
            type: 'user',
            role: 'writer',
            emailAddress: email,
          }),
        }
      );

      if (res.ok) {
        results.push({ email, ok: true, message: 'Shared with Editor access' });
      } else {
        const errBody = await res.text();
        results.push({ email, ok: false, message: `Share failed (${res.status}): ${errBody}` });
      }
    } catch (err) {
      if (err instanceof GoogleAuthExpiredError) throw err;
      results.push({
        email,
        ok: false,
        message: err instanceof Error ? err.message : 'Unknown share error',
      });
    }
  }
  return results;
}

export async function syncPosToGoogleWorkspace(
  accessToken: string,
  params: {
    facility: FacilityConfig;
    transactions: Transaction[];
    menuItems: MenuItem[];
    shareWithAssignedEmails: boolean;
  }
): Promise<SyncExecutionResult> {
  const { facility, transactions, menuItems, shareWithAssignedEmails } = params;

  let spreadsheetId = facility.spreadsheetId.trim();
  let spreadsheetUrl = facility.spreadsheetUrl.trim();

  if (!spreadsheetId) {
    const created = await createPosSpreadsheet(accessToken, facility);
    spreadsheetId = created.spreadsheetId;
    spreadsheetUrl = created.spreadsheetUrl;
  } else {
    await ensureRequiredTabs(accessToken, spreadsheetId);
    if (!spreadsheetUrl) {
      spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
    }
  }

  const syncedAt = new Date().toISOString();
  const analytics = computeAnalytics(transactions);

  const salesRows: Array<Array<string | number>> = [
    [
      'Receipt No',
      'Date & Time',
      'Table / Station',
      'Staff Member',
      'Role',
      'Payment Method',
      'M-Pesa Code',
      'Customer Phone',
      'Subtotal (KES)',
      'Tax (KES - No Tax)',
      'Total (KES)',
      'Status',
      'Void Reason',
      'Recorded Mode',
      'Items Ordered',
    ],
    ...transactions.map((tx) => [
      tx.receiptNo,
      new Date(tx.createdAt).toLocaleString('en-KE'),
      tx.tableName,
      tx.waiterName,
      tx.waiterRole,
      tx.paymentMethod === 'mpesa' ? 'M-Pesa' : 'Cash',
      tx.mpesaCode ?? '',
      tx.mpesaPhone ?? '',
      tx.subtotalKES,
      0,
      tx.totalKES,
      tx.status.toUpperCase(),
      tx.voidReason ?? '',
      tx.recordedInMode.toUpperCase(),
      tx.items.map((i) => `${i.quantity}x ${i.name} (${i.lineTotalKES})`).join('; '),
    ]),
  ];

  const inventoryRows: Array<Array<string | number>> = [
    ['Item ID', 'Item Name', 'Category', 'Unit', 'Price (KES)', 'Stock Count', 'Active'],
    ...menuItems.map((m) => [
      m.id,
      m.name,
      m.category,
      m.unit,
      m.priceKES,
      m.stock,
      m.active ? 'YES' : 'NO',
    ]),
  ];

  const summaryRows: Array<Array<string | number>> = [
    ['Sena-Bar POS — Facility & Sales Summary', ''],
    ['Facility Name', facility.name],
    ['Telephone', facility.telephone],
    ['Address', facility.address],
    ['M-Pesa Till / Paybill', facility.mpesaTillNumber],
    ['Currency', 'KES (Kenyan Shilling)'],
    ['Tax Policy', 'NO TAXES BILLED (KES 0)'],
    ['Assigned Sync Emails', facility.assignedEmails.join(', ')],
    ['Last Synced At', new Date(syncedAt).toLocaleString('en-KE')],
    ['', ''],
    ['Completed Orders', analytics.completedCount],
    ['Voided Orders', analytics.voidedCount],
    ['Total Completed Revenue (KES)', analytics.totalRevenueKES],
    ['M-Pesa Total (KES)', analytics.mpesaRevenueKES],
    ['Cash Total (KES)', analytics.cashRevenueKES],
    ['Average Ticket (KES)', analytics.averageTicketKES],
    ['', ''],
    ['System Attribution', 'Made by Poughkeepsie Limited'],
  ];

  const updateRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: 'Sales_Ledger!A1', values: salesRows },
          { range: 'Menu_Inventory!A1', values: inventoryRows },
          { range: 'Facility_Summary!A1', values: summaryRows },
        ],
      }),
    }
  );

  if (!updateRes.ok) {
    const errText = await updateRes.text();
    throw new Error(`Failed to update Google Sheets data (${updateRes.status}): ${errText}`);
  }

  let shareResults: EmailShareResult[] = [];
  if (shareWithAssignedEmails && facility.assignedEmails.length > 0) {
    shareResults = await shareSpreadsheetWithEmails(
      accessToken,
      spreadsheetId,
      facility.assignedEmails
    );
  }

  return {
    spreadsheetId,
    spreadsheetUrl,
    syncedTransactionCount: transactions.length,
    shareResults,
    syncedAt,
  };
}
