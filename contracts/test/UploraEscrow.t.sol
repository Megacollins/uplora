// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {UploraEscrow} from "../src/UploraEscrow.sol";

contract MockUSD is ERC20 {
    constructor() ERC20("Mock QUSDC", "QUSDC") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amt) external {
        _mint(to, amt);
    }
}

contract UploraEscrowTest is Test {
    UploraEscrow escrow;
    MockUSD usd;

    address admin = makeAddr("admin");
    address treasury = makeAddr("treasury");
    address dapp = makeAddr("dapp");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    uint256 verifierKey = 0xA11CE;
    address verifier;

    uint16 constant FEE = 500; // 5%
    uint128 constant REWARD = 10e6; // 10 QUSDC per user
    uint256 constant COMPLETION = 3e6; // 30%
    uint256 constant RETENTION = 7e6; // 70%
    uint64 constant WINDOW = 1 days;

    bytes32 constant CLAIM_TYPEHASH =
        keccak256("Claim(uint256 campaignId,address user,uint8 stage,uint256 amount,uint256 deadline)");

    function setUp() public {
        vm.warp(1_800_000_000);
        verifier = vm.addr(verifierKey);
        escrow = new UploraEscrow(admin, verifier, treasury, FEE);
        usd = new MockUSD();
        vm.prank(admin);
        escrow.setTokenAllowed(address(usd), true);
        usd.mint(dapp, 1_000_000e6);
        vm.prank(dapp);
        usd.approve(address(escrow), type(uint256).max);
    }

    // ------------------------------------------------------------------ helpers

    function _create(uint256 gross, uint32 maxP) internal returns (uint256 id) {
        UploraEscrow.CreateParams memory p = UploraEscrow.CreateParams({
            token: address(usd),
            rewardPerUser: REWARD,
            completionBps: 3_000,
            startTime: uint64(block.timestamp),
            endTime: uint64(block.timestamp + 7 days),
            retentionWindow: WINDOW,
            maxParticipants: maxP,
            actionConfigHash: keccak256("qiedex-swap"),
            metadata: '{"title":"Test"}',
            initialFunding: gross
        });
        vm.prank(dapp);
        id = escrow.createCampaign(p);
    }

    function _sign(uint256 key, address target, uint256 chainId, uint256 id, address user, uint8 stage, uint256 amt, uint256 deadline)
        internal
        pure
        returns (bytes memory)
    {
        bytes32 domain = keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
                keccak256("Uplora"),
                keccak256("1"),
                chainId,
                target
            )
        );
        bytes32 structHash = keccak256(abi.encode(CLAIM_TYPEHASH, id, user, stage, amt, deadline));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, keccak256(abi.encodePacked("\x19\x01", domain, structHash)));
        return abi.encodePacked(r, s, v);
    }

    function _sig(uint256 id, address user, UploraEscrow.Stage stage, uint256 amt, uint256 deadline)
        internal
        view
        returns (bytes memory)
    {
        return _sign(verifierKey, address(escrow), block.chainid, id, user, uint8(stage), amt, deadline);
    }

    function _claim(uint256 id, address user, UploraEscrow.Stage stage, uint256 amt) internal {
        uint256 deadline = block.timestamp + 1 hours;
        escrow.claim(id, user, stage, amt, deadline, _sig(id, user, stage, amt, deadline));
    }

    // ------------------------------------------------------------------ tests

    function test_feeAccounting() public {
        uint256 id = _create(100e6, 0);
        assertEq(usd.balanceOf(treasury), 5e6, "fee to treasury");
        assertEq(usd.balanceOf(address(escrow)), 95e6, "net in escrow");
        UploraEscrow.Campaign memory c = escrow.getCampaign(id);
        assertEq(c.deposited, 95e6);
        assertEq(c.feesPaid, 5e6);

        vm.expectRevert(UploraEscrow.InvalidParams.selector);
        escrow.topUp(id, 0);
    }

    function test_topUpAppliesFee() public {
        uint256 id = _create(100e6, 0);
        vm.prank(dapp);
        escrow.topUp(id, 20e6);
        assertEq(usd.balanceOf(treasury), 6e6);
        assertEq(escrow.available(id), 95e6 + 19e6);
    }

    function test_happyPath_bothStages() public {
        uint256 id = _create(100e6, 0);

        _claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);
        assertEq(usd.balanceOf(alice), COMPLETION);
        UploraEscrow.Campaign memory c = escrow.getCampaign(id);
        assertEq(c.reserved, RETENTION, "retention reserved");
        assertEq(escrow.available(id), 95e6 - REWARD);

        vm.warp(block.timestamp + WINDOW + 1);
        _claim(id, alice, UploraEscrow.Stage.RETENTION, RETENTION);
        assertEq(usd.balanceOf(alice), REWARD);

        c = escrow.getCampaign(id);
        assertEq(c.completions, 1);
        assertEq(c.retentions, 1);
        assertEq(c.reserved, 0);
        assertEq(c.paid, REWARD);
    }

    function test_relayerCanSubmit_fundsGoToUser() public {
        uint256 id = _create(100e6, 0);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory sig = _sig(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline);
        vm.prank(bob);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);
        assertEq(usd.balanceOf(alice), COMPLETION);
        assertEq(usd.balanceOf(bob), 0);
    }

    function test_revert_doubleClaim() public {
        uint256 id = _create(100e6, 0);
        _claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);
        uint256 deadline = block.timestamp + 2 hours; // fresh signature, same stage
        bytes memory sig = _sig(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline);
        vm.expectRevert(UploraEscrow.AlreadyClaimed.selector);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);
    }

    function test_revert_replayedSignature() public {
        uint256 id = _create(100e6, 0);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory sig = _sig(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);

        // same signature replayed
        vm.expectRevert(UploraEscrow.AlreadyClaimed.selector);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);

        // same signature for another user
        vm.expectRevert(UploraEscrow.InvalidSignature.selector);
        escrow.claim(id, bob, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);

        // same signature on another campaign
        uint256 id2 = _create(100e6, 0);
        vm.expectRevert(UploraEscrow.InvalidSignature.selector);
        escrow.claim(id2, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);

        // completion signature reused for retention stage
        vm.warp(block.timestamp + WINDOW);
        vm.expectRevert(UploraEscrow.InvalidSignature.selector);
        escrow.claim(id, alice, UploraEscrow.Stage.RETENTION, COMPLETION, deadline + WINDOW, sig);
    }

    function test_revert_expiredSignature() public {
        uint256 id = _create(100e6, 0);
        uint256 deadline = block.timestamp + 10 minutes;
        bytes memory sig = _sig(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline);
        vm.warp(deadline + 1);
        vm.expectRevert(UploraEscrow.SignatureExpired.selector);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);
    }

    function test_revert_wrongChainInSignature() public {
        uint256 id = _create(100e6, 0);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory sig =
            _sign(verifierKey, address(escrow), 1, id, alice, uint8(UploraEscrow.Stage.COMPLETION), COMPLETION, deadline);
        vm.expectRevert(UploraEscrow.InvalidSignature.selector);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);
    }

    function test_revert_wrongContractInSignature() public {
        uint256 id = _create(100e6, 0);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory sig = _sign(
            verifierKey, address(0xBEEF), block.chainid, id, alice, uint8(UploraEscrow.Stage.COMPLETION), COMPLETION, deadline
        );
        vm.expectRevert(UploraEscrow.InvalidSignature.selector);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);
    }

    function test_revert_nonVerifierSigner() public {
        uint256 id = _create(100e6, 0);
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory sig =
            _sign(0xBAD, address(escrow), block.chainid, id, alice, uint8(UploraEscrow.Stage.COMPLETION), COMPLETION, deadline);
        vm.expectRevert(UploraEscrow.InvalidSignature.selector);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);
    }

    function test_revert_wrongAmount() public {
        uint256 id = _create(100e6, 0);
        vm.expectRevert(UploraEscrow.WrongAmount.selector);
        this.claimExternal(id, alice, UploraEscrow.Stage.COMPLETION, REWARD);
    }

    function claimExternal(uint256 id, address user, UploraEscrow.Stage stage, uint256 amt) external {
        _claim(id, user, stage, amt);
    }

    function test_revert_retentionBeforeCompletion() public {
        uint256 id = _create(100e6, 0);
        vm.warp(block.timestamp + WINDOW + 1);
        vm.expectRevert(UploraEscrow.CompletionRequired.selector);
        this.claimExternal(id, alice, UploraEscrow.Stage.RETENTION, RETENTION);
    }

    function test_budgetExhaustion() public {
        // 21.05 QUSDC gross -> 19.9975 net: enough for one user (10), not two (20)
        uint256 id = _create(21_050_000, 0);
        _claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);
        vm.expectRevert(UploraEscrow.BudgetExhausted.selector);
        this.claimExternal(id, bob, UploraEscrow.Stage.COMPLETION, COMPLETION);

        // alice's retention reward is still guaranteed
        vm.warp(block.timestamp + WINDOW + 1);
        _claim(id, alice, UploraEscrow.Stage.RETENTION, RETENTION);
        assertEq(usd.balanceOf(alice), REWARD);
    }

    function test_maxParticipants() public {
        uint256 id = _create(100e6, 1);
        _claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);
        vm.expectRevert(UploraEscrow.MaxParticipantsReached.selector);
        this.claimExternal(id, bob, UploraEscrow.Stage.COMPLETION, COMPLETION);
    }

    function test_pause_blocksCompletion_allowsRetention() public {
        uint256 id = _create(100e6, 0);
        _claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);

        vm.prank(dapp);
        escrow.setPaused(id, true);
        vm.expectRevert(UploraEscrow.CampaignIsPaused.selector);
        this.claimExternal(id, bob, UploraEscrow.Stage.COMPLETION, COMPLETION);

        // users who already completed keep their retention reward
        vm.warp(block.timestamp + WINDOW + 1);
        _claim(id, alice, UploraEscrow.Stage.RETENTION, RETENTION);

        vm.prank(dapp);
        escrow.setPaused(id, false);
        _claim(id, bob, UploraEscrow.Stage.COMPLETION, COMPLETION);
    }

    function test_revert_pauseByNonOwner() public {
        uint256 id = _create(100e6, 0);
        vm.prank(alice);
        vm.expectRevert(UploraEscrow.NotCampaignOwner.selector);
        escrow.setPaused(id, true);
    }

    function test_refund_beforeEnd_reverts() public {
        uint256 id = _create(100e6, 0);
        vm.prank(dapp);
        vm.expectRevert(UploraEscrow.RefundTooEarly.selector);
        escrow.refund(id);

        // ended but still inside the grace period
        vm.prank(dapp);
        escrow.endCampaign(id);
        vm.prank(dapp);
        vm.expectRevert(UploraEscrow.RefundTooEarly.selector);
        escrow.refund(id);
    }

    function test_refund_afterEnd_keepsReserves_thenReleases() public {
        uint256 id = _create(100e6, 0);
        _claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);

        vm.prank(dapp);
        escrow.endCampaign(id);
        vm.warp(block.timestamp + 1 days); // end + grace, retention window still open

        uint256 before = usd.balanceOf(dapp);
        vm.prank(dapp);
        uint256 refunded = escrow.refund(id);
        assertEq(refunded, 95e6 - REWARD, "unused budget only");
        assertEq(usd.balanceOf(dapp) - before, refunded);

        // alice can still claim retention after the refund
        _claim(id, alice, UploraEscrow.Stage.RETENTION, RETENTION);
        assertEq(usd.balanceOf(alice), REWARD);
        assertEq(usd.balanceOf(address(escrow)), 0);

        vm.prank(dapp);
        vm.expectRevert(UploraEscrow.NothingToRefund.selector);
        escrow.refund(id);
    }

    function test_refund_releasesUnclaimedReserveAfterRetentionClose() public {
        uint256 id = _create(100e6, 0);
        _claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);
        vm.prank(dapp);
        escrow.endCampaign(id);
        vm.warp(block.timestamp + WINDOW + 1 days); // retention claim period closed

        vm.prank(dapp);
        uint256 refunded = escrow.refund(id);
        assertEq(refunded, 95e6 - COMPLETION);

        vm.expectRevert(UploraEscrow.ClaimPeriodClosed.selector);
        this.claimExternal(id, alice, UploraEscrow.Stage.RETENTION, RETENTION);
    }

    function test_revert_refundByNonOwner() public {
        uint256 id = _create(100e6, 0);
        vm.warp(block.timestamp + 30 days);
        vm.prank(admin);
        vm.expectRevert(UploraEscrow.NotCampaignOwner.selector);
        escrow.refund(id);
    }

    function test_revert_completionAfterClaimPeriod() public {
        uint256 id = _create(100e6, 0);
        vm.warp(block.timestamp + 7 days + 1 days + 1);
        vm.expectRevert(UploraEscrow.ClaimPeriodClosed.selector);
        this.claimExternal(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);
    }

    function test_signerRotation() public {
        uint256 id = _create(100e6, 0);
        uint256 newKey = 0xB0B;

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        escrow.setVerifier(vm.addr(newKey));

        vm.prank(admin);
        escrow.setVerifier(vm.addr(newKey));

        // old signer rejected
        vm.expectRevert(UploraEscrow.InvalidSignature.selector);
        this.claimExternal(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);

        // new signer accepted
        uint256 deadline = block.timestamp + 1 hours;
        bytes memory sig =
            _sign(newKey, address(escrow), block.chainid, id, alice, uint8(UploraEscrow.Stage.COMPLETION), COMPLETION, deadline);
        escrow.claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig);
        assertEq(usd.balanceOf(alice), COMPLETION);
    }

    function test_adminCannotMoveFunds_feeCapped() public {
        _create(100e6, 0);
        vm.startPrank(admin);
        vm.expectRevert(UploraEscrow.InvalidParams.selector);
        escrow.setFeeBps(1_001);
        escrow.setFeeBps(1_000);
        vm.stopPrank();
        // escrow balance untouched by admin actions
        assertEq(usd.balanceOf(address(escrow)), 95e6);
    }

    function test_revert_disallowedToken() public {
        MockUSD other = new MockUSD();
        UploraEscrow.CreateParams memory p = UploraEscrow.CreateParams({
            token: address(other),
            rewardPerUser: REWARD,
            completionBps: 3_000,
            startTime: uint64(block.timestamp),
            endTime: uint64(block.timestamp + 1 days),
            retentionWindow: WINDOW,
            maxParticipants: 0,
            actionConfigHash: bytes32(0),
            metadata: "",
            initialFunding: 0
        });
        vm.expectRevert(UploraEscrow.TokenNotAllowed.selector);
        escrow.createCampaign(p);
    }

    function test_metadataLockedAfterFirstClaim() public {
        uint256 id = _create(100e6, 0);
        vm.prank(dapp);
        escrow.updateMetadata(id, keccak256("v2"), '{"title":"v2"}');
        _claim(id, alice, UploraEscrow.Stage.COMPLETION, COMPLETION);
        vm.prank(dapp);
        vm.expectRevert(UploraEscrow.InvalidParams.selector);
        escrow.updateMetadata(id, keccak256("v3"), "");
    }

    function testFuzz_neverOverspends(uint8 users, uint64 gross) public {
        gross = uint64(bound(gross, 10e6, 500e6));
        uint256 id = _create(gross, 0);
        uint256 n = bound(users, 1, 60);
        for (uint256 i; i < n; i++) {
            address u = address(uint160(0x1000 + i));
            uint256 deadline = block.timestamp + 1 hours;
            bytes memory sig = _sig(id, u, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline);
            try escrow.claim(id, u, UploraEscrow.Stage.COMPLETION, COMPLETION, deadline, sig) {} catch {}
        }
        vm.warp(block.timestamp + WINDOW + 1);
        for (uint256 i; i < n; i++) {
            address u = address(uint160(0x1000 + i));
            if (!escrow.claimed(id, u, UploraEscrow.Stage.COMPLETION)) continue;
            _claim(id, u, UploraEscrow.Stage.RETENTION, RETENTION);
        }
        UploraEscrow.Campaign memory c = escrow.getCampaign(id);
        assertLe(c.paid + c.reserved, c.deposited);
        assertEq(usd.balanceOf(address(escrow)), c.deposited - c.paid);
    }
}
