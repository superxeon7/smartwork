const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const { auth, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { sendWelcomeEmail } = require('../utils/email');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/users — admin: create new user
router.post('/', auth, adminOnly, async (req, res, next) => {
    try {
        const { name, email, gender, wearsHijab, role, password, phone } = req.body;

        if (!name || !email || !gender) {
            return res.status(400).json({ error: 'Name, email, and gender are required.' });
        }

        if (!['MALE', 'FEMALE'].includes(gender.toUpperCase())) {
            return res.status(400).json({ error: 'Gender must be MALE or FEMALE.' });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ error: 'Email already registered.' });
        }

        // Generate a temporary password if not provided
        const tempPassword = password || crypto.randomBytes(4).toString('hex'); // 8 char random
        const hashedPassword = await bcrypt.hash(tempPassword, 12);

        // Normalize phone number if provided
        let normalizedPhone = null;
        if (phone) {
            normalizedPhone = phone.replace(/[^0-9]/g, '');
            if (normalizedPhone.startsWith('08')) {
                normalizedPhone = '62' + normalizedPhone.substring(1);
            } else if (!normalizedPhone.startsWith('62')) {
                normalizedPhone = '62' + normalizedPhone;
            }
        }

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                gender: gender.toUpperCase(),
                wearsHijab: gender.toUpperCase() === 'FEMALE' ? (wearsHijab || false) : false,
                role: (role || 'EMPLOYEE').toUpperCase(),
                phone: normalizedPhone
            }
        });

        // Try to send welcome email with credentials
        let emailSent = false;
        try {
            await sendWelcomeEmail(email, name, tempPassword);
            emailSent = true;
        } catch (emailErr) {
            console.error('Failed to send welcome email:', emailErr.message);
        }

        res.status(201).json({
            message: `User created successfully.${emailSent ? ' Welcome email sent.' : ' Note: Welcome email could not be sent.'}`,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                gender: user.gender,
                wearsHijab: user.wearsHijab,
                role: user.role,
                faceVerified: user.faceVerified
            },
            tempPassword // Return so admin can share manually if email fails
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/users/face-verification — upload photos + face descriptor
router.post('/face-verification', auth, (req, res, next) => {
    req.uploadSubDir = `faces/${req.user.id}`;
    next();
}, upload.array('photos', 5), async (req, res, next) => {
    try {
        const { faceDescriptor, photoTypes } = req.body;

        if (!faceDescriptor) {
            return res.status(400).json({ error: 'Face descriptor is required.' });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'At least one photo is required.' });
        }

        // Parse photo types — should be a JSON array like ["FACE", "HALF_BODY", "FULL_BODY"]
        const types = JSON.parse(photoTypes || '[]');

        // Create photo records
        const photoRecords = req.files.map((file, index) => ({
            userId: req.user.id,
            type: types[index] || 'FACE',
            filePath: `faces/${req.user.id}/${file.filename}`
        }));

        await prisma.userPhoto.createMany({ data: photoRecords });

        // Update user with face descriptor and mark as verified
        await prisma.user.update({
            where: { id: req.user.id },
            data: {
                faceDescriptor,
                faceVerified: true
            }
        });

        const updatedUser = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { photos: true }
        });

        res.json({
            message: 'Face verification completed successfully.',
            user: {
                id: updatedUser.id,
                name: updatedUser.name,
                email: updatedUser.email,
                faceVerified: updatedUser.faceVerified,
                photos: updatedUser.photos
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/users — admin: list all users
router.get('/', auth, adminOnly, async (req, res, next) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                gender: true,
                role: true,
                faceVerified: true,
                phone: true,
                createdAt: true
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(users);
    } catch (error) {
        next(error);
    }
});

// GET /api/users/:id — get user detail + photos
router.get('/:id', auth, async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.params.id },
            include: { photos: true }
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        // Non-admin can only view their own profile
        if (req.user.role !== 'ADMIN' && req.user.id !== user.id) {
            return res.status(403).json({ error: 'Access denied.' });
        }

        res.json({
            id: user.id,
            name: user.name,
            email: user.email,
            gender: user.gender,
            wearsHijab: user.wearsHijab,
            role: user.role,
            faceVerified: user.faceVerified,
            photos: user.photos,
            createdAt: user.createdAt
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
