const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { auth, adminOnly, faceVerified } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// POST /api/projects — admin: create project
router.post('/', auth, adminOnly, async (req, res, next) => {
    try {
        const { name, description, members } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Project name is required.' });
        }

        const project = await prisma.project.create({
            data: {
                name,
                description: description || null,
                createdById: req.user.id
            }
        });

        // Add members if provided
        if (members && members.length > 0) {
            const memberData = members.map(m => ({
                projectId: project.id,
                userId: m.userId,
                role: m.role || 'Member'
            }));
            await prisma.projectMember.createMany({ data: memberData });
        }

        const fullProject = await prisma.project.findUnique({
            where: { id: project.id },
            include: {
                members: {
                    include: {
                        user: { select: { id: true, name: true, email: true } }
                    }
                },
                createdBy: { select: { id: true, name: true } }
            }
        });

        res.status(201).json(fullProject);
    } catch (error) {
        next(error);
    }
});

// GET /api/projects — list user's projects
router.get('/', auth, faceVerified, async (req, res, next) => {
    try {
        let projects;

        if (req.user.role === 'ADMIN') {
            projects = await prisma.project.findMany({
                include: {
                    members: {
                        include: {
                            user: { select: { id: true, name: true, email: true } }
                        }
                    },
                    createdBy: { select: { id: true, name: true } },
                    _count: { select: { tasks: true } }
                },
                orderBy: { createdAt: 'desc' }
            });
        } else {
            projects = await prisma.project.findMany({
                where: {
                    members: { some: { userId: req.user.id } }
                },
                include: {
                    members: {
                        include: {
                            user: { select: { id: true, name: true, email: true } }
                        }
                    },
                    createdBy: { select: { id: true, name: true } },
                    _count: { select: { tasks: true } }
                },
                orderBy: { createdAt: 'desc' }
            });
        }

        res.json(projects);
    } catch (error) {
        next(error);
    }
});

// GET /api/projects/:id — project detail
router.get('/:id', auth, faceVerified, async (req, res, next) => {
    try {
        const project = await prisma.project.findUnique({
            where: { id: req.params.id },
            include: {
                members: {
                    include: {
                        user: { select: { id: true, name: true, email: true } }
                    }
                },
                createdBy: { select: { id: true, name: true } },
                tasks: {
                    include: {
                        assignedTo: { select: { id: true, name: true } },
                        _count: { select: { comments: true } }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });

        if (!project) {
            return res.status(404).json({ error: 'Project not found.' });
        }

        // Check access: admin or member
        if (req.user.role !== 'ADMIN') {
            const isMember = project.members.some(m => m.userId === req.user.id);
            if (!isMember) {
                return res.status(403).json({ error: 'You are not a member of this project.' });
            }
        }

        res.json(project);
    } catch (error) {
        next(error);
    }
});

// POST /api/projects/:id/members — admin: add member
router.post('/:id/members', auth, adminOnly, async (req, res, next) => {
    try {
        const { userId, role } = req.body;

        if (!userId) {
            return res.status(400).json({ error: 'User ID is required.' });
        }

        const project = await prisma.project.findUnique({ where: { id: req.params.id } });
        if (!project) {
            return res.status(404).json({ error: 'Project not found.' });
        }

        const existing = await prisma.projectMember.findUnique({
            where: { projectId_userId: { projectId: req.params.id, userId } }
        });
        if (existing) {
            return res.status(409).json({ error: 'User is already a member of this project.' });
        }

        const member = await prisma.projectMember.create({
            data: {
                projectId: req.params.id,
                userId,
                role: role || 'Member'
            },
            include: {
                user: { select: { id: true, name: true, email: true } }
            }
        });

        res.status(201).json(member);
    } catch (error) {
        next(error);
    }
});

// DELETE /api/projects/:id/members/:userId — admin: remove member
router.delete('/:id/members/:userId', auth, adminOnly, async (req, res, next) => {
    try {
        await prisma.projectMember.delete({
            where: {
                projectId_userId: {
                    projectId: req.params.id,
                    userId: req.params.userId
                }
            }
        });

        res.json({ message: 'Member removed successfully.' });
    } catch (error) {
        if (error.code === 'P2025') {
            return res.status(404).json({ error: 'Member not found in this project.' });
        }
        next(error);
    }
});

module.exports = router;
