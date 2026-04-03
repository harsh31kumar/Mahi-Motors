# 🚗 Mahi Motors ERP — Complete Setup & Deployment Guide

> Full-stack automobile shop management system with GST invoicing, inventory location tracking, and AI-powered insights.

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Folder Structure](#folder-structure)
4. [Local Development Setup](#local-development-setup)
5. [Environment Variables](#environment-variables)
6. [Database Seeding](#database-seeding)
7. [Deployment — Frontend (Vercel)](#deployment--frontend-vercel)
8. [Deployment — Backend (Render)](#deployment--backend-render)
9. [Deployment — Database (MongoDB Atlas)](#deployment--database-mongodb-atlas)
10. [Default Login Credentials](#default-login-credentials)
11. [Feature Guide](#feature-guide)
12. [API Reference](#api-reference)
13. [Customisation Guide](#customisation-guide)
14. [Troubleshooting](#troubleshooting)

---

## Project Overview

Mahi Motors ERP is a production-ready web application built for an automobile parts shop. It provides:

- **GST-ready invoicing** with PDF export
- **Smart inventory management** with room/shelf/rack location tracking
- **Purchase order management** with automatic stock updates
- **General ledger** and financial tracking
- **P&L reports** with interactive charts
- **AI-powered insights** via Claude API
- **Role-based access** (Admin & Staff)
- **Mobile-responsive** dark-themed UI

---

## Tech Stack

| Layer        | Technology                        |
|--------------|-----------------------------------|
| Frontend     | React 18, Vite, React Router v6   |
| Charts       | Chart.js + react-chartjs-2        |
| Backend      | Node.js 18+, Express 4            |
| Database     | MongoDB (Mongoose ODM)            |
| Auth         | JWT (jsonwebtoken + bcryptjs)     |
| PDF Export   | PDFKit                            |
| AI           | Anthropic Claude API              |
| Hosting FE   | Vercel (free tier)                |
| Hosting BE   | Render (free tier)                |
| Hosting DB   | MongoDB Atlas (free tier)         |

---

## Folder Structure

```
mahi-motors/
├── package.json               ← Root monorepo scripts
├── .gitignore
├── README.md
│
├── frontend/                  ← React SPA (Vite)
│   ├── index.html
│   ├── vite.config.js
│   ├── vercel.json            ← Vercel SPA routing config
│   ├── package.json
│   └── src/
│       ├── main.jsx           ← Entry point
│       ├── App.jsx            ← Router + Auth wrapper
│       ├── index.css          ← Global design system
│       ├── context/
│       │   └── AuthContext.jsx← JWT auth state
│       ├── components/
│       │   └── AppShell.jsx   ← Sidebar + topbar layout
│       └── pages/
│           ├── Login.jsx
│           ├── Dashboard.jsx
│           ├── Inventory.jsx  ← Location tracking ★
│           ├── Invoices.jsx   ← GST invoicing + PDF
│           ├── Purchases.jsx
│           ├── Ledger.jsx
│           ├── Reports.jsx
│           ├── AIInsights.jsx
│           └── Settings.jsx
│
└── backend/                   ← Express REST API
    ├── server.js              ← App entry point
    ├── package.json
    ├── .env.example           ← Copy to .env
    ├── render.yaml            ← Render deployment config
    ├── middleware/
    │   └── auth.js            ← JWT protect + adminOnly
    ├── models/
    │   ├── User.js            ← Role-based user model
    │   ├── Inventory.js       ← Location tracking model ★
    │   ├── Invoice.js         ← GST invoice model
    │   ├── Purchase.js        ← Purchase order model
    │   └── Ledger.js          ← Ledger entry model
    ├── routes/
    │   ├── auth.js
    │   ├── inventory.js       ← Search by location ★
    │   ├── invoices.js        ← PDF generation
    │   ├── purchases.js
    │   ├── ledger.js
    │   ├── reports.js         ← Aggregation queries
    │   └── ai.js              ← Claude API integration
    └── utils/
        └── seed.js            ← Demo data seeder
```

---

## Local Development Setup

### Prerequisites

- **Node.js** v18 or higher — https://nodejs.org
- **MongoDB** running locally OR a MongoDB Atlas connection string
- **Git** — https://git-scm.com

### Step 1 — Clone and install

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/mahi-motors-erp.git
cd mahi-motors-erp

# Install all dependencies (root + frontend + backend)
npm run install:all
```

### Step 2 — Configure backend environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
MONGO_URI=mongodb://localhost:27017/mahimotors
JWT_SECRET=your_very_long_random_secret_key_here_minimum_32_chars
JWT_EXPIRES_IN=7d
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
ANTHROPIC_API_KEY=sk-ant-your-key-here   # Optional — for AI features
```

### Step 3 — Configure frontend environment

Create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:5000/api
```

> **Note:** In development, Vite's proxy handles `/api` calls automatically.
> This variable is only needed for production builds pointing to a remote backend.

### Step 4 — Seed the database

```bash
cd backend
npm run seed
```

This creates:
- 2 user accounts (admin + staff)
- 10 inventory items with location data
- 4 sample invoices
- 3 purchase orders
- 5 ledger entries

### Step 5 — Start development servers

```bash
# From the root directory — starts both servers concurrently
cd ..
npm run dev
```

This runs:
- **Backend** at `http://localhost:5000`
- **Frontend** at `http://localhost:5173`

Open `http://localhost:5173` in your browser.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable           | Required | Description                                      |
|--------------------|----------|--------------------------------------------------|
| `MONGO_URI`        | ✅ Yes   | MongoDB connection string                        |
| `JWT_SECRET`       | ✅ Yes   | Long random string for signing JWT tokens        |
| `JWT_EXPIRES_IN`   | No       | Token expiry (default: `7d`)                     |
| `PORT`             | No       | Server port (default: `5000`)                    |
| `CLIENT_URL`       | ✅ Yes   | Frontend URL for CORS (e.g. `https://mahi.vercel.app`) |
| `NODE_ENV`         | No       | `development` or `production`                    |
| `ANTHROPIC_API_KEY`| No       | Claude API key for AI Insights feature           |

### Frontend (`frontend/.env.local` or Vercel env)

| Variable       | Required | Description                                |
|----------------|----------|--------------------------------------------|
| `VITE_API_URL` | ✅ Yes (prod) | Full backend URL (e.g. `https://mahi-motors-api.onrender.com/api`) |

---

## Database Seeding

```bash
cd backend
node utils/seed.js
```

**What it creates:**

| Collection | Count | Details                                          |
|------------|-------|--------------------------------------------------|
| Users      | 2     | admin (Mahesh Rajan) + staff (Priya S)           |
| Inventory  | 10    | Auto parts with room/shelf/rack locations        |
| Invoices   | 4     | Mix of paid/pending, various payment modes       |
| Purchases  | 3     | 2 received + 1 pending                           |
| Ledger     | 5     | Receipt and payment entries                      |

> ⚠️ **Warning:** The seeder clears all existing data before inserting. Do not run on production with real data.

---

## Deployment — Frontend (Vercel)

### Option A: Vercel CLI

```bash
cd frontend

# Install Vercel CLI
npm i -g vercel

# Build and deploy
vercel --prod
```

### Option B: Vercel Dashboard (recommended)

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project**
3. Import your GitHub repository
4. Set **Root Directory** to `frontend`
5. Set **Build Command** to `npm run build`
6. Set **Output Directory** to `dist`
7. Add environment variable:
   - `VITE_API_URL` = `https://YOUR-BACKEND.onrender.com/api`
8. Click **Deploy**

Vercel auto-detects Vite and handles SPA routing via `vercel.json`.

---

## Deployment — Backend (Render)

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → **New Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
   - **Region:** Singapore (closest to India)
5. Add environment variables in Render dashboard:

```
NODE_ENV=production
MONGO_URI=mongodb+srv://...  (from Atlas — see below)
JWT_SECRET=your_long_random_secret
CLIENT_URL=https://your-frontend.vercel.app
ANTHROPIC_API_KEY=sk-ant-...
```

6. Click **Create Web Service**

> **Free tier note:** Render free services sleep after 15 minutes of inactivity. The first request after sleep takes ~30 seconds. Upgrade to a paid plan ($7/month) to avoid cold starts.

---

## Deployment — Database (MongoDB Atlas)

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a free account → **Build a Database** → **M0 Free Tier**
3. Choose region: **Mumbai (ap-south-1)** for India
4. Create a database user with username and password
5. In **Network Access**, add `0.0.0.0/0` (allow all IPs, needed for Render)
6. Click **Connect** → **Connect your application**
7. Copy the connection string — it looks like:

```
mongodb+srv://mahimotors:<password>@cluster0.xxxxx.mongodb.net/mahimotors?retryWrites=true&w=majority
```

8. Replace `<password>` with your database user password
9. Add this as `MONGO_URI` in your Render environment variables

### After deployment — seed production data:

```bash
# From your local machine with production MONGO_URI
MONGO_URI="mongodb+srv://..." node backend/utils/seed.js
```

---

## Default Login Credentials

| Role  | Username | Password   | Access                            |
|-------|----------|------------|-----------------------------------|
| Admin | `admin`  | `admin123` | Full access — all modules + delete |
| Staff | `staff`  | `staff123` | Limited — no delete, no settings  |

> **Security:** Change these immediately after first login in production.
> Use Settings → Update Password or directly update via MongoDB.

---

## Feature Guide

### 🏠 Dashboard
- Live summary cards: Revenue, Profit, Stock Value, Low Stock Count
- Monthly revenue bar chart (auto-updated from database)
- Category distribution doughnut chart
- Recent invoices table with quick status view
- Low stock alert panel with progress indicators

### 🧾 Sales Invoices
- Create GST-compliant invoices with line items
- Auto-fill item price and GST rate from inventory when you type the name
- Support for multiple GST rates (0%, 5%, 12%, 18%, 28%) per line item
- Discount percentage per line item
- Payment modes: Cash, UPI, Bank Transfer, Credit, Cheque
- Payment status: Paid, Pending, Partial
- Automatic stock deduction on invoice creation
- Automatic ledger entry creation for paid invoices
- PDF export with professional layout, GST breakdown, and shop branding
- Search invoices by invoice number or customer name

### 📦 Inventory Manager ★ Core Feature
**Smart Location Tracking:**
Every item stores a 4-level location:
- **Room** (e.g., R1, R2, R3)
- **Shelf** (e.g., S12, S45)
- **Rack** (e.g., Rack A, Rack B) — optional
- **Bin** (e.g., Bin 3) — optional

**Search capabilities:**
- Search by item name
- Search by SKU code
- Search by price (exact)
- Search by location (type "R2" to see all items in Room 2)
- Search by shelf (type "S45" to find exact shelf)
- Filter by category
- Filter by stock status (Low / Out / OK)

**Low stock alerts:**
- Set minimum quantity threshold per item
- Items below threshold show amber "Low" badge
- Out-of-stock items show red "Out" badge
- Dashboard alert panel highlights urgent items
- Sidebar badge shows count of low stock items

**Stock movement tracking:**
Every quantity change (sale, purchase, adjustment) is logged with:
- Type (in/out/adjustment)
- Quantity changed
- Reference (invoice/PO number)
- User who made the change
- Timestamp

### 🚚 Purchase Orders
- Create POs with multiple line items and GST
- Supplier details tracking
- Mark PO as "Received" — automatically adds stock to inventory
- Automatic stock movement log on receive
- Automatic ledger payment entry on receive
- Status tracking: Pending → Ordered → Received

### 📒 General Ledger
- All financial transactions in one view
- Automatic entries from invoices (receipt) and purchases (payment)
- Manual journal entry support
- Debit/Credit running totals
- Filter by date range and transaction type

### 📊 Reports & Analytics
- 6-month revenue trend line chart
- Top 10 selling items by revenue with visual bars
- Gross profit and margin calculation
- Stock value at cost vs MRP
- Unrealized profit calculation

### ✦ AI Business Insights
- Connect your Anthropic API key to enable
- Analyzes current inventory (low stock, top sellers)
- Generates 4 specific recommendations:
  1. Urgent restock actions with quantities
  2. Pricing and bundling opportunities
  3. Supplier and procurement advice
  4. Operational efficiency tip
- Context-aware: uses real data from your database

### ⚙️ Settings
- Shop profile (name, GSTIN, address, contact)
- User account management (admin only)
- Password change
- System configuration display
- Data export/import (backup & restore)

---

## API Reference

All endpoints are prefixed with `/api`.

### Authentication

| Method | Endpoint              | Auth    | Description              |
|--------|-----------------------|---------|--------------------------|
| POST   | `/auth/login`         | Public  | Login with credentials   |
| GET    | `/auth/me`            | JWT     | Get current user         |
| POST   | `/auth/register`      | Admin   | Create new user          |
| PUT    | `/auth/change-password`| JWT    | Update password          |
| GET    | `/auth/users`         | Admin   | List all users           |

### Inventory

| Method | Endpoint                      | Auth  | Description                    |
|--------|-------------------------------|-------|--------------------------------|
| GET    | `/inventory`                  | JWT   | List/search items              |
| GET    | `/inventory?q=R2`             | JWT   | Search by location             |
| GET    | `/inventory?status=low`       | JWT   | Low stock items only           |
| GET    | `/inventory/low-stock`        | JWT   | Low stock count + items        |
| GET    | `/inventory/categories`       | JWT   | Distinct categories            |
| GET    | `/inventory/:id`              | JWT   | Single item with movements     |
| POST   | `/inventory`                  | JWT   | Create item                    |
| PUT    | `/inventory/:id`              | JWT   | Update item                    |
| POST   | `/inventory/:id/movement`     | JWT   | Stock adjustment               |
| DELETE | `/inventory/:id`              | Admin | Soft-delete item               |

**Query parameters for GET /inventory:**

| Param      | Example     | Description                        |
|------------|-------------|------------------------------------|
| `q`        | `brake`     | Full-text search (name/SKU/price)  |
| `q`        | `R2`        | Search by room number              |
| `q`        | `S45`       | Search by shelf number             |
| `category` | `Brakes`    | Filter by category                 |
| `room`     | `R2`        | Exact room filter                  |
| `shelf`    | `S45`       | Exact shelf filter                 |
| `status`   | `low`       | `low`, `out`, or `ok`             |
| `page`     | `1`         | Pagination (default 1)            |
| `limit`    | `50`        | Items per page (default 50)       |

### Invoices

| Method | Endpoint             | Auth  | Description                |
|--------|----------------------|-------|----------------------------|
| GET    | `/invoices`          | JWT   | List invoices (paginated)  |
| GET    | `/invoices/:id`      | JWT   | Single invoice             |
| POST   | `/invoices`          | JWT   | Create invoice + deduct stock |
| PUT    | `/invoices/:id/payment` | JWT | Mark as paid            |
| GET    | `/invoices/:id/pdf`  | JWT   | Download PDF               |
| DELETE | `/invoices/:id`      | Admin | Delete invoice             |

### Purchases

| Method | Endpoint                   | Auth  | Description                    |
|--------|----------------------------|-------|--------------------------------|
| GET    | `/purchases`               | JWT   | List purchase orders           |
| POST   | `/purchases`               | JWT   | Create PO                      |
| PUT    | `/purchases/:id/receive`   | JWT   | Receive PO + update stock      |
| DELETE | `/purchases/:id`           | Admin | Delete PO                      |

### Reports

| Method | Endpoint               | Auth | Description                  |
|--------|------------------------|------|------------------------------|
| GET    | `/reports/summary`     | JWT  | Revenue, profit, stock stats |
| GET    | `/reports/monthly`     | JWT  | Monthly revenue breakdown    |
| GET    | `/reports/top-items`   | JWT  | Top selling items by revenue |

### AI

| Method | Endpoint         | Auth | Description                      |
|--------|------------------|------|----------------------------------|
| POST   | `/ai/insights`   | JWT  | Generate AI business insights    |

---

## Customisation Guide

### Change Shop Name and GSTIN

Edit `backend/utils/seed.js` to update demo data, and update `frontend/src/pages/Settings.jsx` for the displayed values.

For the PDF invoice header, edit `backend/routes/invoices.js` — search for `MAHI MOTORS`.

### Add New Inventory Categories

Categories are dynamic — just type a new category name when adding an item. The category dropdown auto-populates from existing items.

### Change Low Stock Threshold Per Item

Each inventory item has its own `minQty` field. Set it when creating or editing the item. The system alerts when `qty <= minQty`.

### Add More Location Levels

The location schema in `backend/models/Inventory.js` currently supports Room → Shelf → Rack → Bin. To add more levels (e.g., Zone), add a field to the `location` object in the schema and update the frontend form in `frontend/src/pages/Inventory.jsx`.

### Enable Barcode Support

The inventory model has a `barcode` field. To enable barcode scanning:
1. Install a barcode scanning library: `npm install @zxing/browser`
2. Add a scan button to the inventory form
3. On scan, auto-fill the SKU field and look up the item

### Customise PDF Invoice Layout

Edit the PDF generation code in `backend/routes/invoices.js` in the `GET /:id/pdf` handler. PDFKit documentation: https://pdfkit.org

### Change Currency

Search for `₹` and `en-IN` across the codebase. Replace with your currency symbol and locale (e.g., `$` and `en-US`).

### Change Default GST Rates

In `backend/models/Inventory.js`, update the `enum` array for the `gst` field:
```js
gst: { type: Number, default: 18, enum: [0, 5, 12, 18, 28] }
```

---

## Troubleshooting

### "Cannot connect to MongoDB"
- Ensure MongoDB is running locally: `sudo systemctl start mongod` (Linux) or start MongoDB Compass
- Check your `MONGO_URI` in `.env` — no trailing slashes
- For Atlas: ensure your IP is whitelisted in Network Access

### "JWT token invalid"
- Ensure `JWT_SECRET` is the same value in `.env` across restarts
- Clear browser localStorage and log in again

### Backend CORS error in browser
- Ensure `CLIENT_URL` in `backend/.env` exactly matches your frontend URL (no trailing slash)
- For local dev: `CLIENT_URL=http://localhost:5173`
- For production: `CLIENT_URL=https://your-app.vercel.app`

### "Render service sleeping"
- Free tier Render services sleep after 15 minutes of inactivity
- First request after sleep takes 20–30 seconds
- Upgrade to Render Starter ($7/month) for always-on service
- Or use a free uptime monitor like UptimeRobot to ping the service every 10 minutes

### PDF download not working
- Ensure `pdfkit` is installed: `npm install pdfkit`
- Check that the invoice ID exists and the user is authenticated

### AI Insights not working
- Ensure `ANTHROPIC_API_KEY` is set in `backend/.env`
- Get an API key from https://console.anthropic.com
- Check backend logs for API error messages

### Stock not updating after invoice
- The inventory ID must be linked in the invoice line items
- When creating an invoice, select item names from the dropdown (datalist) so the `inventory` field is populated
- Manually entered names without a matching inventory item won't deduct stock

---

## Production Security Checklist

Before going live:

- [ ] Change default passwords for admin and staff accounts
- [ ] Use a strong, random JWT_SECRET (minimum 64 characters)
- [ ] Enable MongoDB Atlas IP allowlist (restrict to Render IPs)
- [ ] Set NODE_ENV=production
- [ ] Enable HTTPS on your custom domain (automatic on Vercel/Render)
- [ ] Review and restrict CORS to your exact frontend domain
- [ ] Set up MongoDB Atlas automated backups
- [ ] Remove the demo data seeder from production access

---

## License

MIT License — Free to use and modify for your business.

---

## Support

For questions, open an issue on GitHub or contact the development team.

**Built with ❤️ for Mahi Motors, Chennai.**
