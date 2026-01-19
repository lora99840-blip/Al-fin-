
export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN'
}

export interface VIPLevel {
  id: number;
  name: string;
  price: number;
  dailyReturn: number;
  icon: string;
  isLocked: boolean;
  niche: string;
}

export interface User {
  id: string;
  username: string;
  emailOrPhone: string;
  password?: string;
  role: UserRole;
  balance: number; // Total balance
  commissionBalance: number; // Only commissions and earnings (withdrawable)
  vipLevels: number[]; // IDs of owned VIPs
  uplineId?: string;
  isBlocked: boolean;
  hasWelcomeBonus: boolean;
  registeredAt: number;
}

export interface Recharge {
  id: string;
  userId: string;
  amount: number;
  method: 'BANRESERVAS' | 'BEP20';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  proofImage?: string;
  createdAt: number;
  accountDetails?: string;
}

export interface Withdrawal {
  id: string;
  userId: string;
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  destination: string;
  createdAt: number;
}

export interface PromoCode {
  id: string;
  code: string;
  totalAmount: number;
  usesRemaining: number;
  totalUses: number;
  claimedByIds: string[];
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: 'RECHARGE' | 'WITHDRAWAL' | 'VIP_PURCHASE' | 'COMMISSION' | 'PROMO_CODE' | 'BONUS';
  description: string;
  createdAt: number;
}
