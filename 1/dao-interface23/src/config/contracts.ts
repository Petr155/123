// Contract addresses - should be updated after deployment
export const CONTRACT_ADDRESSES = {
  // Replace with actual deployed addresses
  PROFI_TOKEN: import.meta.env.VITE_PROFI_TOKEN_ADDRESS || '0x0000000000000000000000000000000000000000',
  RTK_TOKEN: import.meta.env.VITE_RTK_TOKEN_ADDRESS || '0x0000000000000000000000000000000000000000',
  VENTURE_DAO: import.meta.env.VITE_VENTURE_DAO_ADDRESS || '0x0000000000000000000000000000000000000000'
}

// Network configuration
export const NETWORK_CONFIG = {
  RPC_URL: import.meta.env.VITE_RPC_URL || 'http://localhost:8545',
  CHAIN_ID: parseInt(import.meta.env.VITE_CHAIN_ID || '1337'),
  CHAIN_NAME: 'Local Geth Network'
}

// Token decimals
export const TOKEN_DECIMALS = 12
export const VOTES_PER_PROFI = 3

// Default conversion rate: 1 RTK = 0.5 PROFI
export const DEFAULT_CONVERSION_RATE = {
  numerator: 1,
  denominator: 2
}

// Proposal type labels
export const PROPOSAL_TYPE_LABELS: Record<number, string> = {
  0: 'A - Инвестирование в новый стартап',
  1: 'B - Добавление инвестиций',
  2: 'C - Добавление участника',
  3: 'D - Исключение участника',
  4: 'E - Управление PROFI токеном',
  5: 'F - Управление RTK токеном'
}

// Quorum type labels
export const QUORUM_TYPE_LABELS: Record<number, string> = {
  0: 'Простое большинство (50% + 1)',
  1: 'Супер большинство (2/3)',
  2: 'Голоса по весу'
}

// Vote status labels
export const VOTE_STATUS_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: 'Ожидает', color: 'grey' },
  1: { label: 'Активно', color: 'success' },
  2: { label: 'Принято', color: 'primary' },
  3: { label: 'Отклонено', color: 'error' },
  4: { label: 'Отменено', color: 'warning' }
}

// Vote option labels
export const VOTE_OPTION_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: 'Не голосовал', color: 'grey' },
  1: { label: 'За', color: 'success' },
  2: { label: 'Против', color: 'error' }
}

// Proposal types that allow each quorum type
export const QUORUM_TYPE_FOR_PROPOSAL: Record<number, number[]> = {
  0: [2], // InvestNewStartup - only WeightedVotes
  1: [2], // AddInvestment - only WeightedVotes
  2: [0, 1], // AddMember - SimpleMajority or SuperMajority
  3: [0, 1], // RemoveMember - SimpleMajority or SuperMajority
  4: [0, 1], // ManageProfiToken - SimpleMajority or SuperMajority
  5: [0, 1] // ManageRtkToken - SimpleMajority or SuperMajority
}

// Demo accounts for testing
export const DEMO_ACCOUNTS = {
  TOM: '0x...',   // Replace with actual address
  BEN: '0x...',   // Replace with actual address
  RICK: '0x...',  // Replace with actual address
  JACK: '0x...',  // Replace with actual address
  STARTUP_A: '0x...',
  FOND: '0x...'
}
