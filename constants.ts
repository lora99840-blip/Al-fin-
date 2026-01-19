
import { VIPLevel } from './types';

export const VIP_DATA: VIPLevel[] = [
  { id: 1, name: 'VIP 1', price: 400, dailyReturn: 0.065, icon: '🚲', isLocked: false, niche: 'Alquiler de Bicicleta' },
  { id: 2, name: 'VIP 2', price: 800, dailyReturn: 0.065, icon: '🛵', isLocked: false, niche: 'Alquiler de Motocicleta' },
  { id: 3, name: 'VIP 3', price: 3200, dailyReturn: 0.065, icon: '🚗', isLocked: false, niche: 'Alquiler de Automóvil' },
  { id: 4, name: 'VIP 4', price: 6100, dailyReturn: 0.065, icon: '🚛', isLocked: false, niche: 'Alquiler de Camión' },
  { id: 5, name: 'VIP 5', price: 11200, dailyReturn: 0.065, icon: '🛥️', isLocked: false, niche: 'Alquiler de Yate' },
  { id: 6, name: 'VIP 6', price: 19500, dailyReturn: 0.065, icon: '🚁', isLocked: false, niche: 'Alquiler de Helicóptero' },
  { id: 7, name: 'VIP 7', price: 48000, dailyReturn: 0.065, icon: '✈️', isLocked: true, niche: 'Alquiler de Jet Privado' },
  { id: 8, name: 'VIP 8', price: 75000, dailyReturn: 0.065, icon: '🚢', isLocked: true, niche: 'Alquiler de Crucero' },
  { id: 9, name: 'VIP 9', price: 190000, dailyReturn: 0.065, icon: '🏝️', isLocked: true, niche: 'Alquiler de Isla Privada' },
  { id: 10, name: 'VIP 10', price: 285000, dailyReturn: 0.065, icon: '🏰', isLocked: true, niche: 'Alquiler de Castillo' },
];

export const APP_CONFIG = {
  MIN_RECHARGE: 400,
  WELCOME_BONUS: 100,
  RECHARGE_START_HOUR: 8,
  RECHARGE_END_HOUR: 17,
  WITHDRAW_START_HOUR: 12,
  WITHDRAW_END_HOUR: 18,
  COMMISSIONS: {
    L1: 0.10,
    L2: 0.04,
    L3: 0.01,
  },
  ADMIN_USER: 'admin',
  ADMIN_PASS: 'deo 14a'
};
