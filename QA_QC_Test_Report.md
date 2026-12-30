# QA / QC Test Cases Sheet & Execution Report — CampusLib

- **Application**: CampusLib Library Management System (`http://localhost:5000`)
- **Test Types**: Black Box Testing & User Acceptance Testing (UAT)
- **Execution Date**: 2026-12-29
- **Downloadable Spreadsheet**: [QA_QC_Test_Cases_Sheet.csv](file:///d:/PROJECT/Library%20MManagement/QA_QC_Test_Cases_Sheet.csv)

## Summary
| Metric | Value |
| :--- | :--- |
| **Total Test Cases** | 27 |
| **Black Box Test Cases** | 8 (8 Passed, 0 Failed) |
| **Acceptance (UAT) Test Cases** | 8 (8 Passed, 0 Failed) |
| **Valid (Positive) Test Cases** | 11 (11 Passed, 0 Failed) |
| **Automated Playwright E2E** | 4/4 Passed (`npm run test:e2e`) |
| **Overall QA/QC Sign-Off** | **PASS** |

---

## 1. Black Box Testing (Input/Output, Validation & Boundary Checks)

| ID | Module | Test Scenario | Test Data | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BB-01** | Authentication | Login with invalid password | `librarian@campus.edu` / `WrongPassword` | Reject with HTTP 401 | HTTP 401 returned | **Pass** |
| **BB-02** | Authentication | Register with password < 6 chars | `password=123` | Reject with HTTP 400 | HTTP 400 returned | **Pass** |
| **BB-03** | Authentication | Login with valid credentials | `librarian@campus.edu` / `Library@123` | HTTP 200 + JWT token | Token issued | **Pass** |
| **BB-04** | ID Scanner | Scan unknown ID card code | `INVALID-CODE-999` | Reject with HTTP 404 | HTTP 404 returned | **Pass** |
| **BB-05** | ID Scanner | Scan valid student ID card | `LIB-ID-1001` | HTTP 200 + student record | `Aarav Sharma` (`PRN2026001`) | **Pass** |
| **BB-06** | Book Issue | Submit issue with missing fields | `studentName` only | Reject with HTTP 400 | HTTP 400 returned | **Pass** |
| **BB-07** | Book Renewal | Boundary test: Max 2 renewals | 3 consecutive `+7d` renewals | 1st & 2nd pass (200); 3rd blocked (400) | `r1=200, r2=200, r3=400` | **Pass** |
| **BB-08** | Reservations | Duplicate active hold check | Same `bookId` + `studentPrn` | Reject duplicate hold (409) | Duplicate rejected | **Pass** |

---

## 2. Acceptance Testing / UAT (End-to-End Business Requirements)

| ID | Module | Test Scenario | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-01** | Auth | Create Account, Logout & Login | User registers, accesses portal, logs out/in | Verified in Playwright E2E | **Pass** |
| **UAT-02** | Book Issue | Scan ID & issue book with all student fields + dates | All 7 student fields & dates saved; inventory decremented | Issue ID 8 created | **Pass** |
| **UAT-03** | Email Alerts | Overdue detection & automatic late-fee email | Overdue detected, late fee computed, email sent & logged | Overdue=3; ₹40 fee; Ethereal sent | **Pass** |
| **UAT-04** | Late Fee | Settle overdue late fee via Pay Fee | `fee_paid=1`, `Paid` badge displayed | `paid_amount=40`, `Paid` visible | **Pass** |
| **UAT-05** | Book Return | Return book & restore available copies | Status=`returned`, copies incremented | Status=`returned` | **Pass** |
| **UAT-06** | Digital ID Card | Generate & view printable QR Student ID Card | `CAMPUSLIB STUDENT ID CARD` + QR code rendered | Verified in Playwright E2E | **Pass** |
| **UAT-07** | CSV Reports | Export Issued/Overdue & Email Alerts to CSV | Export CSV triggers `.csv` download | Verified in UI & E2E | **Pass** |
| **UAT-08** | Reservations | Reserve book & fulfill from Hold Queue | Hold added (`waiting`) and marked `fulfilled` | Verified in Playwright E2E | **Pass** |

---

## 3. Valid (Positive) Test Cases (Happy-Path Verification)

| ID | Module | Test Scenario | Test Data | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **VT-01** | Authentication | Valid Account Registration | `role=librarian`, `password=ValidPass123` | HTTP 201 + JWT token | HTTP 201, User ID 8 | **Pass** |
| **VT-02** | Authentication | Valid Librarian Login | `librarian@campus.edu` / `Library@123` | HTTP 200 + JWT token | HTTP 200 | **Pass** |
| **VT-03** | ID Scanner | Valid Student ID Card Scan | `LIB-ID-1002` | HTTP 200 + student details | `Priya Patel` | **Pass** |
| **VT-04** | Students | Valid Student Directory Save | `B.Tech IT / Roll 501 / Sec B / Age 21` | HTTP 201 + `LIB-PRN-*` code | `LIB-PRN-VT-*` generated | **Pass** |
| **VT-05** | Books | Valid Book Addition | `Valid QA Book`, `totalCopies=2` | HTTP 201, `available_copies=2` | Book ID 8 created | **Pass** |
| **VT-06** | Book Issue | Valid Book Issue | All 7 student fields + Issue/Return dates | HTTP 201 + issue created | Issue ID 9 created | **Pass** |
| **VT-07** | Renewal | Valid Book Renewal (+7d) | `days=7` | Return date +7d, `renewal_count=1` | Due `2027-01-03` | **Pass** |
| **VT-08** | Email Alerts | Valid Overdue Alert Check | `force=false` | HTTP 200 + overdue summary | Overdue: 2 checked | **Pass** |
| **VT-09** | Late Fee | Valid Late Fee Payment | Overdue issue (`returnDate=2026-12-26`) | `fee_paid=1`, `paid_amount` saved | Paid: `30` | **Pass** |
| **VT-10** | Book Return | Valid Book Return | Active issue | `status=returned`, `returned_at` set | Returned `2026-12-29` | **Pass** |
| **VT-11** | Reservations | Valid Book Reservation & Fulfill | Valid PRN/Name/Email | Created (201) & fulfilled (200) | Reservation ID 3 fulfilled | **Pass** |
