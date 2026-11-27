// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable2Step, Ownable} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// @title UploraEscrow
/// @notice Holds campaign budgets for Uplora quests and pays rewards in two stages:
///         COMPLETION (first qualifying on-chain action) and RETENTION (a qualifying
///         repeat action after the campaign's retention window).
///
/// Budget model (per campaign, all in the campaign token):
///   deposited  funds put in, net of the platform fee
///   paid       rewards already transferred to users
///   reserved   retention rewards owed to users who claimed COMPLETION but not yet RETENTION
///   withdrawn  unused budget refunded to the campaign owner
///   available  = deposited - paid - reserved - withdrawn
///
/// A COMPLETION claim needs `rewardPerUser` available: it pays the completion share and
/// reserves the retention share, so a user who completes is always able to collect the
/// rest. The budget can therefore never be overspent.
///
/// Trust model: a single verifier key signs claims after checking on-chain activity
/// off-chain. The admin can rotate that key, change the fee for future funding and
/// allow tokens. The admin can never move campaign funds.
contract UploraEscrow is EIP712, Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Stage {
        COMPLETION,
        RETENTION
    }

    struct Campaign {
        address owner;
        address token;
        uint128 rewardPerUser;
        uint16 completionBps; // share of rewardPerUser paid on COMPLETION
        bool paused;
        uint64 startTime;
        uint64 endTime;
        uint64 retentionWindow; // seconds, enforced by the verifier; also extends the claim period
        uint32 maxParticipants; // 0 = unlimited
        uint32 completions;
        uint32 retentions;
        bytes32 actionConfigHash;
        uint256 deposited;
        uint256 paid;
        uint256 reserved;
        uint256 withdrawn;
        uint256 feesPaid;
    }

    bytes32 public constant CLAIM_TYPEHASH =
        keccak256("Claim(uint256 campaignId,address user,uint8 stage,uint256 amount,uint256 deadline)");

    uint16 public constant MAX_FEE_BPS = 1_000; // 10%
    uint16 public constant BPS = 10_000;
    /// @notice Time after a claim period closes during which signed claims can still land.
    uint64 public constant CLAIM_GRACE = 1 days;

    address public verifier;
    address public treasury;
    uint16 public feeBps;
    uint256 public campaignCount;

    mapping(address => bool) public allowedToken;
    mapping(uint256 => Campaign) internal _campaigns;
    /// campaignId => user => stage => claimed
    mapping(uint256 => mapping(address => mapping(Stage => bool))) public claimed;

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed owner,
        address indexed token,
        uint256 rewardPerUser,
        uint16 completionBps,
        uint64 startTime,
        uint64 endTime,
        uint64 retentionWindow,
        uint32 maxParticipants,
        bytes32 actionConfigHash,
        string metadata
    );
    event CampaignMetadataUpdated(uint256 indexed campaignId, bytes32 actionConfigHash, string metadata);
    event CampaignFunded(uint256 indexed campaignId, address indexed from, uint256 gross, uint256 fee, uint256 net);
    event CampaignPaused(uint256 indexed campaignId, bool paused);
    event CampaignEnded(uint256 indexed campaignId, uint64 endTime);
    event CampaignExtended(uint256 indexed campaignId, uint64 endTime, uint32 maxParticipants);
    event RewardClaimed(uint256 indexed campaignId, address indexed user, Stage indexed stage, uint256 amount);
    event Refunded(uint256 indexed campaignId, address indexed to, uint256 amount, uint256 releasedReserve);
    event VerifierUpdated(address indexed previous, address indexed current);
    event TreasuryUpdated(address indexed previous, address indexed current);
    event FeeUpdated(uint16 previous, uint16 current);
    event TokenAllowed(address indexed token, bool allowed);

    error NotCampaignOwner();
    error InvalidParams();
    error TokenNotAllowed();
    error UnknownCampaign();
    error CampaignNotActive();
    error CampaignIsPaused();
    error ClaimPeriodClosed();
    error SignatureExpired();
    error InvalidSignature();
    error AlreadyClaimed();
    error CompletionRequired();
    error WrongAmount();
    error MaxParticipantsReached();
    error BudgetExhausted();
    error RefundTooEarly();
    error NothingToRefund();

    constructor(address admin, address verifier_, address treasury_, uint16 feeBps_)
        EIP712("Uplora", "1")
        Ownable(admin)
    {
        if (verifier_ == address(0) || treasury_ == address(0) || feeBps_ > MAX_FEE_BPS) revert InvalidParams();
        verifier = verifier_;
        treasury = treasury_;
        feeBps = feeBps_;
        emit VerifierUpdated(address(0), verifier_);
        emit TreasuryUpdated(address(0), treasury_);
        emit FeeUpdated(0, feeBps_);
    }

    // ---------------------------------------------------------------------
    // Campaign owner
    // ---------------------------------------------------------------------

    struct CreateParams {
        address token;
        uint128 rewardPerUser;
        uint16 completionBps;
        uint64 startTime;
        uint64 endTime;
        uint64 retentionWindow;
        uint32 maxParticipants;
        bytes32 actionConfigHash;
        string metadata;
        uint256 initialFunding; // gross amount, fee is taken from it
    }

    function createCampaign(CreateParams calldata p) external nonReentrant returns (uint256 id) {
        if (!allowedToken[p.token]) revert TokenNotAllowed();
        if (
            p.rewardPerUser == 0 || p.completionBps == 0 || p.completionBps > BPS || p.endTime <= p.startTime
                || p.endTime <= block.timestamp
        ) revert InvalidParams();

        id = ++campaignCount;
        Campaign storage c = _campaigns[id];
        c.owner = msg.sender;
        c.token = p.token;
        c.rewardPerUser = p.rewardPerUser;
        c.completionBps = p.completionBps;
        c.startTime = p.startTime;
        c.endTime = p.endTime;
        c.retentionWindow = p.retentionWindow;
        c.maxParticipants = p.maxParticipants;
        c.actionConfigHash = p.actionConfigHash;

        emit CampaignCreated(
            id,
            msg.sender,
            p.token,
            p.rewardPerUser,
            p.completionBps,
            p.startTime,
            p.endTime,
            p.retentionWindow,
            p.maxParticipants,
            p.actionConfigHash,
            p.metadata
        );

        if (p.initialFunding > 0) _fund(id, c, p.initialFunding);
    }

    /// @notice Add budget to a campaign that has not ended. Anyone may top up; the fee applies.
    function topUp(uint256 id, uint256 amount) external nonReentrant {
        Campaign storage c = _existing(id);
        if (block.timestamp >= c.endTime) revert CampaignNotActive();
        if (amount == 0) revert InvalidParams();
        _fund(id, c, amount);
    }

    function setPaused(uint256 id, bool paused_) external {
        Campaign storage c = _owned(id);
        c.paused = paused_;
        emit CampaignPaused(id, paused_);
    }

    /// @notice End the campaign now. New completions stop; earned retention rewards stay claimable.
    function endCampaign(uint256 id) external {
        Campaign storage c = _owned(id);
        if (block.timestamp >= c.endTime) revert CampaignNotActive();
        c.endTime = uint64(block.timestamp);
        emit CampaignEnded(id, c.endTime);
    }

    /// @notice Extend the end time and/or raise the participant cap. Reward terms cannot change.
    function extendCampaign(uint256 id, uint64 newEndTime, uint32 newMaxParticipants) external {
        Campaign storage c = _owned(id);
        if (block.timestamp >= c.endTime) revert CampaignNotActive();
        if (newEndTime < c.endTime) revert InvalidParams();
        if (newMaxParticipants != 0 && (c.maxParticipants == 0 || newMaxParticipants < c.maxParticipants)) {
            revert InvalidParams();
        }
        c.endTime = newEndTime;
        c.maxParticipants = newMaxParticipants;
        emit CampaignExtended(id, newEndTime, newMaxParticipants);
    }

    /// @notice Update off-chain-facing metadata (title, description, action config). Allowed until any claim exists,
    ///         so users are never verified against rules different from the ones they saw.
    function updateMetadata(uint256 id, bytes32 actionConfigHash, string calldata metadata) external {
        Campaign storage c = _owned(id);
        if (c.completions > 0) revert InvalidParams();
        c.actionConfigHash = actionConfigHash;
        emit CampaignMetadataUpdated(id, actionConfigHash, metadata);
    }

    /// @notice Refund unused budget to the owner.
    ///         After end + CLAIM_GRACE: everything not paid or reserved.
    ///         After end + retentionWindow + CLAIM_GRACE: unclaimed retention reserves too.
    function refund(uint256 id) external nonReentrant returns (uint256 amount) {
        Campaign storage c = _owned(id);
        if (block.timestamp < uint256(c.endTime) + CLAIM_GRACE) revert RefundTooEarly();

        uint256 released;
        if (block.timestamp >= _retentionClose(c)) {
            released = c.reserved;
            c.reserved = 0;
        }
        amount = _available(c);
        if (amount == 0) revert NothingToRefund();
        c.withdrawn += amount;
        emit Refunded(id, msg.sender, amount, released);
        IERC20(c.token).safeTransfer(msg.sender, amount);
    }

    // ---------------------------------------------------------------------
    // Users
    // ---------------------------------------------------------------------

    /// @notice Claim a reward with a verifier signature. Anyone may submit; funds always go to `user`.
    function claim(uint256 id, address user, Stage stage, uint256 amount, uint256 deadline, bytes calldata signature)
        external
        nonReentrant
    {
        Campaign storage c = _existing(id);
        if (block.timestamp > deadline) revert SignatureExpired();
        if (claimed[id][user][stage]) revert AlreadyClaimed();

        bytes32 digest =
            _hashTypedDataV4(keccak256(abi.encode(CLAIM_TYPEHASH, id, user, uint8(stage), amount, deadline)));
        if (ECDSA.recover(digest, signature) != verifier) revert InvalidSignature();

        uint256 completionAmount = (uint256(c.rewardPerUser) * c.completionBps) / BPS;
        uint256 retentionAmount = uint256(c.rewardPerUser) - completionAmount;

        if (stage == Stage.COMPLETION) {
            if (amount != completionAmount) revert WrongAmount();
            if (c.paused) revert CampaignIsPaused();
            if (block.timestamp < c.startTime) revert CampaignNotActive();
            if (block.timestamp > uint256(c.endTime) + CLAIM_GRACE) revert ClaimPeriodClosed();
            if (c.maxParticipants != 0 && c.completions >= c.maxParticipants) revert MaxParticipantsReached();
            if (_available(c) < c.rewardPerUser) revert BudgetExhausted();

            claimed[id][user][Stage.COMPLETION] = true;
            c.completions += 1;
            c.paid += completionAmount;
            c.reserved += retentionAmount;
        } else {
            if (amount != retentionAmount) revert WrongAmount();
            if (!claimed[id][user][Stage.COMPLETION]) revert CompletionRequired();
            if (block.timestamp >= _retentionClose(c)) revert ClaimPeriodClosed();
            // reserve may have been released by a refund only after _retentionClose, so this cannot underflow here

            claimed[id][user][Stage.RETENTION] = true;
            c.retentions += 1;
            c.reserved -= retentionAmount;
            c.paid += retentionAmount;
        }

        emit RewardClaimed(id, user, stage, amount);
        if (amount > 0) IERC20(c.token).safeTransfer(user, amount);
    }

    // ---------------------------------------------------------------------
    // Admin (never touches campaign funds)
    // ---------------------------------------------------------------------

    function setVerifier(address v) external onlyOwner {
        if (v == address(0)) revert InvalidParams();
        emit VerifierUpdated(verifier, v);
        verifier = v;
    }

    function setTreasury(address t) external onlyOwner {
        if (t == address(0)) revert InvalidParams();
        emit TreasuryUpdated(treasury, t);
        treasury = t;
    }

    function setFeeBps(uint16 f) external onlyOwner {
        if (f > MAX_FEE_BPS) revert InvalidParams();
        emit FeeUpdated(feeBps, f);
        feeBps = f;
    }

    function setTokenAllowed(address token, bool allowed) external onlyOwner {
        if (token == address(0)) revert InvalidParams();
        allowedToken[token] = allowed;
        emit TokenAllowed(token, allowed);
    }

    // ---------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------

    function getCampaign(uint256 id) external view returns (Campaign memory) {
        return _campaigns[id];
    }

    function available(uint256 id) external view returns (uint256) {
        return _available(_campaigns[id]);
    }

    function stageAmounts(uint256 id) external view returns (uint256 completion, uint256 retention) {
        Campaign storage c = _campaigns[id];
        completion = (uint256(c.rewardPerUser) * c.completionBps) / BPS;
        retention = uint256(c.rewardPerUser) - completion;
    }

    function domainSeparator() external view returns (bytes32) {
        return _domainSeparatorV4();
    }

    // ---------------------------------------------------------------------
    // Internal
    // ---------------------------------------------------------------------

    function _fund(uint256 id, Campaign storage c, uint256 gross) internal {
        uint256 fee = (gross * feeBps) / BPS;
        uint256 net = gross - fee;
        c.deposited += net;
        c.feesPaid += fee;
        emit CampaignFunded(id, msg.sender, gross, fee, net);

        IERC20(c.token).safeTransferFrom(msg.sender, address(this), gross);
        if (fee > 0) IERC20(c.token).safeTransfer(treasury, fee);
    }

    function _available(Campaign storage c) internal view returns (uint256) {
        return c.deposited - c.paid - c.reserved - c.withdrawn;
    }

    function _retentionClose(Campaign storage c) internal view returns (uint256) {
        return uint256(c.endTime) + c.retentionWindow + CLAIM_GRACE;
    }

    function _existing(uint256 id) internal view returns (Campaign storage c) {
        c = _campaigns[id];
        if (c.owner == address(0)) revert UnknownCampaign();
    }

    function _owned(uint256 id) internal view returns (Campaign storage c) {
        c = _existing(id);
        if (c.owner != msg.sender) revert NotCampaignOwner();
    }
}
