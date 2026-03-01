const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { auth, faceVerified } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const prisma = new PrismaClient();

// Helper: check if user is Project Manager in a given project
async function isProjectManager(userId, projectId) {
    const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId } }
    });
    return member && member.role === 'Project Manager';
}

// Helper: check if user is a member of the project
async function isProjectMember(userId, projectId) {
    const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId } }
    });
    return !!member;
}

// POST /api/tasks — create task (PM or Admin only)
router.post('/', auth, faceVerified, async (req, res, next) => {
    try {
        const { projectId, title, description, assignedToId, deadline, priority } = req.body;

        if (!projectId || !title) {
            return res.status(400).json({ error: 'Project ID and title are required.' });
        }

        // Check permission: must be PM or Admin
        const isPM = await isProjectManager(req.user.id, projectId);
        if (!isPM && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Only Project Manager or Admin can create tasks.' });
        }

        const task = await prisma.task.create({
            data: {
                projectId,
                title,
                description: description || null,
                assignedToId: assignedToId || null,
                deadline: deadline ? new Date(deadline) : null,
                priority: priority || 'MEDIUM',
                createdById: req.user.id
            },
            include: {
                assignedTo: { select: { id: true, name: true } },
                createdBy: { select: { id: true, name: true } }
            }
        });

        res.status(201).json(task);
    } catch (error) {
        next(error);
    }
});

// GET /api/tasks?projectId=X — list tasks for a project
router.get('/', auth, faceVerified, async (req, res, next) => {
    try {
        const { projectId, status, assignedToId } = req.query;

        if (!projectId) {
            return res.status(400).json({ error: 'Project ID is required.' });
        }

        // Check access
        if (req.user.role !== 'ADMIN') {
            const isMember = await isProjectMember(req.user.id, projectId);
            if (!isMember) {
                return res.status(403).json({ error: 'You are not a member of this project.' });
            }
        }

        const where = { projectId };
        if (status) where.status = status;
        if (assignedToId) where.assignedToId = assignedToId;

        const tasks = await prisma.task.findMany({
            where,
            include: {
                assignedTo: { select: { id: true, name: true } },
                createdBy: { select: { id: true, name: true } },
                _count: { select: { comments: true, attachments: true } }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(tasks);
    } catch (error) {
        next(error);
    }
});

// GET /api/tasks/:id — task detail
router.get('/:id', auth, faceVerified, async (req, res, next) => {
    try {
        const task = await prisma.task.findUnique({
            where: { id: req.params.id },
            include: {
                assignedTo: { select: { id: true, name: true, email: true } },
                createdBy: { select: { id: true, name: true } },
                attachments: true,
                comments: {
                    include: {
                        user: { select: { id: true, name: true } }
                    },
                    orderBy: { createdAt: 'asc' }
                },
                project: { select: { id: true, name: true } }
            }
        });

        if (!task) {
            return res.status(404).json({ error: 'Task not found.' });
        }

        // Check project membership
        if (req.user.role !== 'ADMIN') {
            const isMember = await isProjectMember(req.user.id, task.projectId);
            if (!isMember) {
                return res.status(403).json({ error: 'Access denied.' });
            }
        }

        res.json(task);
    } catch (error) {
        next(error);
    }
});

// PATCH /api/tasks/:id/status — update task status
router.patch('/:id/status', auth, faceVerified, async (req, res, next) => {
    try {
        const { status } = req.body;
        const validStatuses = ['PENDING', 'IN_PROGRESS', 'DONE', 'APPROVED'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
        }

        const task = await prisma.task.findUnique({
            where: { id: req.params.id }
        });

        if (!task) {
            return res.status(404).json({ error: 'Task not found.' });
        }

        // Rules:
        // - Only assigned user can set DONE
        // - Only PM or Admin can set APPROVED
        if (status === 'DONE') {
            if (task.assignedToId !== req.user.id) {
                return res.status(403).json({ error: 'Only the assigned user can mark task as done.' });
            }
        }

        if (status === 'APPROVED') {
            const isPM = await isProjectManager(req.user.id, task.projectId);
            if (!isPM && req.user.role !== 'ADMIN') {
                return res.status(403).json({ error: 'Only Project Manager or Admin can approve tasks.' });
            }
        }

        // Assigned user can also update to IN_PROGRESS
        if (status === 'IN_PROGRESS' || status === 'PENDING') {
            if (task.assignedToId !== req.user.id && req.user.role !== 'ADMIN') {
                const isPM = await isProjectManager(req.user.id, task.projectId);
                if (!isPM) {
                    return res.status(403).json({ error: 'Not authorized to update this task status.' });
                }
            }
        }

        const updated = await prisma.task.update({
            where: { id: req.params.id },
            data: { status },
            include: {
                assignedTo: { select: { id: true, name: true } },
                createdBy: { select: { id: true, name: true } }
            }
        });

        res.json(updated);
    } catch (error) {
        next(error);
    }
});

// POST /api/tasks/:id/attachments — upload attachment
router.post('/:id/attachments', auth, faceVerified, (req, res, next) => {
    req.uploadSubDir = `tasks/${req.params.id}`;
    next();
}, upload.single('file'), async (req, res, next) => {
    try {
        const task = await prisma.task.findUnique({ where: { id: req.params.id } });
        if (!task) {
            return res.status(404).json({ error: 'Task not found.' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'File is required.' });
        }

        const attachment = await prisma.taskAttachment.create({
            data: {
                taskId: req.params.id,
                filePath: `tasks/${req.params.id}/${req.file.filename}`,
                fileName: req.file.originalname
            }
        });

        res.status(201).json(attachment);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
