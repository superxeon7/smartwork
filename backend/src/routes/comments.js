const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { auth, faceVerified } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/comments — create comment
router.post('/', auth, faceVerified, (req, res, next) => {
    req.uploadSubDir = 'comments';
    next();
}, upload.single('attachment'), async (req, res, next) => {
    try {
        const { content, taskId, projectId } = req.body;

        if (!content) {
            return res.status(400).json({ error: 'Comment content is required.' });
        }

        if (!taskId && !projectId) {
            return res.status(400).json({ error: 'Either taskId or projectId is required.' });
        }

        const comment = await prisma.comment.create({
            data: {
                content,
                userId: req.user.id,
                taskId: taskId || null,
                projectId: projectId || null,
                filePath: req.file ? `comments/${req.file.filename}` : null
            },
            include: {
                user: { select: { id: true, name: true } }
            }
        });

        res.status(201).json(comment);
    } catch (error) {
        next(error);
    }
});

// GET /api/comments?taskId=X or ?projectId=X
router.get('/', auth, async (req, res, next) => {
    try {
        const { taskId, projectId } = req.query;

        if (!taskId && !projectId) {
            return res.status(400).json({ error: 'Either taskId or projectId is required.' });
        }

        const where = {};
        if (taskId) where.taskId = taskId;
        if (projectId) where.projectId = projectId;

        const comments = await prisma.comment.findMany({
            where,
            include: {
                user: { select: { id: true, name: true } }
            },
            orderBy: { createdAt: 'asc' }
        });

        res.json(comments);
    } catch (error) {
        next(error);
    }
});

// PUT /api/comments/:id — edit own comment
router.put('/:id', auth, async (req, res, next) => {
    try {
        const comment = await prisma.comment.findUnique({ where: { id: req.params.id } });

        if (!comment) {
            return res.status(404).json({ error: 'Comment not found.' });
        }

        if (comment.userId !== req.user.id) {
            return res.status(403).json({ error: 'You can only edit your own comments.' });
        }

        const updated = await prisma.comment.update({
            where: { id: req.params.id },
            data: { content: req.body.content },
            include: {
                user: { select: { id: true, name: true } }
            }
        });

        res.json(updated);
    } catch (error) {
        next(error);
    }
});

// DELETE /api/comments/:id — delete own comment
router.delete('/:id', auth, async (req, res, next) => {
    try {
        const comment = await prisma.comment.findUnique({ where: { id: req.params.id } });

        if (!comment) {
            return res.status(404).json({ error: 'Comment not found.' });
        }

        if (comment.userId !== req.user.id && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'You can only delete your own comments.' });
        }

        await prisma.comment.delete({ where: { id: req.params.id } });

        res.json({ message: 'Comment deleted successfully.' });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
