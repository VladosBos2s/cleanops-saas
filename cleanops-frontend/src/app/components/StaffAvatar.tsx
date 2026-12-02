import React from 'react';
import Image from 'next/image';

interface StaffAvatarProps {
  name: string;
  email?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function resolveStaffPhoto(name: string, email?: string): string | null {
  const haystack = `${name} ${email || ''}`.toLowerCase();
  if (haystack.includes('maria')) return '/images/staff-maria.jpg';
  if (haystack.includes('david') || haystack.includes('lucas') || haystack.includes('marcus')) {
    return '/images/staff-david.jpg';
  }
  if (haystack.includes('elena') || haystack.includes('admin@cleanops')) {
    return '/images/staff-elena.jpg';
  }
  return null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CO';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_MAP = {
  xs: { cls: 'w-6 h-6 text-[10px]', px: 24 },
  sm: { cls: 'w-8 h-8 text-xs', px: 32 },
  md: { cls: 'w-10 h-10 text-xs', px: 40 },
  lg: { cls: 'w-12 h-12 text-sm', px: 48 },
};

export default function StaffAvatar({
  name,
  email,
  size = 'md',
  className = '',
}: StaffAvatarProps) {
  const photoUrl = resolveStaffPhoto(name, email);
  const { cls, px } = SIZE_MAP[size];

  if (photoUrl) {
    return (
      <Image
        src={photoUrl}
        alt={name}
        width={px}
        height={px}
        className={`${cls} rounded-full object-cover shrink-0 ring-1 ring-black/10 dark:ring-white/15 ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${cls} rounded-full shrink-0 flex items-center justify-center font-mono font-semibold bg-zinc-800 text-zinc-200 ring-1 ring-zinc-700 ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
