# Receipt Scanner PWA - Architecture Document

## Overview

A Progressive Web App that captures grocery store receipts via camera, extracts item/amount data using OCR, and syncs the structured data to Google Sheets with automatic totaling and historical tracking.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT (PWA)                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │   Camera    │  │    OCR      │  │   Data      │  │     Export          │ │
│  │   Module    │──▶│   Engine    │──▶│   Parser    │──▶│     Manager         │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └──────────┬──────────┘ │
│                                                                  │           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────────▼─────────┐ │
│  │   Service   │  │   IndexedDB │  │         Export Adapters               │ │
│  │   Worker    │  │   (Offline) │  │  ┌────────┐ ┌────────┐ ┌──────────┐  │ │
│  └─────────────┘  └─────────────┘  │  │ Google │ │  CSV   │ │  Future  │  │ │
│                                     │  │ Sheets │ │ Export │ │ Adapters │  │ │
│                                     │  └───┬────┘ └────────┘ └──────────┘  │ │
│                                     └──────┼───────────────────────────────┘ │
└──────────────────────────────────────────┼───────────────────────────────────┘
                                           │
                                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           EXTERNAL SERVICES                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────┐  ┌─────────────────────┐                           │
│  │   Google Sheets     │  │   Google OAuth 2.0  │                           │
│  │   API               │  │   (PKCE Flow)       │                           │
│  └─────────────────────┘  └─────────────────────┘                           │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Core Modules

### 1. Camera Module
**Purpose**: Capture receipt images with optimal quality for OCR

**Features**:
- Native camera access via MediaDevices API
- Manual capture + auto-capture on stability detection
- Image preprocessing (contrast, brightness, skew correction)
- Multiple capture modes (single, batch)
- Gallery import fallback

**Technology**: 
- `navigator.mediaDevices.getUserMedia()`
- Canvas API for image manipulation
- Optional: OpenCV.js for advanced preprocessing

### 2. OCR Engine
**Purpose**: Extract text from receipt images

**Options** (ranked by preference):

| Engine | Pros | Cons | Cost |
|--------|------|------|------|
| **Tesseract.js** | Free, offline, no API keys | Larger bundle, slower | Free |
| **Google Cloud Vision** | Highly accurate, fast | Requires API key, cost | Pay-per-use |
| **AWS Textract** | Receipt-optimized | AWS setup, cost | Pay-per-use |
| **Azure Computer Vision** | Good accuracy | Azure setup, cost | Pay-per-use |

**Recommended**: Tesseract.js for MVP (fully client-side, no backend needed)

### 3. Data Parser
**Purpose**: Transform raw OCR text into structured receipt data

**Output Schema**:
```typescript
interface ReceiptData {
  id: string;
  storeName: string;
  receiptDate: Date;
  uploadDate: Date;
  items: ReceiptItem[];
  subtotal?: number;
  tax?: number;
  total: number;
  rawText: string;
  confidence: number;
}

interface ReceiptItem {
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  category?: string;
}
```

**Parsing Strategy**:
1. Line-by-line analysis
2. Pattern matching for prices (regex: `/\$?\d+\.\d{2}/`)
3. Store name detection (header area)
4. Date extraction (multiple format support)
5. Total detection (keywords: "TOTAL", "SUBTOTAL", "TAX")
6. Item-price pairing algorithm

### 4. Export Manager
**Purpose**: Adapter pattern for multiple export destinations

**Interface**:
```typescript
interface ExportAdapter {
  name: string;
  icon: string;
  isConfigured(): Promise<boolean>;
  configure(): Promise<void>;
  export(data: ReceiptData): Promise<ExportResult>;
  getDestinations(): Promise<Destination[]>;
}
```

**Initial Adapters**:
- Google Sheets Adapter
- CSV Download Adapter

**Future Adapters** (extensible):
- Microsoft Excel Online
- Notion
- Airtable
- Firebase/Supabase
- Local JSON export

### 5. Google Sheets Adapter
**Purpose**: Sync receipt data to Google Sheets

**Authentication**: OAuth 2.0 with PKCE (no backend required)

**Spreadsheet Structure**:

Each upload creates a NEW SHEET within the spreadsheet, named "StoreName-YYYY-MM-DD" (e.g., "Kroger-2024-01-15").

**Individual Receipt Sheet (e.g., "Kroger-2024-01-15")**:
```
┌─────────────────────────────────────────────┐
│ Store Name:    Kroger                       │
│ Receipt Date:  2024-01-15                   │
│ Upload Date:   2024-01-15 14:30             │
│                                             │
│ Item            Quantity  Unit Price  Total │
│ ─────────────────────────────────────────── │
│ Milk            1         $3.99       $3.99 │
│ Bread           2         $2.50       $5.00 │
│ Eggs            1         $4.99       $4.99 │
│                                             │
│ TOTAL                               $13.98  │
└─────────────────────────────────────────────┘
```

**Summary Sheet** (automatically updated):
| Metric | Value |
|--------|-------|
| Total Receipts | 5 |
| Grand Total | $245.67 |
| Last Updated | 2024-01-15 14:30 |
| | |
| Receipt Sheets | Total |
| Kroger-2024-01-15 | $45.67 |
| Walmart-2024-01-14 | $89.23 |
| Target-2024-01-10 | $110.77 |

---

## Data Flow

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│  Camera  │───▶│  Image   │───▶│   OCR    │───▶│  Parser  │───▶│  Review  │
│  Capture │    │ Preproc  │    │ Extract  │    │ Struct   │    │  & Edit  │
└──────────┘    └──────────┘    └──────────┘    └──────────┘    └────┬─────┘
                                                                      │
     ┌────────────────────────────────────────────────────────────────┘
     │
     ▼
┌──────────┐    ┌──────────┐    ┌──────────┐
│  Local   │───▶│  Export  │───▶│  Google  │
│  Storage │    │  Select  │    │  Sheets  │
└──────────┘    └──────────┘    └──────────┘
```

---

## PWA Requirements

### Manifest (manifest.json)
```json
{
  "name": "Receipt Scanner",
  "short_name": "Receipts",
  "description": "Scan receipts and track expenses",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0a0a0a",
  "theme_color": "#10b981",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ],
  "screenshots": [...],
  "share_target": {
    "action": "/share",
    "method": "POST",
    "enctype": "multipart/form-data",
    "params": {
      "files": [{ "name": "receipt", "accept": ["image/*"] }]
    }
  }
}
```

### Service Worker Strategy
- **Cache First**: Static assets (JS, CSS, fonts)
- **Network First**: API calls
- **Stale While Revalidate**: OCR models

### Offline Capabilities
- Full app shell cached
- Tesseract.js models cached
- Scanned receipts stored in IndexedDB
- Queue exports for when online (Background Sync API)

---

## Technology Stack

### Frontend
| Layer | Technology | Rationale |
|-------|------------|-----------|
| Framework | React 18 + TypeScript | Type safety, ecosystem |
| Bundler | Vite | Fast dev, optimized builds |
| Styling | Tailwind CSS | Utility-first, PWA-friendly |
| State | Zustand | Lightweight, TypeScript-native |
| Forms | React Hook Form | Performant, validation |
| Storage | Dexie.js (IndexedDB) | IndexedDB wrapper |

### OCR
| Option | When to Use |
|--------|-------------|
| Tesseract.js | MVP, offline-first |
| Cloud Vision | Production, accuracy-critical |

### APIs
- Google Sheets API v4
- Google OAuth 2.0 (PKCE)

---

## File Structure

```
receipt-scanner-pwa/
├── public/
│   ├── manifest.json
│   ├── sw.js
│   └── icons/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── camera/
│   │   │   ├── CameraView.tsx
│   │   │   ├── CaptureButton.tsx
│   │   │   └── ImagePreview.tsx
│   │   ├── receipt/
│   │   │   ├── ReceiptEditor.tsx
│   │   │   ├── ItemRow.tsx
│   │   │   └── ReceiptSummary.tsx
│   │   ├── export/
│   │   │   ├── ExportModal.tsx
│   │   │   ├── GoogleSheetsConfig.tsx
│   │   │   └── DestinationPicker.tsx
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── Modal.tsx
│   │       └── ...
│   ├── hooks/
│   │   ├── useCamera.ts
│   │   ├── useOCR.ts
│   │   ├── useGoogleAuth.ts
│   │   └── useReceiptParser.ts
│   ├── services/
│   │   ├── ocr/
│   │   │   ├── tesseract.ts
│   │   │   └── cloudVision.ts
│   │   ├── export/
│   │   │   ├── ExportManager.ts
│   │   │   ├── adapters/
│   │   │   │   ├── GoogleSheetsAdapter.ts
│   │   │   │   ├── CSVAdapter.ts
│   │   │   │   └── types.ts
│   │   ├── parser/
│   │   │   ├── ReceiptParser.ts
│   │   │   └── patterns.ts
│   │   └── storage/
│   │       └── db.ts
│   ├── stores/
│   │   ├── receiptStore.ts
│   │   └── settingsStore.ts
│   ├── types/
│   │   └── index.ts
│   └── utils/
│       ├── image.ts
│       └── format.ts
├── package.json
├── vite.config.ts
├── tsconfig.json
└── tailwind.config.js
```

---

## Google Sheets Integration Details

### OAuth 2.0 PKCE Flow (No Backend)

```typescript
// 1. Generate PKCE challenge
const codeVerifier = generateRandomString(128);
const codeChallenge = await sha256(codeVerifier);

// 2. Redirect to Google OAuth
const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
authUrl.searchParams.set('client_id', CLIENT_ID);
authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('scope', 'https://www.googleapis.com/auth/spreadsheets');
authUrl.searchParams.set('code_challenge', codeChallenge);
authUrl.searchParams.set('code_challenge_method', 'S256');

// 3. Exchange code for token (after redirect)
const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({
    client_id: CLIENT_ID,
    code: authCode,
    code_verifier: codeVerifier,
    grant_type: 'authorization_code',
    redirect_uri: REDIRECT_URI,
  }),
});
```

### Sheet Operations

```typescript
class GoogleSheetsAdapter implements ExportAdapter {
  // Create new spreadsheet with 2 sheets
  async createSpreadsheet(title: string): Promise<string> {
    const response = await gapi.client.sheets.spreadsheets.create({
      properties: { title },
      sheets: [
        { properties: { title: 'Receipt Data' } },
        { properties: { title: 'Summary' } },
      ],
    });
    
    // Initialize headers and formulas
    await this.initializeSheets(response.result.spreadsheetId);
    return response.result.spreadsheetId;
  }

  // Append receipt data
  async appendReceipt(spreadsheetId: string, data: ReceiptData): Promise<void> {
    const rows = data.items.map(item => [
      formatDate(data.receiptDate),
      formatDate(data.uploadDate),
      data.storeName,
      item.name,
      item.quantity,
      item.unitPrice,
      item.totalPrice,
    ]);
    
    // Add receipt total row
    rows.push(['', '', '', 'Receipt Total', '', '', data.total]);
    rows.push(['']); // Blank separator

    await gapi.client.sheets.spreadsheets.values.append({
      spreadsheetId,
      range: 'Receipt Data!A:G',
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      resource: { values: rows },
    });
  }
}
```

---

## Security Considerations

1. **OAuth Tokens**: Stored in IndexedDB with encryption
2. **No Backend**: All processing client-side
3. **HTTPS Only**: Required for camera access
4. **CSP Headers**: Strict content security policy
5. **Scope Limiting**: Request minimum Google API scopes

---

## Performance Targets

| Metric | Target |
|--------|--------|
| First Contentful Paint | < 1.5s |
| Time to Interactive | < 3s |
| Lighthouse PWA Score | > 90 |
| OCR Processing (local) | < 5s per receipt |
| Bundle Size (gzipped) | < 500KB (excl. Tesseract) |

---

## Future Enhancements

1. **AI-Powered Categorization**: Auto-categorize items (groceries, household, etc.)
2. **Receipt Templates**: Learn store-specific formats for better accuracy
3. **Budget Tracking**: Set spending limits, alerts
4. **Multi-Currency**: Support international receipts
5. **Shared Expenses**: Family/roommate expense splitting
6. **Analytics Dashboard**: Spending trends, charts
7. **Voice Notes**: Add context to receipts
8. **Barcode/QR Scanning**: Digital receipt integration

---

## Development Phases

### Phase 1: MVP (2-3 weeks)
- [ ] Camera capture
- [ ] Tesseract.js OCR
- [ ] Basic receipt parsing
- [ ] Manual data editing
- [ ] CSV export
- [ ] PWA setup

### Phase 2: Google Integration (1-2 weeks)
- [ ] OAuth 2.0 PKCE
- [ ] Google Sheets export
- [ ] Sheet creation/selection
- [ ] Summary sheet formulas

### Phase 3: Polish (1-2 weeks)
- [ ] Offline queue
- [ ] Better parsing accuracy
- [ ] UI/UX improvements
- [ ] Error handling
- [ ] Testing

### Phase 4: Advanced (Future)
- [ ] Cloud OCR option
- [ ] More export adapters
- [ ] Analytics
- [ ] Categories
