// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
// import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./ProfiToken.sol";
import "./RtkToken.sol";

/**
 * @title VentureDAO
 * @dev Контракт для управления децентрализованной автономной организацией венчурного фонда
 * Реализует систему предложений (proposals) и голосований с различными механизмами кворума
 */
contract VentureDAO is Ownable, ReentrancyGuard {
    
    // ============ ENUMS ============
    
    enum ProposalType {
        InvestNewStartup,      // Тип A: Инвестирование в новый стартап
        AddInvestment,         // Тип B: Добавление инвестиций в существующий стартап
        AddMember,             // Тип C: Добавление нового участника
        RemoveMember,          // Тип D: Исключение участника
        ManageProfiToken,      // Тип E: Управление системным токеном
        ManageRtkToken         // Тип F: Управление wrap-токеном
    }
    
    enum QuorumType {
        SimpleMajority,        // Простое большинство: 50% + 1
        SuperMajority,         // Супер большинство: 2/3
        WeightedVotes          // Голоса по весу
    }
    
    enum VoteStatus {
        Pending,               // Голосование ожидает
        Active,                // Голосование активно
        Passed,                // Решение принято
        Rejected,              // Решение отклонено
        Cancelled              // Голосование отменено
    }
    
    enum VoteOption {
        None,
        Yes,
        No
    }
    
    // ============ STRUCTS ============
    
    struct Proposal {
        uint256 id;
        ProposalType proposalType;
        address proposer;
        string description;
        address targetAddress;    // Адрес стартапа или участника
        uint256 amount;           // Сумма инвестиций или другие параметры
        uint256 createdAt;
        bool isActive;
    }
    
    struct Voting {
        uint256 id;
        uint256 proposalId;
        address initiator;
        uint256 startTime;
        uint256 endTime;
        VoteStatus status;
        QuorumType quorumType;
        uint256 priority;
        uint256 yesVotes;
        uint256 noVotes;
        uint256 totalVotingPower;
        mapping(address => uint256) voterTokens;      // Токены, вложенные каждым голосовавшим
        mapping(address => VoteOption) voterChoice;   // Выбор голосовавшего
        address[] voters;
    }
    
    struct DAOMember {
        address memberAddress;
        bool isActive;
        uint256 joinedAt;
    }
    
    struct Delegation {
        address delegator;
        address delegatee;
        uint256 amount;
        uint256 votingId;
        uint256 createdAt;
    }
    
    // ============ STATE VARIABLES ============
    
    ProfiToken public profiToken;
    RtkToken public rtkToken;
    
    mapping(address => DAOMember) public daoMembers;
    address[] public memberList;
    
    mapping(uint256 => Proposal) public proposals;
    uint256 public proposalCounter;
    
    mapping(uint256 => Voting) public votings;
    uint256 public votingCounter;
    
    mapping(uint256 => Delegation[]) public votingDelegations;
    mapping(address => mapping(uint256 => uint256)) public userDelegations;
    
    // Один голос = 3 системных токена
    uint256 public constant VOTES_PER_PROFI = 3;
    uint256 public constant PROFI_DECIMALS = 12;
    
    // ============ EVENTS ============
    
    event MemberAdded(address indexed member);
    event MemberRemoved(address indexed member);
    event ProposalCreated(uint256 indexed proposalId, address indexed proposer, ProposalType proposalType);
    event ProposalCancelled(uint256 indexed proposalId);
    event VotingInitiated(uint256 indexed votingId, uint256 indexed proposalId, uint256 endTime);
    event VoteCast(uint256 indexed votingId, address indexed voter, VoteOption option, uint256 votes);
    event VotingCompleted(uint256 indexed votingId, VoteStatus status);
    event DelegationCreated(address indexed delegator, address indexed delegatee, uint256 amount, uint256 votingId);
    event TokensReturned(uint256 indexed votingId, address indexed voter, uint256 amount);
    
    // ============ MODIFIERS ============
    
    modifier onlyMember() {
        require(daoMembers[msg.sender].isActive, "Not a DAO member");
        _;
    }
    
    modifier validProposalTypeForQuorum(ProposalType pType, QuorumType qType) {
        if (pType == ProposalType.InvestNewStartup || pType == ProposalType.AddInvestment) {
            require(qType == QuorumType.WeightedVotes, "Invalid quorum type for investment proposal");
        } else {
            require(qType == QuorumType.SimpleMajority || qType == QuorumType.SuperMajority, 
                    "Invalid quorum type for this proposal type");
        }
        _;
    }
    
    // ============ CONSTRUCTOR ============
    
    /**
     * @dev Конструктор DAO
     * @param _profiToken Адрес контракта ProfiToken
     * @param _rtkToken Адрес контракта RtkToken
     * @param initialMembers Массив начальных участников DAO
     */
    constructor(
        address _profiToken,
        address _rtkToken,
        address[] memory initialMembers
    ) Ownable(msg.sender) {
        profiToken = ProfiToken(_profiToken);
        rtkToken = RtkToken(_rtkToken);
        
        for (uint256 i = 0; i < initialMembers.length; i++) {
            _addMember(initialMembers[i]);
        }
    }
    
    // ============ MEMBER MANAGEMENT ============
    
    /**
     * @dev Добавление нового участника DAO
     * @param member Адрес нового участника
     */
    function _addMember(address member) internal {
        require(!daoMembers[member].isActive, "Already a member");
        daoMembers[member] = DAOMember({
            memberAddress: member,
            isActive: true,
            joinedAt: block.timestamp
        });
        memberList.push(member);
        emit MemberAdded(member);
    }
    
    /**
     * @dev Добавление участника через голосование (только контракт)
     * @param member Адрес нового участника
     */
    function addMember(address member) external {
        require(msg.sender == address(this), "Only through voting");
        _addMember(member);
    }
    
    /**
     * @dev Исключение участника из DAO (только контракт)
     * @param member Адрес участника для исключения
     */
    function removeMember(address member) external {
        require(msg.sender == address(this), "Only through voting");
        require(daoMembers[member].isActive, "Not a member");
        daoMembers[member].isActive = false;
        emit MemberRemoved(member);
    }
    
    /**
     * @dev Проверка, является ли адрес участником DAO
     * @param user Адрес для проверки
     * @return bool Результат проверки
     */
    function isMember(address user) external view returns (bool) {
        return daoMembers[user].isActive;
    }
    
    /**
     * @dev Получение списка всех участников DAO
     * @return Массив адресов участников
     */
    function getAllMembers() external view returns (address[] memory) {
        return memberList;
    }
    
    // ============ PROPOSAL MANAGEMENT ============
    
    /**
     * @dev Создание нового предложения
     * @param proposalType Тип предложения
     * @param description Описание предложения
     * @param targetAddress Целевой адрес (стартап или участник)
     * @param amount Сумма (для инвестиций)
     * @return proposalId ID созданного предложения
     */
    function createProposal(
        ProposalType proposalType,
        string calldata description,
        address targetAddress,
        uint256 amount
    ) external onlyMember returns (uint256) {
        proposalCounter++;
        uint256 proposalId = proposalCounter;
        
        proposals[proposalId] = Proposal({
            id: proposalId,
            proposalType: proposalType,
            proposer: msg.sender,
            description: description,
            targetAddress: targetAddress,
            amount: amount,
            createdAt: block.timestamp,
            isActive: true
        });
        
        emit ProposalCreated(proposalId, msg.sender, proposalType);
        return proposalId;
    }
    
    /**
     * @dev Отмена предложения (только создатель)
     * @param proposalId ID предложения
     */
    function cancelProposal(uint256 proposalId) external {
        Proposal storage proposal = proposals[proposalId];
        require(proposal.proposer == msg.sender, "Only proposer can cancel");
        require(proposal.isActive, "Proposal not active");
        
        proposal.isActive = false;
        emit ProposalCancelled(proposalId);
    }
    
    /**
     * @dev Получение информации о предложении
     * @param proposalId ID предложения
     */
    function getProposal(uint256 proposalId) external view returns (Proposal memory) {
        return proposals[proposalId];
    }
    
    // ============ VOTING MANAGEMENT ============
    
    /**
     * @dev Инициализация голосования для предложения
     * @param proposalId ID предложения
     * @param duration Длительность голосования в секундах
     * @param quorumType Тип механизма достижения кворума
     * @param priority Приоритет голосования
     * @return votingId ID созданного голосования
     */
    function initiateVoting(
        uint256 proposalId,
        uint256 duration,
        QuorumType quorumType,
        uint256 priority
    ) external onlyMember validProposalTypeForQuorum(proposals[proposalId].proposalType, quorumType) 
    returns (uint256) {
        require(proposals[proposalId].isActive, "Proposal not active");
        require(duration > 0, "Duration must be positive");
        
        votingCounter++;
        uint256 votingId = votingCounter;
        
        Voting storage newVoting = votings[votingId];
        newVoting.id = votingId;
        newVoting.proposalId = proposalId;
        newVoting.initiator = msg.sender;
        newVoting.startTime = block.timestamp;
        newVoting.endTime = block.timestamp + duration;
        newVoting.status = VoteStatus.Active;
        newVoting.quorumType = quorumType;
        newVoting.priority = priority;
        
        emit VotingInitiated(votingId, proposalId, newVoting.endTime);
        return votingId;
    }
    
    /**
     * @dev Голосование в активном голосовании
     * @param votingId ID голосования
     * @param option Выбор (Yes/No)
     * @param tokenAmount Количество токенов для голосования
     */
    function castVote(
        uint256 votingId,
        VoteOption option,
        uint256 tokenAmount
    ) external onlyMember nonReentrant {
        Voting storage voting = votings[votingId];
        
        require(voting.status == VoteStatus.Active, "Voting not active");
        require(block.timestamp < voting.endTime, "Voting ended");
        require(option == VoteOption.Yes || option == VoteOption.No, "Invalid vote option");
        require(voting.voterChoice[msg.sender] == VoteOption.None, "Already voted");
        require(tokenAmount > 0, "Must vote with tokens");
        
        // Проверка баланса и перевод токенов
        require(profiToken.balanceOf(msg.sender) >= tokenAmount, "Insufficient balance");
        require(profiToken.transferFrom(msg.sender, address(this), tokenAmount), "Transfer failed");
        
        uint256 votes = tokenAmount / VOTES_PER_PROFI;
        require(votes > 0, "Insufficient tokens for vote");
        
        voting.voterTokens[msg.sender] = tokenAmount;
        voting.voterChoice[msg.sender] = option;
        voting.voters.push(msg.sender);
        
        if (option == VoteOption.Yes) {
            voting.yesVotes += votes;
        } else {
            voting.noVotes += votes;
        }
        
        voting.totalVotingPower += votes;
        
        emit VoteCast(votingId, msg.sender, option, votes);
    }
    
    /**
     * @dev Делегирование голоса через wrap-токены
     * @param votingId ID голосования
     * @param delegatee Адрес делегата (должен быть участником DAO)
     * @param rtkAmount Количество RTK токенов
     */
    function delegateVote(
        uint256 votingId,
        address delegatee,
        uint256 rtkAmount
    ) external nonReentrant {
        Voting storage voting = votings[votingId];
        
        require(voting.status == VoteStatus.Active, "Voting not active");
        require(block.timestamp < voting.endTime, "Voting ended");
        require(daoMembers[delegatee].isActive, "Delegatee must be DAO member");
        require(rtkAmount > 0, "Must delegate with tokens");
        
        // Проверка баланса RTK и перевод токенов
        require(rtkToken.balanceOf(msg.sender) >= rtkAmount, "Insufficient RTK balance");
        require(rtkToken.transferFrom(msg.sender, address(this), rtkAmount), "RTK transfer failed");
        
        // Конвертация RTK в эквивалент PROFI
        uint256 profiEquivalent = (rtkAmount * rtkToken.conversionRateNumerator()) / rtkToken.conversionRateDenominator();
        uint256 votes = profiEquivalent / VOTES_PER_PROFI;
        require(votes > 0, "Insufficient tokens for delegation");
        
        // Создание записи о делегировании
        votingDelegations[votingId].push(Delegation({
            delegator: msg.sender,
            delegatee: delegatee,
            amount: rtkAmount,
            votingId: votingId,
            createdAt: block.timestamp
        }));
        
        userDelegations[msg.sender][votingId] += rtkAmount;
        
        // Увеличение голосов делегата
        if (voting.voterChoice[delegatee] == VoteOption.None) {
            voting.voters.push(delegatee);
            voting.voterChoice[delegatee] = VoteOption.Yes; // Делегирование всегда за "Да"
        }
        voting.voterTokens[delegatee] += profiEquivalent;
        voting.yesVotes += votes;
        voting.totalVotingPower += votes;
        
        emit DelegationCreated(msg.sender, delegatee, rtkAmount, votingId);
        emit VoteCast(votingId, delegatee, VoteOption.Yes, votes);
    }
    
    /**
     * @dev Завершение голосования и подсчет результатов
     * @param votingId ID голосования
     */
    function finalizeVoting(uint256 votingId) external nonReentrant {
        Voting storage voting = votings[votingId];
        
        require(voting.status == VoteStatus.Active, "Voting not active");
        require(block.timestamp >= voting.endTime, "Voting still active");
        
        bool passed = _checkQuorum(voting);
        
        if (passed) {
            voting.status = VoteStatus.Passed;
            _executeProposal(voting.proposalId);
        } else {
            voting.status = VoteStatus.Rejected;
        }
        
        emit VotingCompleted(votingId, voting.status);
    }
    
    /**
     * @dev Отмена голосования и возврат токенов (только инициатор)
     * @param votingId ID голосования
     */
    function cancelVoting(uint256 votingId) external nonReentrant {
        Voting storage voting = votings[votingId];
        
        require(voting.initiator == msg.sender, "Only initiator can cancel");
        require(voting.status == VoteStatus.Active, "Voting not active");
        
        voting.status = VoteStatus.Cancelled;
        
        // Возврат токенов всем голосовавшим
        for (uint256 i = 0; i < voting.voters.length; i++) {
            address voter = voting.voters[i];
            uint256 tokenAmount = voting.voterTokens[voter];
            if (tokenAmount > 0) {
                require(profiToken.transfer(voter, tokenAmount), "Token return failed");
                emit TokensReturned(votingId, voter, tokenAmount);
            }
        }
        
        // Возврат RTK токенов делегаторам
        Delegation[] storage delegations = votingDelegations[votingId];
        for (uint256 i = 0; i < delegations.length; i++) {
            require(rtkToken.transfer(delegations[i].delegator, delegations[i].amount), "RTK return failed");
        }
        
        emit VotingCompleted(votingId, VoteStatus.Cancelled);
    }
    
    /**
     * @dev Проверка достижения кворума
     * @param voting Хранилище данных голосования
     * @return bool Результат проверки кворума
     */
    function _checkQuorum(Voting storage voting) internal view returns (bool) {
        uint256 totalVotes = voting.yesVotes + voting.noVotes;
        if (totalVotes == 0) return false;
        
        if (voting.quorumType == QuorumType.SimpleMajority) {
            return voting.yesVotes > (totalVotes / 2);
        } else if (voting.quorumType == QuorumType.SuperMajority) {
            return (voting.yesVotes * 3) >= (totalVotes * 2);
        } else {
            // WeightedVotes - просто большинство от общего веса
            return voting.yesVotes > voting.noVotes;
        }
    }
    
    /**
     * @dev Выполнение принятого предложения
     * @param proposalId ID предложения
     */
    function _executeProposal(uint256 proposalId) internal {
        Proposal storage proposal = proposals[proposalId];
        
        if (proposal.proposalType == ProposalType.AddMember) {
            _addMember(proposal.targetAddress);
        } else if (proposal.proposalType == ProposalType.RemoveMember) {
            daoMembers[proposal.targetAddress].isActive = false;
            emit MemberRemoved(proposal.targetAddress);
        }
        // Другие типы предложений требуют дополнительной логики
    }
    
    /**
     * @dev Получение информации о голосовании
     * @param votingId ID голосования
     */
    function getVoting(uint256 votingId) external view returns (
        uint256 id,
        uint256 proposalId,
        address initiator,
        uint256 startTime,
        uint256 endTime,
        VoteStatus status,
        QuorumType quorumType,
        uint256 priority,
        uint256 yesVotes,
        uint256 noVotes,
        uint256 totalVotingPower
    ) {
        Voting storage v = votings[votingId];
        return (
            v.id,
            v.proposalId,
            v.initiator,
            v.startTime,
            v.endTime,
            v.status,
            v.quorumType,
            v.priority,
            v.yesVotes,
            v.noVotes,
            v.totalVotingPower
        );
    }
    
    /**
     * @dev Получение делегирований для голосования
     * @param votingId ID голосования
     * @return Массив делегирований
     */
    function getDelegations(uint256 votingId) external view returns (Delegation[] memory) {
        return votingDelegations[votingId];
    }
    
    /**
     * @dev Получение активных голосований
     * @return Массив ID активных голосований
     */
    function getActiveVotings() external view returns (uint256[] memory) {
        uint256 count = 0;
        for (uint256 i = 1; i <= votingCounter; i++) {
            if (votings[i].status == VoteStatus.Active) {
                count++;
            }
        }
        
        uint256[] memory activeVotings = new uint256[](count);
        uint256 index = 0;
        for (uint256 i = 1; i <= votingCounter; i++) {
            if (votings[i].status == VoteStatus.Active) {
                activeVotings[index] = i;
                index++;
            }
        }
        return activeVotings;
    }
    
    /**
     * @dev Получение всех голосований
     * @return Массив ID всех голосований
     */
    function getAllVotings() external view returns (uint256[] memory) {
        uint256[] memory allVotings = new uint256[](votingCounter);
        for (uint256 i = 1; i <= votingCounter; i++) {
            allVotings[i - 1] = i;
        }
        return allVotings;
    }
    
    /**
     * @dev Получение голоса пользователя в голосовании
     * @param votingId ID голосования
     * @param voter Адрес голосовавшего
     * @return Выбор голосовавшего и количество токенов
     */
    function getUserVote(uint256 votingId, address voter) external view returns (VoteOption, uint256) {
        Voting storage v = votings[votingId];
        return (v.voterChoice[voter], v.voterTokens[voter]);
    }
}
