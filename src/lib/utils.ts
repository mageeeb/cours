import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function slugify(str: string) {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '')
}

export const SLIDE_TYPE_LABELS: Record<string, string> = {
  title: 'Titre',
  concept: 'Concept',
  code: 'Code',
  exercise: 'Exercice',
  resource: 'Ressources',
  quote: 'Citation',
}

export const SLIDE_TYPE_COLORS: Record<string, string> = {
  title: '#F5E642',
  concept: '#F5E642',
  code: '#00F5FF',
  exercise: '#FF2D9B',
  resource: '#a0a0c0',
  quote: '#a78bfa',
}
