import bcrypt from 'bcryptjs';
import { ExtinguisherStatus, ExtinguisherType, PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

// Shared password for all seeded accounts (dev only).
const DEMO_PASSWORD = 'Fireguard123!';

const DAY = 86_400_000;
const daysFromNow = (d: number) => new Date(Date.now() + d * DAY);
const WARNING_DAYS = 30;

function statusFor(expiry: Date): ExtinguisherStatus {
  const days = Math.ceil((expiry.getTime() - Date.now()) / DAY);
  if (days <= 0) return ExtinguisherStatus.EXPIRED;
  if (days <= WARNING_DAYS) return ExtinguisherStatus.EXPIRING_SOON;
  return ExtinguisherStatus.ACTIVE;
}

async function main() {
  // Clean slate (dev only).
  await prisma.notification.deleteMany();
  await prisma.extinguisher.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.otpToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Platform admin (password + OTP 2FA always).
  await prisma.user.create({
    data: {
      email: 'umurungiolga12@gmail.com',
      name: 'Olga (Admin)',
      role: Role.ADMIN,
      passwordHash,
      emailVerified: true,
      twoFactorEnabled: true,
    },
  });

  // Company + staff login (password + OTP 2FA always).
  const company = await prisma.company.create({
    data: {
      name: 'Acme Fire Protection',
      email: 'muhorakeyeolga35@gmail.com',
      phone: '+1-555-0100',
      address: '12 Safety Blvd, Springfield',
      licenseNumber: 'FP-2024-0001',
    },
  });
  await prisma.user.create({
    data: {
      email: 'muhorakeyeolga35@gmail.com',
      name: 'Olga (Company)',
      role: Role.COMPANY,
      companyId: company.id,
      passwordHash,
      emailVerified: true,
      twoFactorEnabled: true,
    },
  });

  // Customer + login + profile (password only; 2FA optional).
  const customerUser = await prisma.user.create({
    data: {
      email: 'customer@example.com',
      name: 'Riverside Mall',
      role: Role.CUSTOMER,
      passwordHash,
      emailVerified: true,
    },
  });
  const customer = await prisma.customer.create({
    data: {
      name: 'Riverside Mall',
      email: 'customer@example.com',
      phone: '+1-555-0199',
      address: '500 River Rd, Springfield',
      companyId: company.id,
      userId: customerUser.id,
    },
  });

  // An order.
  const order = await prisma.order.create({
    data: {
      orderNumber: 'ORD-SEED0001',
      companyId: company.id,
      customerId: customer.id,
      quantity: 4,
      totalAmount: 1200,
      status: 'DELIVERED',
    },
  });

  // Extinguishers across the lifecycle spectrum.
  const fleet = [
    { serialNumber: 'EXT-A100', type: ExtinguisherType.CO2, capacityKg: 5, expiry: daysFromNow(400), loc: 'Food Court' },
    { serialNumber: 'EXT-A101', type: ExtinguisherType.DRY_POWDER, capacityKg: 6, expiry: daysFromNow(20), loc: 'Parking L1' },
    { serialNumber: 'EXT-A102', type: ExtinguisherType.FOAM, capacityKg: 9, expiry: daysFromNow(-10), loc: 'Storage B' },
    { serialNumber: 'EXT-A103', type: ExtinguisherType.WATER, capacityKg: 9, expiry: daysFromNow(180), loc: 'Cinema' },
  ];

  for (const f of fleet) {
    await prisma.extinguisher.create({
      data: {
        serialNumber: f.serialNumber,
        type: f.type,
        capacityKg: f.capacityKg,
        location: f.loc,
        manufactureDate: daysFromNow(-365),
        purchaseDate: daysFromNow(-360),
        expiryDate: f.expiry,
        status: statusFor(f.expiry),
        companyId: company.id,
        customerId: customer.id,
        orderId: order.id,
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log('✅ Seed complete.');
  console.log(`   ADMIN    → umurungiolga12@gmail.com   (password: ${DEMO_PASSWORD}, +OTP 2FA)`);
  console.log(`   COMPANY  → muhorakeyeolga35@gmail.com  (password: ${DEMO_PASSWORD}, +OTP 2FA)`);
  console.log(`   CUSTOMER → customer@example.com        (password: ${DEMO_PASSWORD}, no 2FA)`);
  console.log('   Sign in at http://localhost:3000 — 2FA codes are emailed to the Gmail inboxes.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
