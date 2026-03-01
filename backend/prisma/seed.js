const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    const admin = await prisma.user.upsert({
        where: { email: 'admin@company.com' },
        update: {},
        create: {
            name: 'Admin',
            email: 'admin@company.com',
            password: adminPassword,
            gender: 'MALE',
            role: 'ADMIN',
            faceVerified: true,
            faceDescriptor: JSON.stringify([]) // Empty for seed
        }
    });

    console.log(`✅ Admin user created: ${admin.email}`);

    // Create sample employee
    const empPassword = await bcrypt.hash('employee123', 12);
    const employee = await prisma.user.upsert({
        where: { email: 'employee@company.com' },
        update: {},
        create: {
            name: 'John Employee',
            email: 'employee@company.com',
            password: empPassword,
            gender: 'MALE',
            role: 'EMPLOYEE',
            faceVerified: false
        }
    });

    console.log(`✅ Employee user created: ${employee.email}`);
    console.log('🌱 Seeding complete!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
