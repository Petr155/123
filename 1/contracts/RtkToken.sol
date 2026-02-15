// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title RtkToken
 * @dev Wrap-токен RTKCoin стандарта ERC20
 * Общая капитализация: 20 000 000 токенов
 * Символ: RTK
 * Десятичные знаки: 12
 * Стоимость: 1 ETH за 1 RTK
 */
contract RtkToken is ERC20, Ownable {
    
    uint256 public constant INITIAL_SUPPLY = 20000000 * (10 ** 12);
    uint256 public constant DECIMALS = 12;
    uint256 public constant TOKEN_PRICE_ETH = 1 ether;
    
    // Коэффициент конвертации RTK в PROFI (по умолчанию 1 RTK = 0.5 PROFI)
    uint256 public conversionRateNumerator = 1;
    uint256 public conversionRateDenominator = 2;
    
    event TokensPurchased(address indexed buyer, uint256 ethAmount, uint256 tokenAmount);
    event ConversionRateChanged(uint256 newNumerator, uint256 newDenominator);
    
    /**
     * @dev Конструктор контракта
     */
    constructor() ERC20("RTK Coin", "RTK") Ownable(msg.sender) {
        // Токены будут минтиться при покупке
    }
    
    /**
     * @dev Возвращает количество десятичных знаков
     */
    function decimals() public pure override returns (uint8) {
        return uint8(DECIMALS);
    }
    
    /**
     * @dev Покупка токенов за ETH
     */
    function buyTokens() external payable {
        require(msg.value > 0, "Must send ETH");
        
        uint256 tokenAmount = (msg.value * (10 ** DECIMALS)) / TOKEN_PRICE_ETH;
        require(tokenAmount > 0, "Insufficient ETH");
        
        _mint(msg.sender, tokenAmount);
        emit TokensPurchased(msg.sender, msg.value, tokenAmount);
    }
    
    /**
     * @dev Конвертация RTK в эквивалент PROFI
     * @param rtkAmount Количество RTK токенов
     * @return profiAmount Эквивалент в PROFI токенах
     */
    function convertToProfi(uint256 rtkAmount) external view returns (uint256) {
        return (rtkAmount * conversionRateNumerator) / conversionRateDenominator;
    }
    
    /**
     * @dev Изменение коэффициента конвертации (только владелец)
     * @param _numerator Числитель
     * @param _denominator Знаменатель
     */
    function setConversionRate(uint256 _numerator, uint256 _denominator) external onlyOwner {
        require(_denominator > 0, "Denominator cannot be zero");
        conversionRateNumerator = _numerator;
        conversionRateDenominator = _denominator;
        emit ConversionRateChanged(_numerator, _denominator);
    }
    
    /**
     * @dev Получение текущего коэффициента конвертации
     */
    function getConversionRate() external view returns (uint256 numerator, uint256 denominator) {
        return (conversionRateNumerator, conversionRateDenominator);
    }
    
    /**
     * @dev Вывод ETH из контракта (только владелец)
     */
    function withdrawETH() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
    
    /**
     * @dev Сжигание токенов
     * @param amount Количество токенов для сжигания
     */
    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
}
