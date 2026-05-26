/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Match {
  id: string;
  teamHome: string;
  teamAway: string;
  flagHome: string; // Emoji flags or clear representations
  flagAway: string;
  dateStr: string;
  stage: string; // Group A, Quarter Final, Semi Final, etc.
  status: 'Upcoming' | 'Live' | 'Finished';
  scoreHome?: number;
  scoreAway?: number;
  predictionHome?: number;
  predictionAway?: number;
  hasBeenProcessed?: boolean;
  scoreEarned?: number; // Poin earned from this prediction
  liveMinute?: number;
  liveEvents?: string[]; // Log of comments on simulated match
}

export interface RewardItem {
  id: string;
  name: string;
  description: string;
  price: number; // in Points
  category: 'voucher' | 'jersey' | 'gear' | 'food';
  iconName: string; // Lucide icon mapping
  stock: number;
}

export interface Claim {
  id: string;
  itemId: string;
  itemName: string;
  price: number;
  voucherCode: string;
  claimedAt: string;
  category: string;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  points: number;
  rank: number;
  isCurrentUser?: boolean;
}
