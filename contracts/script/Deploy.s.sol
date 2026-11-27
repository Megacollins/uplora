// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {UploraEscrow} from "../src/UploraEscrow.sol";

/// Usage (QIE mainnet):
///   ADMIN=0x.. VERIFIER=0x.. TREASURY=0x.. FEE_BPS=500 \
///   forge script script/Deploy.s.sol --rpc-url qie --broadcast --private-key $DEPLOYER_KEY
contract Deploy is Script {
    /// QUSDC on QIE mainnet (verified, 6 decimals)
    address constant QUSDC = 0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5;

    function run() external {
        address admin = vm.envAddress("ADMIN");
        address verifier = vm.envAddress("VERIFIER");
        address treasury = vm.envAddress("TREASURY");
        uint16 feeBps = uint16(vm.envUint("FEE_BPS"));

        vm.startBroadcast();
        UploraEscrow escrow = new UploraEscrow(msg.sender, verifier, treasury, feeBps);
        escrow.setTokenAllowed(QUSDC, true);
        if (admin != msg.sender) escrow.transferOwnership(admin); // admin must call acceptOwnership()
        vm.stopBroadcast();

        console2.log("UploraEscrow:", address(escrow));
        console2.log("deploy block:", block.number);
    }
}
