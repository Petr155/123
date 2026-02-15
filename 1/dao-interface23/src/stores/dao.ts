import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useWeb3Store } from './web3'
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

export const useDAOStore = defineStore('dao', () => {
  const web3Store = useWeb3Store()

  // State
  const proposals = ref<Proposal[]>([])
  const votings = ref<Voting[]>([])
  const activeVotings = ref<VotingWithProposal[]>([])
  const userDelegations = ref<Delegation[]>([])
  const userVotes = ref<Map<number, UserVote>>(new Map())
  const isLoading = ref(false)
  const members = ref<string[]>([])

  // Getters
  const activeProposals = computed(() => 
    proposals.value.filter(p => p.isActive)
  )

  const completedProposals = computed(() => 
    proposals.value.filter(p => !p.isActive)
  )

  const getProposalById = (id: number) => 
    proposals.value.find(p => p.id === id)

  const getVotingById = (id: number) => 
    votings.value.find(v => v.id === id)

  const getVotingForProposal = (proposalId: number) =>
    votings.value.find(v => v.proposalId === proposalId)

  // Actions
  const loadMembers = async () => {
    if (!web3Store.ventureDAOContract) return
    
    try {
      const memberList = await web3Store.ventureDAOContract.methods.getAllMembers().call()
      members.value = memberList as string[]
    } catch (error) {
      console.error('Error loading members:', error)
    }
  }

  const loadProposals = async () => {
    if (!web3Store.ventureDAOContract) return
    
    isLoading.value = true
    try {
      const proposalCounter = await web3Store.ventureDAOContract.methods.proposalCounter().call()
      const loadedProposals: Proposal[] = []
      
      for (let i = 1; i <= Number(proposalCounter); i++) {
        try {
          const proposal = await web3Store.ventureDAOContract.methods.getProposal(i).call()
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
    if (!web3Store.ventureDAOContract || !web3Store.account) {
      throw new Error('Кошелек не подключен')
    }

    try {
      const amountInWei = proposalType <= 1 
        ? web3Store.web3!.utils.toWei(amount, 'ether')
        : web3Store.parseTokenAmount(amount)

      const tx = await web3Store.ventureDAOContract.methods
        .createProposal(proposalType, description, targetAddress, amountInWei)
        .send({ from: web3Store.account })

      const event = tx.events?.ProposalCreated
      const proposalId = event ? Number(event.returnValues.proposalId) : 0

      await loadProposals()
      return proposalId
    } catch (error: any) {
      console.error('Error creating proposal:', error)
      throw new Error(error.message || 'Не удалось создать предложение')
    }
  }

  const cancelProposal = async (proposalId: number) => {
    if (!web3Store.ventureDAOContract || !web3Store.account) {
      throw new Error('Кошелек не подключен')
    }

    try {
      await web3Store.ventureDAOContract.methods
        .cancelProposal(proposalId)
        .send({ from: web3Store.account })

      await loadProposals()
    } catch (error: any) {
      console.error('Error cancelling proposal:', error)
      throw new Error(error.message || 'Не удалось отменить предложение')
    }
  }

  const loadVotings = async () => {
    if (!web3Store.ventureDAOContract) return

    isLoading.value = true
    try {
      const votingIds = await web3Store.ventureDAOContract.methods.getAllVotings().call()
      const loadedVotings: Voting[] = []

      for (const id of votingIds as bigint[]) {
        try {
          const voting = await web3Store.ventureDAOContract.methods.getVoting(Number(id)).call()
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
    if (!web3Store.ventureDAOContract) return

    try {
      const activeIds = await web3Store.ventureDAOContract.methods.getActiveVotings().call()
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
    if (!web3Store.ventureDAOContract || !web3Store.account) {
      throw new Error('Кошелек не подключен')
    }

    try {
      const tx = await web3Store.ventureDAOContract.methods
        .initiateVoting(proposalId, duration, quorumType, priority)
        .send({ from: web3Store.account })

      const event = tx.events?.VotingInitiated
      const votingId = event ? Number(event.returnValues.votingId) : 0

      await loadVotings()
      return votingId
    } catch (error: any) {
      console.error('Error initiating voting:', error)
      throw new Error(error.message || 'Не удалось инициировать голосование')
    }
  }

  const castVote = async (votingId: number, option: VoteOption, tokenAmount: string) => {
    if (!web3Store.ventureDAOContract || !web3Store.account || !web3Store.profiTokenContract) {
      throw new Error('Кошелек не подключен')
    }

    try {
      const amountInWei = web3Store.parseTokenAmount(tokenAmount)
      
      // Approve tokens first
      await web3Store.profiTokenContract.methods
        .approve(web3Store.ventureDAOContract.options.address, amountInWei)
        .send({ from: web3Store.account })

      // Cast vote
      await web3Store.ventureDAOContract.methods
        .castVote(votingId, option, amountInWei)
        .send({ from: web3Store.account })

      await Promise.all([loadVotings(), web3Store.updateBalances(), loadUserVote(votingId)])
    } catch (error: any) {
      console.error('Error casting vote:', error)
      throw new Error(error.message || 'Не удалось проголосовать')
    }
  }

  const finalizeVoting = async (votingId: number) => {
    if (!web3Store.ventureDAOContract || !web3Store.account) {
      throw new Error('Кошелек не подключен')
    }

    try {
      await web3Store.ventureDAOContract.methods
        .finalizeVoting(votingId)
        .send({ from: web3Store.account })

      await loadVotings()
    } catch (error: any) {
      console.error('Error finalizing voting:', error)
      throw new Error(error.message || 'Не удалось завершить голосование')
    }
  }

  const cancelVoting = async (votingId: number) => {
    if (!web3Store.ventureDAOContract || !web3Store.account) {
      throw new Error('Кошелек не подключен')
    }

    try {
      await web3Store.ventureDAOContract.methods
        .cancelVoting(votingId)
        .send({ from: web3Store.account })

      await Promise.all([loadVotings(), web3Store.updateBalances()])
    } catch (error: any) {
      console.error('Error cancelling voting:', error)
      throw new Error(error.message || 'Не удалось отменить голосование')
    }
  }

  const loadUserVote = async (votingId: number) => {
    if (!web3Store.ventureDAOContract || !web3Store.account) return

    try {
      const vote = await web3Store.ventureDAOContract.methods
        .getUserVote(votingId, web3Store.account)
        .call()

      userVotes.value.set(votingId, {
        option: Number(vote[0]),
        tokens: vote[1].toString()
      })
    } catch (error) {
      console.error('Error loading user vote:', error)
    }
  }

  const delegateVote = async (votingId: number, delegatee: string, rtkAmount: string) => {
    if (!web3Store.ventureDAOContract || !web3Store.account || !web3Store.rtkTokenContract) {
      throw new Error('Кошелек не подключен')
    }

    try {
      const amountInWei = web3Store.parseTokenAmount(rtkAmount)

      // Approve RTK tokens first
      await web3Store.rtkTokenContract.methods
        .approve(web3Store.ventureDAOContract.options.address, amountInWei)
        .send({ from: web3Store.account })

      // Delegate vote
      await web3Store.ventureDAOContract.methods
        .delegateVote(votingId, delegatee, amountInWei)
        .send({ from: web3Store.account })

      await Promise.all([loadVotings(), web3Store.updateBalances(), loadUserDelegations()])
    } catch (error: any) {
      console.error('Error delegating vote:', error)
      throw new Error(error.message || 'Не удалось делегировать голос')
    }
  }

  const loadUserDelegations = async () => {
    if (!web3Store.ventureDAOContract || !web3Store.account) return

    try {
      const allDelegations: Delegation[] = []
      const votingIds = await web3Store.ventureDAOContract.methods.getAllVotings().call()

      for (const votingId of votingIds as bigint[]) {
        const delegations = await web3Store.ventureDAOContract.methods
          .getDelegations(Number(votingId))
          .call()

        for (const d of delegations as any[]) {
          if (d.delegator.toLowerCase() === web3Store.account.toLowerCase()) {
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

  const buyRTK = async (ethAmount: string) => {
    if (!web3Store.rtkTokenContract || !web3Store.account || !web3Store.web3) {
      throw new Error('Кошелек не подключен')
    }

    try {
      await web3Store.rtkTokenContract.methods
        .buyTokens()
        .send({ 
          from: web3Store.account, 
          value: web3Store.web3.utils.toWei(ethAmount, 'ether')
        })

      await web3Store.updateBalances()
    } catch (error: any) {
      console.error('Error buying RTK:', error)
      throw new Error(error.message || 'Не удалось купить RTK токены')
    }
  }

  // Admin functions
  const mintProfi = async (to: string, amount: string) => {
    if (!web3Store.profiTokenContract || !web3Store.account) {
      throw new Error('Кошелек не подключен')
    }

    try {
      const amountInWei = web3Store.parseTokenAmount(amount)
      await web3Store.profiTokenContract.methods
        .mint(to, amountInWei)
        .send({ from: web3Store.account })
    } catch (error: any) {
      console.error('Error minting PROFI:', error)
      throw new Error(error.message || 'Не удалось выпустить токены')
    }
  }

  const setConversionRate = async (numerator: number, denominator: number) => {
    if (!web3Store.rtkTokenContract || !web3Store.account) {
      throw new Error('Кошелек не подключен')
    }

    try {
      await web3Store.rtkTokenContract.methods
        .setConversionRate(numerator, denominator)
        .send({ from: web3Store.account })
    } catch (error: any) {
      console.error('Error setting conversion rate:', error)
      throw new Error(error.message || 'Не удалось изменить курс')
    }
  }

  const withdrawETH = async () => {
    if (!web3Store.rtkTokenContract || !web3Store.account) {
      throw new Error('Кошелек не подключен')
    }

    try {
      await web3Store.rtkTokenContract.methods
        .withdrawETH()
        .send({ from: web3Store.account })
    } catch (error: any) {
      console.error('Error withdrawing ETH:', error)
      throw new Error(error.message || 'Не удалось вывести ETH')
    }
  }

  // Helpers
  const isVotingActive = (voting: Voting): boolean => {
    return voting.status === 1 && Date.now() / 1000 < voting.endTime
  }

  const canInitiateVoting = (proposal: Proposal): boolean => {
    return proposal.isActive && 
           proposal.proposer.toLowerCase() === web3Store.account?.toLowerCase()
  }

  const getUserVoteForVoting = (votingId: number): UserVote | undefined => {
    return userVotes.value.get(votingId)
  }

  return {
    // State
    proposals,
    votings,
    activeVotings,
    userDelegations,
    userVotes,
    isLoading,
    members,

    // Getters
    activeProposals,
    completedProposals,
    getProposalById,
    getVotingById,
    getVotingForProposal,

    // Actions
    loadMembers,
    loadProposals,
    createProposal,
    cancelProposal,
    loadVotings,
    loadActiveVotings,
    initiateVoting,
    castVote,
    finalizeVoting,
    cancelVoting,
    loadUserVote,
    delegateVote,
    loadUserDelegations,
    buyRTK,
    mintProfi,
    setConversionRate,
    withdrawETH,
    
    // Helpers
    isVotingActive,
    canInitiateVoting,
    getUserVoteForVoting
  }
})
