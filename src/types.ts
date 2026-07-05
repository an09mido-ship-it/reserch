/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  status: 'pending' | 'approved' | 'blocked'; // Legacy
  accountStatus: 'pending_payment' | 'active' | 'banned'; // New
  subscriptionStartDate?: any;
  lastRenewalDate?: any;
  lastSessionId: string;
  updatedAt: any;
}

export interface MasterData {
  headers: string[];
  rows: any[];
  plateIndexMap: Map<string, number[]>; // Normalized plate -> array of indices in rows
  plateColumn: string;
}

export interface SearchResult {
  plate: string;
  found: boolean;
  data?: any;
}

export interface WorkerMessage {
  type: 'PROGRESS' | 'SUCCESS' | 'ERROR';
  payload?: any;
}
