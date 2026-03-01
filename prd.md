1. Product Overview
Product Name

Smart Workforce Attendance & Project Management System

Purpose

Build an internal web application that combines:

Face-recognition-based attendance system

Project & task management system

Employee verification & monitoring dashboard

Comment/discussion system

The system ensures only verified employees with registered biometric face data can access the dashboard and work environment.

Goals

Prevent fake attendance

Improve employee monitoring

Centralize project and task workflow

Provide admin-level monitoring of employee authenticity

Prepare system for future CCTV/camera integration

2. Core Features
2.1 Face Verification (Mandatory Access Control)

Rule:
Users cannot access dashboard unless their face biometric data exists.

Flow:

User registers account

Must complete face verification

System generates numeric facial data (face embedding)

If face not verified → dashboard locked

If verified → dashboard accessible

3. User Registration Requirements
3.1 Gender-Based Registration Flow
Female Users

During registration:

Show option:

"Do you wear hijab/kerudung daily?"

If YES:

Photo with hijab

Photo without hijab

Half body photo

Full body photo

If NO:

Photo without hijab

Half body photo

Full body photo

Male Users

Normal face photo

Half body photo

Full body photo

3.2 Photo Requirements

All users must upload:

Face photo (front facing)

Half body photo

Full body photo

Note:
Half & full body data will be used later for CCTV/camera matching (future feature).
For now: only stored.

4. Face Attendance System
4.1 Attendance Flow

User opens attendance page

Camera opens

User takes selfie

AI compares with stored face embedding

If match → attendance success

If not match → rejected

4.2 Attendance Data Stored

Store every attendance:

User ID

Timestamp

Selfie photo

Face match confidence score

Device info (optional)

IP address (optional)

4.3 Admin Monitoring

Admin dashboard must allow:

View all attendance photos

Detect suspicious images

Identify AI-generated photos (future AI detection)

Zoom and inspect selfie

Compare with original registration photos

5. Roles & Permissions System
5.1 System Roles (Global)

There are only 2 system roles:

Admin

Full access

Create projects

Assign users

Monitor attendance

View all photos

Manage roles

Employee

Can join assigned projects

Can do attendance

Can work on tasks

6. Project System
6.1 Project Creation

Only Admin can create project.

When creating project:

Project name

Description

Assign employees

Assign project roles

Only assigned users can access project page.

If user not assigned → cannot open project.

7. Project Role Structure

Inside each project:

Admin defines project roles manually.

Example:

Project Manager

Frontend Engineer

Backend Engineer

QA

Designer

7.1 Project Manager Permissions

Project Manager can:

Create tasks

Approve tasks

Review progress

7.2 Member Permissions

Members can:

View all tasks in project

Comment on tasks

Only update task status if assigned to that task

8. Task System
8.1 Task Creation

Only:

Project Manager can create task

Task fields:

Task title

Description

Assigned user

Deadline

Priority

Status

Attachments

Comments

8.2 Task Status Flow

Task status example:

Pending

In Progress

Done (by assigned user)

Approved (by Project Manager)

Rule:
Only assigned user can mark task as done
Project Manager must approve completion

9. Comments System

Each task & project must support comments.

Features:

Text comments

File/image attachment

Timestamp

User identity

Edit/delete own comment

10. Attendance Menu

Dedicated menu:

Attendance

Features:

Face scan attendance

Attendance history

Selfie preview

Status (accepted/rejected)

Admin view:

All employee attendance

Photo verification

Filter by date/user

Suspicious detection flag

11. Security Rules
Access Restrictions

No face data → no dashboard access

Not in project → cannot open project

Not assigned to task → cannot update task

Only admin can assign users

Data Protection

Store:

Face embeddings (not raw only)

Original photos

Attendance selfies

Must secure with:

Encryption storage

Secure API

Token auth (JWT/session)

12. Future Features (Not Now)
12.1 CCTV Integration

Face & body data will later be used for:

CCTV matching

Auto detection

Movement tracking

12.2 AI Fake Detection

Admin panel will detect:

AI-generated faces

Deepfake attempts

Photo spoofing

13. Suggested Tech Stack (Optional)
Frontend

Next.js / React

Tailwind

Face detection: face-api.js or MediaPipe

Backend

Node.js / NestJS

Python AI microservice (face recognition)

PostgreSQL

Redis (session/cache)

AI Face Engine

FaceNet / DeepFace

OpenCV

InsightFace

Storage

S3 / Cloud storage for images

14. UX Flow Summary
Registration

Register → Upload photos → Face verification → Active account

Daily Use

Login → Face scan → Dashboard → Projects → Tasks → Comments

Admin

Admin panel → Projects → Assign roles → Monitor attendance → Verify photos

15. Success Metrics

No fake attendance

Fast face verification (<2s)

Clean role management

Secure project isolation

Accurate face matching (>95%)

16. Output Requirements for AI Builder

System must support:

Scalable face recognition

Modular project system

Role-based permissions

Photo storage & monitoring

Admin verification panel