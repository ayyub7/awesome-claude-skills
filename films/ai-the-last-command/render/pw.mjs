// Load Playwright whether it is a local dependency or a global install.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('@playwright/test'); }
export const chromium = pw.chromium;
