export function resolvePackTier(pack) {
  const key = `${pack?.slug || ''} ${pack?.name || ''}`.toLowerCase();
  if (key.includes('starter')) return 'starter';
  if (key.includes('bronze')) return 'bronze';
  if (key.includes('silver')) return 'silver';
  if (key.includes('gold')) return 'gold';
  if (key.includes('platinum')) return 'platinum';
  if (key.includes('diamond')) return 'diamond';
  return 'default';
}

export function getPackCardClasses(pack, enabled = false) {
  if (!enabled) {
    return {
      tier: resolvePackTier(pack),
      card: '',
      inset: 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70',
      button: '',
      buttonVariant: 'primary',
      iconFrame: '',
    };
  }

  const tier = resolvePackTier(pack);
  return {
    tier,
    card: `pack-card-custom pack-card-${tier}`,
    inset: `pack-inset-${tier}`,
    button: `pack-btn-custom pack-btn-${tier}`,
    buttonVariant: 'primary',
    iconFrame: 'ring-4 ring-white/60',
  };
}
