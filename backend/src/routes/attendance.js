const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { auth, adminOnly, faceVerified } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/attendance — submit attendance with selfie
router.post('/', auth, faceVerified, (req, res, next) => {
    req.uploadSubDir = `attendance/${req.user.id}`;
    next();
}, upload.single('selfie'), async (req, res, next) => {
    try {
        const { confidence, status } = req.body;

        if (!req.file) {
            return res.status(400).json({ error: 'Selfie photo is required.' });
        }

        const attendance = await prisma.attendance.create({
            data: {
                userId: req.user.id,
                selfieUrl: `attendance/${req.user.id}/${req.file.filename}`,
                confidence: parseFloat(confidence) || 0,
                status: status || 'ACCEPTED',
                deviceInfo: req.headers['user-agent'] || null,
                ipAddress: req.ip || null
            }
        });

        res.status(201).json({
            message: 'Attendance recorded successfully.',
            attendance
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/attendance — get own attendance history
router.get('/', auth, async (req, res, next) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [attendances, total] = await Promise.all([
            prisma.attendance.findMany({
                where: { userId: req.user.id },
                orderBy: { timestamp: 'desc' },
                skip,
                take: parseInt(limit)
            }),
            prisma.attendance.count({ where: { userId: req.user.id } })
        ]);

        res.json({
            data: attendances,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/attendance/all — admin: all attendance records
router.get('/all', auth, adminOnly, async (req, res, next) => {
    try {
        const { page = 1, limit = 20, userId, date, status } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const where = {};
        if (userId) where.userId = userId;
        if (status) where.status = status;
        if (date) {
            const start = new Date(date);
            const end = new Date(date);
            end.setDate(end.getDate() + 1);
            where.timestamp = { gte: start, lt: end };
        }

        const [attendances, total] = await Promise.all([
            prisma.attendance.findMany({
                where,
                include: {
                    user: {
                        select: { id: true, name: true, email: true }
                    }
                },
                orderBy: { timestamp: 'desc' },
                skip,
                take: parseInt(limit)
            }),
            prisma.attendance.count({ where })
        ]);

        res.json({
            data: attendances,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
