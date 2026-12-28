# CampusLib — Library Management System

A full-stack Library Management System built with **React + Vite** (frontend) and **Node.js + Express + SQLite** (backend).

## Features
- **Login & Create Account**: JWT authentication with `bcryptjs` password hashing for librarians and students (`frontend/src/components/AuthPage.jsx`, `backend/src/routes/auth.js`).
- **Student ID Card Scanner**: Scan student ID QR/barcodes via webcam (`html5-qrcode`), upload an ID QR image, use a USB barcode scanner / PRN lookup, or test with built-in sample ID cards (`frontend/src/components/IdCardScanner.jsx`).
- **Book Issue & Return**: Captures Student Name, Class, Roll No, PRN, Section, Age, Student Email ID, Book Issue Date, and Return Date, with live inventory tracking (`frontend/src/components/IssueBookForm.jsx`, `frontend/src/components/IssuedBooksTable.jsx`).
- **Automated Overdue Email & Late Fee Alert System**: Scheduled cron job (`node-cron`) + on-demand check that detects books past their return date, computes daily late fees, and automatically emails the student (`backend/src/services/overdueScheduler.js`, `backend/src/services/emailService.js`).

## Quick Start

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```

2. **Optional — Configure Real Email (SMTP)**:
   Copy `.env.example` to `.env` and fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`.
   If left blank, the system automatically uses an Ethereal test inbox (with clickable preview URLs) or local email logs so overdue alerts work out of the box.

3. **Run in Development** (two terminals):
   - Backend (`http://localhost:5000`):
     ```bash
     npm run dev:backend
     ```
   - Frontend (`http://localhost:5173`):
     ```bash
     npm run dev:frontend
     ```

4. **Or Build & Serve Everything from Backend**:
   ```bash
   npm run build
   npm start
   ```
   Then open `http://localhost:5000`.

## Demo Credentials
- **Email**: `librarian@campus.edu`
- **Password**: `Library@123`
- **Sample Student ID Card Codes**: `LIB-ID-1001`, `LIB-ID-1002`, `LIB-ID-1003`
