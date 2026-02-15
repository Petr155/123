// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ProfiToken
 * @dev Системный токен Professional стандарта ERC20
 * Общая капитализация: 100 000 токенов
 * Символ: PROFI
 * Десятичные знаки: 12
 */
contract ProfiToken is ERC20, Ownable {
    
    uint256 public constant INITIAL_SUPPLY = 100000 * (10 ** 12);
    uint256 public constant DECIMALS = 12;
    
    /**
     * @dev Конструктор контракта
     * @param initialHolders Массив начальных владельцев токенов
     * @param amounts Массив сумм для распределения
     */
    constructor(
        address[] memory initialHolders,
        uint256[] memory amounts
    ) ERC20("Professional Token", "PROFI") Ownable(msg.sender) {
        require(initialHolders.length == amounts.length, "Arrays length mismatch");
        
        uint256 totalDistributed = 0;
        for (uint256 i = 0; i < initialHolders.length; i++) {
            _mint(initialHolders[i], amounts[i]);
            totalDistributed += amounts[i];
        }
        
        require(totalDistributed <= INITIAL_SUPPLY, "Total exceeds supply");
    }
    
    /**
     * @dev Возвращает количество десятичных знаков
     */
    function decimals() public pure override returns (uint8) {
        return uint8(DECIMALS);
    }
    
    /**
     * @dev Минтинг новых токенов (только владелец)
     * @param to Адрес получателя
     * @param amount Количество токенов
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
    
    /**
     * @dev Сжигание токенов
     * @param amount Количество токенов для сжигания
     */
    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
}
