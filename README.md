# Receipt Scanner PWA

A Progressive Web App that captures grocery store receipts via camera, extracts item/amount data using OCR, and syncs the structured data to Google Sheets.

## Features

- 📷 **Camera Capture**: Take photos of receipts directly in the app
- 🔍 **OCR Processing**: Extract text using Tesseract.js (fully client-side)
- ✏️ **Manual Editing**: Review and correct parsed data before export
- 📊 **Google Sheets Export**: Sync to your spreadsheet via Apps Script
- 📁 **CSV Export**: Download data as CSV files
- 📱 **PWA**: Install on mobile devices, works offline
- 🔒 **Privacy First**: All processing happens locally on your device

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Deploy

After building, drag the `dist` folder to [netlify.com/drop](https://app.netlify.com/drop) for instant hosting.

## Google Sheets Setup (5 minutes, one-time)

1. **Create a new Google Sheet** (this will store all your receipts)

2. **Open Apps Script**: Click **Extensions → Apps Script**

3. **Paste the script**: Delete any existing code and paste the contents of `google-apps-script/Code.gs`

4. **Set your secret key**: Find this line in the script and change it to your own password:
   ```javascript
   const SECRET_KEY = 'CHANGE_ME_TO_YOUR_SECRET';
   ```
   Change it to something like `'myReceipts2024!xK9'`

5. **Deploy**:
   - Click **Deploy → New deployment**
   - Select type: **Web app**
   - Set "Who has access" to **Anyone**
   - Click **Deploy**
   - Authorize when prompted

6. **Copy the Web App URL** and paste it into the app's Settings page

7. **Enter your secret key** in the app's Settings (same one you put in the script)

That's it! Only requests with your secret key will be accepted.

## Security

- **Secret key authentication**: Even though the web app is set to "Anyone", it rejects requests without your secret key
- **Spreadsheet isolation**: The script can only modify the spreadsheet it's attached to
- **Local storage**: Your secret key is stored locally on your device
- **No server**: All OCR processing happens on your device

## How It Works

### Scanning Flow
1. Take photo of receipt → OCR extracts text → Parser finds items/prices → You review/edit → Export

### Google Sheets Structure

Each receipt creates a new sheet named "StoreName-YYYY-MM-DD":

```
Store Name:    Kroger
Receipt Date:  2024-01-15
Upload Date:   2024-01-15 14:30

Item            Quantity    Unit Price    Total Price
────────────────────────────────────────────────────
Milk            1           $3.99         $3.99
Bread           2           $2.50         $5.00
Eggs            1           $4.99         $4.99

TOTAL                                     $13.98
```

The **Summary sheet** automatically tracks:
- Total number of receipts
- Grand total across all receipts
- List of all receipt sheets with their totals

## Tech Stack

- **React 18** + TypeScript
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Tesseract.js** - OCR engine
- **Dexie.js** - IndexedDB storage
- **Google Apps Script** - Sheets integration

## Project Structure

```
receipt-scanner-pwa/
├── google-apps-script/
│   └── Code.gs              # Paste this into your Google Sheet
├── src/
│   ├── components/pages/    # React pages
│   ├── hooks/               # Camera, OCR hooks
│   ├── services/
│   │   ├── ocr/             # Tesseract.js
│   │   ├── parser/          # Receipt parsing
│   │   └── export/          # CSV & Google Sheets adapters
│   └── stores/              # Zustand state
└── ...
```

## Browser Support

- Chrome/Edge 90+
- Safari 15+
- Firefox 90+

Requires HTTPS for camera access (localhost works for development).

## License

MIT
