import bcrypt from 'bcryptjs';
import prisma from '../src/config/db.js';
import { env } from '../src/config/env.js';

const WHATSAPP_ADMIN_NUMBERS = [
  '237656232129',
  '237698663317',
  '237690145472',
];

const DEFAULT_PACKS = [
  {
    name: 'Nova Starter',
    slug: 'nova-starter',
    description: 'Pack d entree ideal pour decouvrir la plateforme NovaInvest.',
    badgeColor: '#10B981',
    price: '3000.00',
    referralBonus: '500.00',
    bonusPercent: 300,
    durationDays: 48,
    dailyClicksRequired: 6,
    clickCooldownHours: 4,
    isActive: true,
    displayOrder: 1,
  },
  {
    name: 'Nova Bronze',
    slug: 'nova-bronze',
    description: 'Pack Bronze avec un rendement quotidien regulier sur 48 jours.',
    badgeColor: '#CD7F32',
    price: '5000.00',
    referralBonus: '1000.00',
    bonusPercent: 300,
    durationDays: 48,
    dailyClicksRequired: 6,
    clickCooldownHours: 4,
    isActive: true,
    displayOrder: 2,
  },
  {
    name: 'Nova Silver',
    slug: 'nova-silver',
    description: 'Pack Silver offrant un bonus de parrainage attractif.',
    badgeColor: '#94A3B8',
    price: '10000.00',
    referralBonus: '2500.00',
    bonusPercent: 300,
    durationDays: 48,
    dailyClicksRequired: 6,
    clickCooldownHours: 4,
    isActive: true,
    displayOrder: 3,
  },
  {
    name: 'Nova Gold',
    slug: 'nova-gold',
    description: 'Pack Gold concu pour accelerer vos gains journaliers.',
    badgeColor: '#F59E0B',
    price: '15000.00',
    referralBonus: '3000.00',
    bonusPercent: 300,
    durationDays: 48,
    dailyClicksRequired: 6,
    clickCooldownHours: 4,
    isActive: true,
    displayOrder: 4,
  },
  {
    name: 'Nova Platinum',
    slug: 'nova-platinum',
    description: 'Pack Platinum haute performance avec parrainage majore.',
    badgeColor: '#38BDF8',
    price: '25000.00',
    referralBonus: '5000.00',
    bonusPercent: 300,
    durationDays: 48,
    dailyClicksRequired: 6,
    clickCooldownHours: 4,
    isActive: true,
    displayOrder: 5,
  },
  {
    name: 'Nova Diamond',
    slug: 'nova-diamond',
    description: 'Pack Diamond premium offrant le meilleur rendement de la gamme.',
    badgeColor: '#A855F7',
    price: '30000.00',
    referralBonus: '7000.00',
    bonusPercent: 300,
    durationDays: 48,
    dailyClicksRequired: 6,
    clickCooldownHours: 4,
    isActive: true,
    displayOrder: 6,
  },
];

async function seedSiteSettings() {
  await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {
      whatsappAdminNumbers: WHATSAPP_ADMIN_NUMBERS,
    },
    create: {
      id: 1,
      siteName: 'NovaInvest',
      minWithdrawal: '1000.00',
      maxWithdrawalsPerDay: 2,
      withdrawalFeePercent: '0.00',
      whatsappAdminNumbers: WHATSAPP_ADMIN_NUMBERS,
      paymentAggregator: 'SANDBOX',
      maintenanceMode: false,
    },
  });
}

async function seedAdminUser() {
  const { username, phone, password } = env.admin;
  if (!password) {
    throw new Error('ADMIN_PASSWORD must be defined in .env before running prisma/seed.js.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { username },
    update: {
      phone,
      passwordHash,
      role: 'ADMIN',
      isBlocked: false,
    },
    create: {
      username,
      phone,
      passwordHash,
      role: 'ADMIN',
      referralCode: 'NOVADMIN',
    },
  });
}

async function seedPacks() {
  for (const pack of DEFAULT_PACKS) {
    await prisma.pack.upsert({
      where: { slug: pack.slug },
      update: pack,
      create: pack,
    });
  }
}

async function main() {
  await seedSiteSettings();
  await seedAdminUser();
  await seedPacks();
  console.log('Seed completed: SiteSetting, Admin user, and 6 default packs.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
