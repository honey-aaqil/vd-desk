import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://localhost:5175';
const SCREENSHOTS_DIR = '../screenshots';

// Create screenshots directory if it doesn't exist
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  try {
    // Navigate to login page first
    console.log('Navigating to login page...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    console.log('Filling login form...');

    // Wait for email input to be visible
    const emailInput = page.locator('input[type="email"]');
    await emailInput.waitFor({ timeout: 5000 });

    // Fill email
    await emailInput.fill('ahmadhu.a@vdartinc.com', { delay: 50 });
    console.log('Email filled');

    // Fill password
    const passwordInput = page.locator('input[type="password"]');
    await passwordInput.fill('12345', { delay: 50 });
    console.log('Password filled');

    // Wait a moment before clicking
    await page.waitForTimeout(300);

    // Look for the sign-in button
    const signInButton = page.locator('button[type="submit"]');
    console.log('Clicking sign-in button...');
    await signInButton.click();

    // Wait for navigation
    console.log('Waiting for redirect...');
    await page.waitForTimeout(3000);
    const currentUrl = page.url();
    console.log(`Current URL after login: ${currentUrl}`);

    // If still on login page, try to navigate directly to dashboard
    if (currentUrl.includes('login')) {
      console.log('Still on login page, navigating to dashboard directly...');
      await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' });
    }

    // Wait for page to fully load
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500); // Wait for animations and rendering

    // Take initial screenshot to see state
    console.log('Initial page state:');
    const html = await page.locator('body').innerHTML();
    console.log('Body contains entity-card:', html.includes('entity-card'));
    console.log('Body contains modal:', html.includes('modal'));

    // Screenshot 1: Full dashboard page
    console.log('Capturing: 01-dashboard-full-page.png');
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/01-dashboard-full-page.png`,
      fullPage: false,
    });

    // Check for entity cards
    const cards = await page.locator('.entity-card').all();
    console.log(`Found ${cards.length} entity cards`);

    if (cards.length > 0) {
      // Screenshot 2: Hover over first card
      console.log('Capturing: 02-dashboard-card-hover-first.png');
      await cards[0].hover();
      await page.waitForTimeout(600); // Wait for hover animations
      await page.screenshot({
        path: `${SCREENSHOTS_DIR}/02-dashboard-card-hover-first.png`,
        fullPage: false,
      });

      // Screenshot 3: Hover over second card (if exists)
      if (cards.length > 1) {
        console.log('Capturing: 03-dashboard-card-hover-second.png');
        await cards[1].hover();
        await page.waitForTimeout(600);
        await page.screenshot({
          path: `${SCREENSHOTS_DIR}/03-dashboard-card-hover-second.png`,
          fullPage: false,
        });
      }

      // Screenshot 4: Hover over third card (if exists)
      if (cards.length > 2) {
        console.log('Capturing: 04-dashboard-card-hover-third.png');
        await cards[2].hover();
        await page.waitForTimeout(600);
        await page.screenshot({
          path: `${SCREENSHOTS_DIR}/04-dashboard-card-hover-third.png`,
          fullPage: false,
        });
      }
    } else {
      console.log('No entity cards found on page');
    }

    // Screenshot 5: Full page (with scroll if needed)
    console.log('Capturing: 05-dashboard-full-scroll.png');
    await page.screenshot({
      path: `${SCREENSHOTS_DIR}/05-dashboard-full-scroll.png`,
      fullPage: true,
    });

    console.log('\n✅ Screenshots captured!');

    // List the screenshots
    console.log('\nGenerated screenshots:');
    const files = fs.readdirSync(SCREENSHOTS_DIR).filter(f => f.endsWith('.png')).sort();
    files.forEach(file => {
      const filePath = path.join(SCREENSHOTS_DIR, file);
      const stats = fs.statSync(filePath);
      const sizeMB = stats.size / 1024 / 1024;
      console.log(`  ✓ ${file} (${sizeMB.toFixed(2)} MB)`);
    });

  } catch (error) {
    console.error('\n❌ Error during screenshot capture:');
    console.error('Error message:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
  } finally {
    await browser.close();
  }
}

main();
