const { test, expect } = require('@playwright/test');

test.describe('CampusLib Library Management System E2E', () => {
  test('Create Account, Logout, and Login flow', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('CampusLib Portal')).toBeVisible();

    // Switch to Create Account tab
    await page.getByRole('button', { name: 'Create Account' }).click();
    const uniqueEmail = `e2e.librarian.${Date.now()}@campus.edu`;
    await page.getByPlaceholder('e.g. Dr. Ananya Kulkarni').fill('E2E Test Librarian');
    await page.getByPlaceholder('name@campus.edu').fill(uniqueEmail);
    await page.getByPlaceholder('Minimum 6 characters').fill('TestPass123');
    await page.getByRole('button', { name: 'Create Account' }).nth(1).click();

    // Verify logged-in dashboard
    await expect(page.getByText('Student ID Card Scanner')).toBeVisible();
    await expect(page.getByText('E2E Test Librarian')).toBeVisible();

    // Logout
    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page.getByText('CampusLib Portal')).toBeVisible();

    // Login with demo librarian
    await page.getByRole('button', { name: 'Auto-fill' }).click();
    await page.getByRole('button', { name: 'Sign In to Library' }).click();
    await expect(page.getByText('Head Librarian')).toBeVisible();
  });

  test('ID Card Scanner auto-fills student details and issues a book', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Auto-fill' }).click();
    await page.getByRole('button', { name: 'Sign In to Library' }).click();
    await expect(page.getByText('Student ID Card Scanner')).toBeVisible();

    // Click quick test ID card for Aarav
    await page.getByRole('button', { name: 'Aarav (PRN2026001)' }).click();
    await expect(page.getByText('ID Card verified: Aarav Sharma (PRN2026001)')).toBeVisible();

    // Verify form fields auto-filled
    await expect(page.getByPlaceholder('Full Name')).toHaveValue('Aarav Sharma');
    await expect(page.getByPlaceholder('e.g. PRN2026001')).toHaveValue('PRN2026001');
    await expect(page.getByPlaceholder('e.g. B.Tech CSE')).toHaveValue('B.Tech CSE');
    await expect(page.getByPlaceholder('e.g. 101')).toHaveValue('101');
    await expect(page.getByPlaceholder('e.g. A')).toHaveValue('A');
    await expect(page.getByPlaceholder('e.g. 20')).toHaveValue('20');
    await expect(page.getByPlaceholder('student@university.edu')).toHaveValue('aarav.sharma@student.edu');

    // Issue the selected available book
    await page.getByRole('button', { name: 'Issue Book' }).click();
    await expect(page.getByText(/Issued ".*" to Aarav Sharma \(PRN: PRN2026001\)/)).toBeVisible();
  });

  test('Issued & Overdue records, Books Catalog, and Overdue Email Alerts', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Auto-fill' }).click();
    await page.getByRole('button', { name: 'Sign In to Library' }).click();
    await expect(page.getByText('Student ID Card Scanner')).toBeVisible();

    // Issue a book with a past return date so overdue & email alert are deterministic
    await page.getByRole('button', { name: 'Priya (PRN2026002)' }).click();
    await expect(page.getByText('ID Card verified: Priya Patel (PRN2026002)')).toBeVisible();
    const dateInputs = page.locator('input[type="date"]');
    await dateInputs.nth(0).fill('2026-12-15');
    await dateInputs.nth(1).fill('2026-12-20');
    await page.getByRole('button', { name: 'Issue Book' }).click();
    await expect(page.getByText(/Issued ".*" to Priya Patel \(PRN: PRN2026002\)/)).toBeVisible();

    // Navigate to Issued & Overdue tab
    await page.getByRole('button', { name: /Issued & Overdue/ }).click();
    await expect(page.getByText('Issued & Overdue Books')).toBeVisible();
    await page.getByRole('button', { name: 'overdue', exact: true }).click();
    await expect(page.getByText(/Overdue \(\d+d\)/).first()).toBeVisible();

    // Navigate to Books Catalog tab
    await page.getByRole('button', { name: 'Books Catalog' }).click();
    await expect(page.getByText('Clean Code')).toBeVisible();

    // Navigate to Email Alerts tab and run overdue check
    await page.getByRole('button', { name: 'Email Alerts' }).click();
    await expect(page.getByText('Automated Overdue Email & Late Fee Alerts')).toBeVisible();
    await page.getByRole('button', { name: 'Run Overdue Check Now' }).click();
    await expect(page.getByText(/Checked at .* overdue issue\(s\) found/)).toBeVisible({ timeout: 15000 });
  });

  test('New features: ID Card Generator, Renew, Pay Fee, CSV Export, and Book Reservation', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Auto-fill' }).click();
    await page.getByRole('button', { name: 'Sign In to Library' }).click();

    // 1. Students & ID Cards tab
    await page.getByRole('button', { name: 'Students & ID Cards' }).click();
    await expect(page.getByText('Students Directory')).toBeVisible();
    await page.getByRole('button', { name: 'View ID Card' }).first().click();
    await expect(page.getByText('CAMPUSLIB STUDENT ID CARD')).toBeVisible();

    // 2. Issued & Overdue: Renew +7d, Pay Fee, Export CSV
    await page.getByRole('button', { name: /Issued & Overdue/ }).click();
    await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
    await page.getByRole('button', { name: 'overdue', exact: true }).click();
    await page.getByRole('button', { name: 'Pay Fee' }).first().click();
    await expect(page.getByText('Paid').first()).toBeVisible();
    await page.getByRole('button', { name: 'issued', exact: true }).click();
    await page.getByRole('button', { name: 'Renew +7d' }).first().click();
    await expect(page.getByText(/Renewals: [12]\/2/).first()).toBeVisible();

    // 3. Books Catalog: Reserve & Fulfill
    await page.getByRole('button', { name: 'Books Catalog' }).click();
    await page.getByRole('button', { name: 'Reserve' }).first().click();
    const resvPrn = `PRN-RESV-${Date.now()}`;
    await page.getByPlaceholder('Student PRN').fill(resvPrn);
    await page.getByPlaceholder('Student Name').fill('Kavya Nair');
    await page.getByPlaceholder('Student Email').fill('kavya@student.edu');
    await page.getByRole('button', { name: 'Confirm Hold' }).click();
    await expect(page.getByText(`Kavya Nair (${resvPrn})`)).toBeVisible();
    await page.getByRole('button', { name: 'Fulfill' }).first().click();
    await expect(page.getByText('fulfilled').first()).toBeVisible();
  });

  test('Reading Events notification and Staff List with QR ID & Availability', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Auto-fill' }).click();
    await page.getByRole('button', { name: 'Sign In to Library' }).click();

    // 1. Reading Events tab
    await page.getByRole('button', { name: 'Reading Events' }).click();
    await expect(page.getByText('Create Book Reading Event Near Area')).toBeVisible();
    await page.getByPlaceholder('e.g. Morning Book Reading Meetup').fill('E2E Author Reading Hour');
    await page.getByPlaceholder('e.g. City Central Park, Near Main Library Gate').fill('Library Lawn Area');
    await page.getByRole('button', { name: 'Publish Event & Notify Students' }).click();
    await expect(page.getByText(/Event "E2E Author Reading Hour" created\./)).toBeVisible({ timeout: 15000 });

    // 2. Staff & QR ID tab
    await page.getByRole('button', { name: 'Staff & QR ID' }).click();
    await expect(page.getByText('Total Library Staff')).toBeVisible();
    await page.getByRole('button', { name: 'Test STAFF-ID-101' }).click();
    await expect(page.getByText(/Scanned Staff QR: .* \(STAFF-ID-101\)/)).toBeVisible();
    await expect(page.getByText('CAMPUSLIB STAFF QR ID CARD')).toBeVisible();

    // Edit salary & update
    await page.getByPlaceholder('35000').fill('42000');
    await page.getByRole('button', { name: 'Update Staff Member' }).click();
    await expect(page.getByText(/Updated staff member .* \(STAFF-ID-101\)\./)).toBeVisible();
  });
});
