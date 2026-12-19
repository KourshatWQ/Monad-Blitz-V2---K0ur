// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MockUSDC
/// @notice Demo için 6 ondalıklı sahte USDC. Herkes faucet() ile 10.000 mUSDC alabilir.
contract MockUSDC is ERC20 {
    uint256 public constant FAUCET_AMOUNT = 10_000 * 1e6;

    constructor() ERC20("Mock USDC", "mUSDC") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    /// @notice Çağırana 10.000 mUSDC basar (yalnızca demo / testnet).
    function faucet() external {
        _mint(msg.sender, FAUCET_AMOUNT);
    }
}
