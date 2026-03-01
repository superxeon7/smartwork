const { Client, LocalAuth } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const path = require('path');

let client = null;
let qrCodeDataUrl = null;
let isReady = false;
let statusMessage = 'Initializing...';
const otpStore = new Map(); // phone -> { code, expiry }

function initWhatsApp() {
    client = new Client({
        authStrategy: new LocalAuth({
            dataPath: path.join(__dirname, '../../.wwebjs_auth')
        }),
        puppeteer: {
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
        }
    });

    client.on('qr', async (qr) => {
        console.log('📱 WhatsApp QR code generated. Scan it from admin panel.');
        statusMessage = 'Scan QR code to connect WhatsApp';
        isReady = false;
        try {
            qrCodeDataUrl = await QRCode.toDataURL(qr, { width: 300 });
        } catch (err) {
            console.error('QR generation error:', err);
        }
    });

    client.on('ready', () => {
        console.log('✅ WhatsApp client is ready!');
        isReady = true;
        qrCodeDataUrl = null;
        statusMessage = 'Connected';
    });

    client.on('authenticated', () => {
        console.log('🔐 WhatsApp authenticated');
        statusMessage = 'Authenticated, loading...';
    });

    client.on('auth_failure', (msg) => {
        console.error('❌ WhatsApp auth failed:', msg);
        statusMessage = 'Authentication failed. Restart server.';
        isReady = false;
    });

    client.on('disconnected', (reason) => {
        console.log('📱 WhatsApp disconnected:', reason);
        isReady = false;
        statusMessage = 'Disconnected. Restart to reconnect.';
    });

    client.initialize().catch(err => {
        console.error('WhatsApp init error:', err.message);
        statusMessage = 'Failed to initialize. Puppeteer/Chrome may not be installed.';
    });
}

/**
 * Send OTP via WhatsApp
 * @param {string} phone - Phone number with country code, e.g. "6281234567890"
 * @param {string} otpCode - The OTP code
 */
async function sendOTP(phone, otpCode) {
    if (!isReady) {
        throw new Error('WhatsApp is not connected. Admin needs to scan QR code first.');
    }

    // Format phone for WhatsApp (remove + and add @c.us)
    const chatId = phone.replace(/[^0-9]/g, '') + '@c.us';

    const message = `🔐 *SmartWork — Kode OTP*\n\nKode OTP Anda: *${otpCode}*\n\nKode ini berlaku selama *5 menit*.\nJangan bagikan kode ini kepada siapapun.\n\n_SmartWork — Smart Workforce Attendance & Project Management_`;

    await client.sendMessage(chatId, message);
    return true;
}

function getStatus() {
    return {
        isReady,
        qrCode: qrCodeDataUrl,
        status: statusMessage
    };
}

function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit
}

module.exports = { initWhatsApp, sendOTP, getStatus, generateOTP };
