// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {MockUSDC} from "../src/MockUSDC.sol";
import {CiroProtocol} from "../src/CiroProtocol.sol";

/// Kullanım (contracts klasöründe, .env doldurulmuş olarak):
///   forge script script/Deploy.s.sol --rpc-url monad_testnet --broadcast
contract Deploy is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);

        vm.startBroadcast(pk);
        MockUSDC usdc = new MockUSDC();
        CiroProtocol ciro = new CiroProtocol(IERC20(address(usdc)));
        ciro.addFinancier(deployer);
        usdc.faucet(); // deployer'a demo bakiyesi
        vm.stopBroadcast();

        console.log("MockUSDC     :", address(usdc));
        console.log("CiroProtocol :", address(ciro));
        console.log("Deployer     :", deployer);

        string memory obj = "deployment";
        vm.serializeUint(obj, "chainId", block.chainid);
        vm.serializeAddress(obj, "deployer", deployer);
        vm.serializeUint(obj, "deployBlock", block.number);
        vm.serializeAddress(obj, "MockUSDC", address(usdc));
        string memory json = vm.serializeAddress(obj, "CiroProtocol", address(ciro));
        vm.writeJson(json, "./deployments/monad-testnet.json");
    }
}
