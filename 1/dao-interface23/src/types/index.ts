// Enums from smart contracts
export enum ProposalType {
  InvestNewStartup = 0,   // Тип A: Инвестирование в новый стартап
  AddInvestment = 1,      // Тип B: Добавление инвестиций
  AddMember = 2,          // Тип C: Добавление участника
  RemoveMember = 3,       // Тип D: Исключение участника
  ManageProfiToken = 4,   // Тип E: Управление PROFI токеном
  ManageRtkToken = 5      // Тип F: Управление RTK токеном
}

export enum QuorumType {
  SimpleMajority = 0,     // Простое большинство: 50% + 1
  SuperMajority = 1,      // Супер большинство: 2/3
  WeightedVotes = 2       // Голоса по весу
}

export enum VoteStatus {
  Pending = 0,            // Голосование ожидает
  Active = 1,             // Голосование активно
  Passed = 2,             // Решение принято
  Rejected = 3,           // Решение отклонено
  Cancelled = 4           // Голосование отменено
}

export enum VoteOption {
  None = 0,
  Yes = 1,
  No = 2
}

// Interfaces
export interface Proposal {
  id: number
  proposalType: ProposalType
  proposer: string
  description: string
  targetAddress: string
  amount: string
  createdAt: number
  isActive: boolean
}

export interface Voting {
  id: number
  proposalId: number
  initiator: string
  startTime: number
  endTime: number
  status: VoteStatus
  quorumType: QuorumType
  priority: number
  yesVotes: string
  noVotes: string
  totalVotingPower: string
}

export interface VotingWithProposal extends Voting {
  proposal?: Proposal
}

export interface DAOMember {
  memberAddress: string
  isActive: boolean
  joinedAt: number
}

export interface Delegation {
  delegator: string
  delegatee: string
  amount: string
  votingId: number
  createdAt: number
}

export interface UserVote {
  option: VoteOption
  tokens: string
}

export interface UserBalances {
  eth: string
  profi: string
  rtk: string
}

export interface TokenMetadata {
  symbol: string
  name: string
  decimals: number
  totalSupply: string
}

export type UserRole = 'guest' | 'user' | 'member' | 'owner'

export interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message: string
  timestamp: number
}
