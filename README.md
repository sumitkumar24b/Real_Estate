# GharKhoj 2.0 - Real Estate Management Platform

A full-stack real estate management system with role-based access for agents, owners, admins, and clients.

## ⚠️ Note for Evaluators
For the purpose of this academic demonstration and to simplify local testing, user passwords are currently stored in plain text. In a production environment, this would be secured using `bcrypt` for password hashing.

---

## 🛠 Prerequisites
- **Node.js**: v18.0.0 or higher
- **MySQL**: 8.0 or higher

---

## 🚀 How to Run the Project

### 1. Database Setup
1. Ensure MySQL is installed and running on your local machine.
2. Create a MySQL database named `real_estate`.
3. Import the SQL file located in `/db/schema.sql` into your database to create the tables, triggers, and constraints.
4. *(Optional)* Import the sample data located in `/db/seed.sql` to populate demo accounts.

### 2. Backend Setup
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Rename `.env.example` to `.env` and fill in your local MySQL credentials:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASS="your_database_password"
   DB_NAME=real_estate
   JWT_SECRET=your_super_secret_key
   ```
4. Start the server:
   ```bash
   npm start
   ```
   **Server Port:** `3000` (configurable via `.env`)
   **API Base URL:** `http://localhost:3000/api`

### 3. Frontend Setup
1. Open the `/frontend` folder.
2. Serve the frontend using a local server (like Live Server in VS Code) or simply access it via the backend at `http://localhost:3000`.

---

## 🧪 Demo Credentials (If using seed.sql)

- **Admin Account**: `admin@test.com` / `admin123`
- **Agent Account**: `agent@test.com` / `agent123`
- **Owner Account**: `owner@test.com` / `owner123`
- **Client Account**: `client@test.com` / `client123`

---

## 📂 Project Structure

```text
/
├── backend/            # Node.js, Express.js backend API
│   ├── controllers/    # API Logic (e.g., authController.js)
│   ├── routes/         # Express API Routes
│   ├── db/             # Connection pool logic
│   ├── server.js       # Main server setup
│   ├── package.json    # Backend dependencies
│   └── .env.example    # Environment variable template
├── frontend/           # Client-side interface
│   ├── index.html      # Main HTML structure
│   ├── styles.css      # Custom styling and layout
│   └── script.js       # Frontend logic and API calls
└── db/                 # Database schema and dumps
    ├── schema.sql      # MySQL tables, triggers, and constraints
    └── seed.sql        # Demo sample data
```

---

## 🔗 Core API Endpoints

- **Auth**
  - `POST /api/register` - Create a new account
  - `POST /api/login` - Authenticate and get JWT
  - `GET /api/me` - Fetch logged-in user profile
- **Properties & Listings**
  - `GET /api/properties` - List all properties
  - `POST /api/properties` - Add a new property (Owners)
  - `GET /api/listings` - Get active listings
  - `POST /api/listings` - Create a new listing (Agents)
- **Visits & Transactions**
  - `GET /api/visits` / `POST /api/visits` - Manage client property visits
  - `GET /api/transactions` / `POST /api/transactions` - Manage final deals

---

## 🌍 Deployment Guide

This project is fully structured to be deployed to modern PaaS providers (like Render, Railway, or Heroku).

1. **Push to GitHub**: Commit all files and push the repository to GitHub.
2. **Database**: Provision a managed MySQL database (e.g., Aiven, PlanetScale, or Railway) and get your connection string.
3. **Web Service Setup**:
   - Link your GitHub repo to your hosting provider.
   - Set the **Root Directory** to `backend` (if supported) OR configure the Build/Start commands:
     - **Build Command**: `cd backend && npm install`
     - **Start Command**: `cd backend && npm start`
4. **Environment Variables**: Add the following to your hosting dashboard:
   - `DATABASE_URL`: Your managed MySQL connection URI (e.g., `mysql://user:pass@host:port/db`)
   - `JWT_SECRET`: Generate a random secure string.
   *(Note: The server will automatically use `process.env.PORT` provided by the host).*

---

## 🔄 Core Workflow

The system is designed around a realistic lifecycle:
1. **Property Creation**: An `owner` registers a property into the system.
2. **Listing**: An `agent` takes an unlisted property and creates an active listing for Sale or Rent.
3. **Visit**: A `client` schedules a visit to an active listing.
4. **Transaction**: The `agent` finalizes the deal by recording a transaction, which automatically triggers a database script to close the listing and record the commission.
