const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const { generateToken } = require('../utils/jwt');
const { auth } = require('../middleware/auth');
const { sendResetEmail } = require('../utils/email');

const router = express.Router();
const prisma = new PrismaClient();



// POST /api/auth/login
router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        const token = generateToken(user.id);

        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                gender: user.gender,
                wearsHijab: user.wearsHijab,
                role: user.role,
                faceVerified: user.faceVerified
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { photos: true }
    });

    res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        gender: user.gender,
        wearsHijab: user.wearsHijab,
        role: user.role,
        faceVerified: user.faceVerified,
        faceDescriptor: user.faceDescriptor ? JSON.parse(user.faceDescriptor) : null,
        photos: user.photos
    });
});

// POST /api/auth/forgot-password  — sends reset email
router.post('/forgot-password', async (req, res, next) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ error: 'Email is required.' });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            // Don't reveal whether user exists — always return success
            return res.json({ message: 'If that email exists, a reset link has been sent.' });
        }

        // Generate a secure reset token
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        await prisma.user.update({
            where: { id: user.id },
            data: { resetToken, resetTokenExpiry }
        });

        // Send the email
        try {
            await sendResetEmail(user.email, user.name, resetToken);
        } catch (emailErr) {
            console.error('Failed to send reset email:', emailErr.message);
            return res.status(500).json({ error: 'Failed to send reset email. Please check SMTP configuration.' });
        }

        res.json({ message: 'If that email exists, a reset link has been sent.' });
    } catch (error) {
        next(error);
    }
});

// POST /api/auth/reset-password  — sets new password using token
router.post('/reset-password', async (req, res, next) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({ error: 'Token and new password are required.' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }

        const user = await prisma.user.findFirst({
            where: {
                resetToken: token,
                resetTokenExpiry: { gt: new Date() } // not expired
            }
        });

        if (!user) {
            return res.status(400).json({ error: 'Invalid or expired reset token.' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);

        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                resetToken: null,
                resetTokenExpiry: null
            }
        });

        res.json({ message: 'Password has been reset successfully. You can now login.' });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
