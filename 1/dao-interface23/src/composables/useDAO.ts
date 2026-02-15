import { ref } from 'vue'
import type { 
  Proposal, 
  Voting, 
  VotingWithProposal,
  Delegation, 
  ProposalType, 
  QuorumType,
  VoteOption,
  UserVote
} from '@/types'
import { useWeb3 } from './useWeb3'
import { VOTES_PER_PROFI } from '@/config'

const proposals = ref<Proposal[]>([])
const votings = ref<Voting[]>([])
const activeVotings = ref<VotingWithProposal[]>([])
const userDelegations = ref<Delegation[]>([])
const userVotes = ref<Map<number, UserVote>>(new Map())
const isLoading = ref(false)

export function useDAO() {
  const { 
    web3, 
    account, 
    ventureDAOContract, 
    profiTokenContract,
    rtkTokenContract,
    isMember,
    formatTokenAmount,
    parseTokenAmount,
    updateBalances
  } = useWeb3()

  // ============ Proposals ============
  
  const loadProposals = async () => {
    if (!ventureDAOContract.value) return
    
    isLoading.value = true
    try {
      const proposalCounter = await ventureDAOContract.value.methods.proposalCounter().call()
      const loadedProposals: Proposal[] = []
      
      for (let i = 1; i <= Number(proposalCounter); i++) {
        try {
          const proposal = await ventureDAOContract.value.methods.getProposal(i).call()
          loadedProposals.push({
            id: Number(proposal.id),
            proposalType: Number(proposal.proposalType),
            proposer: proposal.proposer,
            description: proposal.description,
            targetAddress: proposal.targetAddress,
            amount: proposal.amount.toString(),
            createdAt: Number(proposal.createdAt),
            isActive: proposal.isActive
          })
        } catch (e) {
          console.warn(`Failed to load proposal ${i}:`, e)
        }
      }
      
      proposals.value = loadedProposals.reverse()
    } catch (error) {
      console.error('Error loading proposals:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  const createProposal = async (
    proposalType: ProposalType,
    description: string,
    targetAddress: string,
    amount: string
  ): Promise<number> => {
    if (!ventureDAOContract.value || !account.value) {
      throw new Error('Wallet not connected')
    }

    try {
      const amountInWei = proposalType <= 1 
        ? web3.value!.utils.toWei(amount, 'ether')
        : parseTokenAmount(amount)

      const tx = await ventureDAOContract.value.methods
        .createProposal(proposalType, description, targetAddress, amountInWei)
        .send({ from: account.value })

      // Get proposal ID from event
      const event = tx.events?.ProposalCreated
      const proposalId = event ? Number(event.returnValues.proposalId) : 0

      await loadProposals()
      return proposalId
    } catch (error: any) {
      console.error('Error creating proposal:', error)
      throw new Error(error.message || 'Failed to create proposal')
    }
  }

  const cancelProposal = async (proposalId: number) => {
    if (!ventureDAOContract.value || !account.value) {
      throw new Error('Wallet not connected')
    }

    try {
      await ventureDAOContract.value.methods
        .cancelProposal(proposalId)
        .send({ from: account.value })

      await loadProposals()
    } catch (error: any) {
      console.error('Error cancelling proposal:', error)
      throw new Error(error.message || 'Failed to cancel proposal')
    }
  }

  // ============ Votings ============

  const loadVotings = async () => {
    if (!ventureDAOContract.value) return

    isLoading.value = true
    try {
      const votingIds = await ventureDAOContract.value.methods.getAllVotings().call()
      const loadedVotings: Voting[] = []

      for (const id of votingIds as bigint[]) {
        try {
          const voting = await ventureDAOContract.value.methods.getVoting(Number(id)).call()
          loadedVotings.push({
            id: Number(voting.id),
            proposalId: Number(voting.proposalId),
            initiator: voting.initiator,
            startTime: Number(voting.startTime),
            endTime: Number(voting.endTime),
            status: Number(voting.status),
            quorumType: Number(voting.quorumType),
            priority: Number(voting.priority),
            yesVotes: voting.yesVotes.toString(),
            noVotes: voting.noVotes.toString(),
            totalVotingPower: voting.totalVotingPower.toString()
          })
        } catch (e) {
          console.warn(`Failed to load voting ${id}:`, e)
        }
      }

      votings.value = loadedVotings.reverse()
      await loadActiveVotings()
    } catch (error) {
      console.error('Error loading votings:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  const loadActiveVotings = async () => {
    if (!ventureDAOContract.value) return

    try {
      const activeIds = await ventureDAOContract.value.methods.getActiveVotings().call()
      const loaded: VotingWithProposal[] = []

      for (const id of activeIds as bigint[]) {
        const voting = votings.value.find(v => v.id === Number(id))
        if (voting) {
          const proposal = proposals.value.find(p => p.id === voting.proposalId)
          loaded.push({ ...voting, proposal })
        }
      }

      activeVotings.value = loaded
    } catch (error) {
      console.error('Error loading active votings:', error)
    }
  }

  const initiateVoting = async (
    proposalId: number,
    duration: number,
    quorumType: QuorumType,
    priority: number = 0
  ): Promise<number> => {
    if (!ventureDAOContract.value || !account.value) {
      throw new Error('Wallet not connected')
    }

    try {
      const tx = await ventureDAOContract.value.methods
        .initiateVoting(proposalId, duration, quorumType, priority)
        .send({ from: account.value })

      const event = tx.events?.VotingInitiated
      const votingId = event ? Number(event.returnValues.votingId) : 0

      await loadVotings()
      return votingId
    } catch (error: any) {
      console.error('Error initiating voting:', error)
      throw new Error(error.message || 'Failed to initiate voting')
    }
  }

  const castVote = async (votingId: number, option: VoteOption, tokenAmount: string) => {
    if (!ventureDAOContract.value || !account.value || !profiTokenContract.value) {
      throw new Error('Wallet not connected')
    }

    try {
      const amountInWei = parseTokenAmount(tokenAmount)
      
      // Approve tokens first
      await profiTokenContract.value.methods
        .approve(ventureDAOContract.value.options.address, amountInWei)
        .send({ from: account.value })

      // Cast vote
      await ventureDAOContract.value.methods
        .castVote(votingId, option, amountInWei)
        .send({ from: account.value })

      await Promise.all([loadVotings(), updateBalances(), loadUserVote(votingId)])
    } catch (error: any) {
      console.error('Error casting vote:', error)
      throw new Error(error.message || 'Failed to cast vote')
    }
  }

  const finalizeVoting = async (votingId: number) => {
    if (!ventureDAOContract.value || !account.value) {
      throw new Error('Wallet not connected')
    }

    try {
      await ventureDAOContract.value.methods
        .finalizeVoting(votingId)
        .send({ from: account.value })

      await loadVotings()
    } catch (error: any) {
      console.error('Error finalizing voting:', error)
      throw new Error(error.message || 'Failed to finalize voting')
    }
  }

  const cancelVoting = async (votingId: number) => {
    if (!ventureDAOContract.value || !account.value) {
      throw new Error('Wallet not connected')
    }

    try {
      await ventureDAOContract.value.methods
        .cancelVoting(votingId)
        .send({ from: account.value })

      await Promise.all([loadVotings(), updateBalances()])
    } catch (error: any) {
      console.error('Error cancelling voting:', error)
      throw new Error(error.message || 'Failed to cancel voting')
    }
  }

  const loadUserVote = async (votingId: number) => {
    if (!ventureDAOContract.value || !account.value) return

    try {
      const vote = await ventureDAOContract.value.methods
        .getUserVote(votingId, account.value)
        .call()

      userVotes.value.set(votingId, {
        option: Number(vote[0]),
        tokens: vote[1].toString()
      })
    } catch (error) {
      console.error('Error loading user vote:', error)
    }
  }

  // ============ Delegations ============

  const delegateVote = async (votingId: number, delegatee: string, rtkAmount: string) => {
    if (!ventureDAOContract.value || !account.value || !rtkTokenContract.value) {
      throw new Error('Wallet not connected')
    }

    try {
      const amountInWei = parseTokenAmount(rtkAmount)

      // Approve RTK tokens first
      await rtkTokenContract.value.methods
        .approve(ventureDAOContract.value.options.address, amountInWei)
        .send({ from: account.value })

      // Delegate vote
      await ventureDAOContract.value.methods
        .delegateVote(votingId, delegatee, amountInWei)
        .send({ from: account.value })

      await Promise.all([loadVotings(), updateBalances(), loadUserDelegations()])
    } catch (error: any) {
      console.error('Error delegating vote:', error)
      throw new Error(error.message || 'Failed to delegate vote')
    }
  }

  const loadUserDelegations = async () => {
    if (!ventureDAOContract.value || !account.value) return

    try {
      const allDelegations: Delegation[] = []
      const votingIds = await ventureDAOContract.value.methods.getAllVotings().call()

      for (const votingId of votingIds as bigint[]) {
        const delegations = await ventureDAOContract.value.methods
          .getDelegations(Number(votingId))
          .call()

        for (const d of delegations as any[]) {
          if (d.delegator.toLowerCase() === account.value.toLowerCase()) {
            allDelegations.push({
              delegator: d.delegator,
              delegatee: d.delegatee,
              amount: d.amount.toString(),
              votingId: Number(d.votingId),
              createdAt: Number(d.createdAt)
            })
          }
        }
      }

      userDelegations.value = allDelegations
    } catch (error) {
      console.error('Error loading user delegations:', error)
    }
  }

  // ============ RTK Token ============

  const buyRTK = async (ethAmount: string) => {
    if (!rtkTokenContract.value || !account.value || !web3.value) {
      throw new Error('Wallet not connected')
    }

    try {
      await rtkTokenContract.value.methods
        .buyTokens()
        .send({ 
          from: account.value, 
          value: web3.value.utils.toWei(ethAmount, 'ether')
        })

      await updateBalances()
    } catch (error: any) {
      console.error('Error buying RTK:', error)
      throw new Error(error.message || 'Failed to buy RTK tokens')
    }
  }

  // ============ Helpers ============

  const getProposalTypeLabel = (type: ProposalType): string => {
    const labels: Record<number, string> = {
      0: 'Инвестирование в стартап (A)',
      1: 'Добавление инвестиций (B)',
      2: 'Добавление участника (C)',
      3: 'Исключение участника (D)',
      4: 'Управление PROFI (E)',
      5: 'Управление RTK (F)'
    }
    return labels[type] || 'Неизвестный тип'
  }

  const getQuorumTypeLabel = (type: QuorumType): string => {
    const labels: Record<number, string> = {
      0: 'Простое большинство',
      1: 'Супер большинство',
      2: 'По весу'
    }
    return labels[type] || 'Неизвестный тип'
  }

  const getVoteStatusLabel = (status: number): string => {
    const labels: Record<number, string> = {
      0: 'Ожидает',
      1: 'Активно',
      2: 'Принято',
      3: 'Отклонено',
      4: 'Отменено'
    }
    return labels[status] || 'Неизвестно'
  }

  const isVotingActive = (voting: Voting): boolean => {
    return voting.status === 1 && Date.now() / 1000 < voting.endTime
  }

  const canInitiateVoting = (proposal: Proposal): boolean => {
    return proposal.isActive && proposal.proposer.toLowerCase() === account.value?.toLowerCase()
  }

  return {
    // State
    proposals,
    votings,
    activeVotings,
    userDelegations,
    userVotes,
    isLoading,

    // Proposals
    loadProposals,
    createProposal,
    cancelProposal,

    // Votings
    loadVotings,
    loadActiveVotings,
    initiateVoting,
    castVote,
    finalizeVoting,
    cancelVoting,
    loadUserVote,

    // Delegations
    delegateVote,
    loadUserDelegations,

    // RTK
    buyRTK,

    // Helpers
    getProposalTypeLabel,
    getQuorumTypeLabel,
    getVoteStatusLabel,
    isVotingActive,
    canInitiateVoting
  }
}
