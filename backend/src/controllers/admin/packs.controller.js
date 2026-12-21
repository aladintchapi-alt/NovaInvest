import { z } from 'zod';
import { uploadBuffer } from '../../config/cloudinary.js';
import prisma from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { calculateSubscriptionPlan, toDecimal } from '../../services/task.service.js';

function parseBooleanInput(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return undefined;
}

const packCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().max(500).optional().nullable(),
  badgeColor: z.string().trim().max(30).optional(),
  imageUrl: z.string().trim().url().optional().nullable(),
  price: z.coerce.number().positive(),
  bonusPercent: z.coerce.number().int().positive().default(300),
  durationDays: z.coerce.number().int().positive().default(48),
  dailyClicksRequired: z.coerce.number().int().positive().default(6),
  clickCooldownHours: z.coerce.number().int().positive().default(4),
  referralBonus: z.coerce.number().min(0).default(0),
  isActive: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

const packUpdateSchema = packCreateSchema.partial();

function slugify(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function serializePack(pack) {
  const plan = calculateSubscriptionPlan(pack);
  return {
    ...pack,
    price: pack.price.toString(),
    referralBonus: pack.referralBonus.toString(),
    dailyReward: plan.dailyReward.toString(),
    totalExpectedReturn: plan.totalExpectedReturn.toString(),
    maxTotalClicks: plan.maxTotalClicks,
  };
}

export async function listAdminPacks(_req, res) {
  const packs = await prisma.pack.findMany({
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    include: {
      _count: { select: { subscriptions: true } },
    },
  });

  res.status(200).json({
    success: true,
    data: {
      packs: packs.map(serializePack),
    },
  });
}

export async function createAdminPack(req, res) {
  const parsed = packCreateSchema.parse(req.body);
  const slug = parsed.slug || slugify(parsed.name);

  let imageUrl = parsed.imageUrl ?? null;
  if (req.file) {
    const uploaded = await uploadBuffer(req.file.buffer, {
      folder: 'novainvest/packs',
    });
    imageUrl = uploaded.secure_url;
  }

  const created = await prisma.pack.create({
    data: {
      name: parsed.name,
      slug,
      description: parsed.description ?? null,
      badgeColor: parsed.badgeColor || '#10B981',
      imageUrl,
      price: toDecimal(parsed.price),
      bonusPercent: parsed.bonusPercent,
      durationDays: parsed.durationDays,
      dailyClicksRequired: parsed.dailyClicksRequired,
      clickCooldownHours: parsed.clickCooldownHours,
      referralBonus: toDecimal(parsed.referralBonus),
      isActive: parsed.isActive ?? true,
      displayOrder: parsed.displayOrder,
    },
  });

  res.status(201).json({
    success: true,
    data: { pack: serializePack(created) },
  });
}

export async function updateAdminPack(req, res) {
  const { id } = req.params;
  const parsed = packUpdateSchema.parse(req.body);

  const existing = await prisma.pack.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Pack not found.', 404, 'PACK_NOT_FOUND');
  }

  let imageUrl = parsed.imageUrl !== undefined ? parsed.imageUrl : existing.imageUrl;
  if (req.file) {
    const uploaded = await uploadBuffer(req.file.buffer, {
      folder: 'novainvest/packs',
    });
    imageUrl = uploaded.secure_url;
  }

  const updated = await prisma.pack.update({
    where: { id },
    data: {
      ...(parsed.name !== undefined && { name: parsed.name }),
      ...(parsed.slug !== undefined && { slug: parsed.slug }),
      ...(parsed.description !== undefined && { description: parsed.description }),
      ...(parsed.badgeColor !== undefined && { badgeColor: parsed.badgeColor }),
      imageUrl,
      ...(parsed.price !== undefined && { price: toDecimal(parsed.price) }),
      ...(parsed.bonusPercent !== undefined && { bonusPercent: parsed.bonusPercent }),
      ...(parsed.durationDays !== undefined && { durationDays: parsed.durationDays }),
      ...(parsed.dailyClicksRequired !== undefined && {
        dailyClicksRequired: parsed.dailyClicksRequired,
      }),
      ...(parsed.clickCooldownHours !== undefined && {
        clickCooldownHours: parsed.clickCooldownHours,
      }),
      ...(parsed.referralBonus !== undefined && {
        referralBonus: toDecimal(parsed.referralBonus),
      }),
      ...(parsed.isActive !== undefined && { isActive: parsed.isActive }),
      ...(parsed.displayOrder !== undefined && { displayOrder: parsed.displayOrder }),
    },
  });

  res.status(200).json({
    success: true,
    data: { pack: serializePack(updated) },
  });
}

export async function toggleAdminPack(req, res) {
  const { id } = req.params;
  const existing = await prisma.pack.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Pack not found.', 404, 'PACK_NOT_FOUND');
  }

  const updated = await prisma.pack.update({
    where: { id },
    data: { isActive: !existing.isActive },
  });

  res.status(200).json({
    success: true,
    data: { pack: serializePack(updated) },
  });
}

export async function deleteAdminPack(req, res) {
  const { id } = req.params;
  const pack = await prisma.pack.findUnique({
    where: { id },
    include: { _count: { select: { subscriptions: true } } },
  });

  if (!pack) {
    throw new AppError('Pack not found.', 404, 'PACK_NOT_FOUND');
  }

  if (pack._count.subscriptions > 0) {
    throw new AppError(
      'Cannot delete a pack that has existing subscriptions. Deactivate it instead.',
      409,
      'PACK_HAS_SUBSCRIPTIONS',
    );
  }

  await prisma.pack.delete({ where: { id } });

  res.status(200).json({
    success: true,
    data: { deleted: true, id },
  });
}
