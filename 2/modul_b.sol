// SPDX-License-Identifier: MIT
// Указываем лицензию MIT - стандарт для open-source проектов

pragma solidity ^0.8.19;
// Указываем версию компилятора Solidity
// ^0.8.19 означает версию 0.8.19 и выше, но ниже 0.9.0

/**
 * @title PostalService
 * @author Конкурсная работа
 * @notice Система почтовых отправлений и денежных переводов на блокчейне
 * @dev Реализует логику работы почтовой службы с тремя ролями:
 *      - Администратор (управление сотрудниками)
 *      - Сотрудник почтового отделения (работа с отправлениями)
 *      - Пользователь (отправка/получение, переводы)
 *      
 *      Особенности:
 *      - Хранение истории перемещений в блокчейне
 *      - Денежные переводы с временем жизни
 *      - Система уведомлений
 *      - 1 день = 5 секунд (ускоренное время для демонстрации)
 *      
 *      ОПТИМИЗАЦИЯ: Используется struct ShipmentInput для избежания 
 *      ошибки "Stack too deep" в функции createShipment
 */
contract PostalService {
    
    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 1: ПЕРЕЧИСЛЕНИЯ (ENUMS)
    // Определяют возможные состояния и типы данных в системе
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Роли пользователей в системе
     * @dev None - роль не назначена (по умолчанию)
     *      User - обычный пользователь, может отправлять/получать
     *      Employee - сотрудник ПО, обрабатывает отправления
     *      Admin - администратор, управляет системой
     */
    enum Role { None, User, Employee, Admin }
    
    /**
     * @notice Типы почтовых отправлений
     * @dev Letter - письмо (письмо)
     *      Parcel - бандероль (бандероль)
     *      Package - посылка (посылка)
     */
    enum ShipmentType { Letter, Parcel, Package }
    
    /**
     * @notice Классы отправлений (влияют на скорость и стоимость)
     * @dev First - 1 класс (5 дней, дороже)
     *      Second - 2 класс (10 дней, средняя цена)
     *      Third - 3 класс (15 дней, дешевле, по умолчанию)
     */
    enum ShipmentClass { First, Second, Third }
    
    /**
     * @notice Статусы жизненного цикла отправления
     * @dev Pending - ожидание (не используется, сразу Sent)
     *      Sent - отправлено (начальный статус)
     *      InTransit - в пути (после первой точки транзита)
     *      Delivered - доставлено в ПО получателя
     *      Received - получено адресатом
     *      Refused - отказано получателем
     */
    enum ShipmentStatus { 
        Pending,    // 0 - ожидание
        Sent,       // 1 - отправлено
        InTransit,  // 2 - в пути
        Delivered,  // 3 - доставлено в отделение
        Received,   // 4 - получено
        Refused     // 5 - отказ от получения
    }
    
    /**
     * @notice Статусы денежного перевода
     * @dev Pending - ожидает действия получателя
     *      Accepted - принят получателем
     *      Rejected - отклонен получателем
     *      Cancelled - отменен отправителем
     */
    enum TransferStatus { 
        Pending,    // 0 - ожидает
        Accepted,   // 1 - принят
        Rejected,   // 2 - отклонен
        Cancelled   // 3 - отменен
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 2: СТРУКТУРЫ ДАННЫХ
    // Определяют формат хранения сложных данных
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Структура пользователя системы
     * @param name ФИО пользователя (строка UTF-8)
     * @param homeAddress Домашний адрес проживания
     * @param balance Баланс в токенах WEST (в wei, 18 decimals)
     * @param role Роль пользователя (из enum Role)
     * @param exists Флаг существования (true если зарегистрирован)
     */
    struct User {
        string name;            // ФИО
        string homeAddress;     // Домашний адрес
        uint256 balance;        // Баланс в WEST (в wei)
        Role role;              // Роль из enum
        bool exists;            // Флаг существования
    }
    
    /**
     * @notice Структура сотрудника (дополнительные данные к User)
     * @param officeId Идентификатор отделения (формат: RR + индекс)
     *                 Пример: "RR344000" - центральное ПО Ростова
     * @param exists Флаг существования сотрудника
     */
    struct Employee {
        string officeId;        // RR + индекс отделения
        bool exists;            // Флаг существования
    }
    
    /**
     * @notice Структура почтового отправления
     * @param trackNumber Уникальный трек-номер (генерируется автоматически)
     * @param sender Адрес отправителя (blockchain address)
     * @param receiver Адрес получателя (blockchain address)
     * @param shipmentType Тип: письмо/бандероль/посылка
     * @param classType Класс: 1/2/3
     * @param deliveryDays Максимальный срок доставки (5/10/15 дней)
     * @param deliveryCost Стоимость доставки (без страховки)
     * @param weight Вес в граммах (для точности, макс 10кг = 10000)
     * @param declaredValue Объявленная ценность (для страховки)
     * @param totalCost Итоговая стоимость = доставка + 0.1*ценность
     * @param destAddress Адрес назначения: "индекс,город,улица,дом"
     * @param sourceAddress Адрес отправления: "индекс,город,улица,дом"
     * @param status Текущий статус отправления
     * @param createdAt Время создания (block.timestamp)
     * @param completedAt Время завершения (получение/отказ)
     * @param exists Флаг существования отправления
     */
    struct Shipment {
        string trackNumber;         // Уникальный номер
        address sender;             // Адрес отправителя
        address receiver;           // Адрес получателя
        ShipmentType shipmentType;  // Тип отправления
        ShipmentClass classType;    // Класс
        uint256 deliveryDays;       // Срок доставки
        uint256 deliveryCost;       // Стоимость доставки
        uint256 weight;             // Вес в граммах
        uint256 declaredValue;      // Объявленная ценность
        uint256 totalCost;          // Итоговая стоимость
        string destAddress;         // Куда
        string sourceAddress;       // Откуда
        ShipmentStatus status;      // Статус
        uint256 createdAt;          // Время создания
        uint256 completedAt;        // Время завершения
        bool exists;                // Флаг существования
    }
    
    /**
     * @notice Точка транзита (запись в истории перемещения)
     * @param employee Адрес сотрудника, обработавшего отправление
     * @param officeId Идентификатор отделения где была обработка
     * @param weight Вес при обработке (может меняться - контроль)
     * @param timestamp Время обработки
     */
    struct TransitPoint {
        address employee;       // Кто обработал
        string officeId;        // Где обработали
        uint256 weight;         // Вес на момент обработки
        uint256 timestamp;      // Когда
    }
    
    /**
     * @notice Денежный перевод
     * @param id Уникальный ID перевода (генерируется автоматически)
     * @param sender Адрес отправителя
     * @param receiver Адрес получателя
     * @param amount Сумма в WEST (wei)
     * @param lifetimeDays Время жизни в днях (1 день = 5 сек)
     * @param expiryTime Время истечения (timestamp)
     * @param status Статус перевода
     * @param createdAt Время создания
     * @param exists Флаг существования
     */
    struct MoneyTransfer {
        string id;                  // Уникальный ID
        address sender;             // Отправитель
        address receiver;           // Получатель
        uint256 amount;             // Сумма
        uint256 lifetimeDays;       // Время жизни (дни)
        uint256 expiryTime;         // Время истечения
        TransferStatus status;      // Статус
        uint256 createdAt;          // Время создания
        bool exists;                // Флаг существования
    }
    
    /**
     * @notice Уведомление пользователю
     * @param message Текст уведомления
     * @param timestamp Время создания
     * @param read Прочитано ли (для UI)
     */
    struct Notification {
        string message;         // Текст
        uint256 timestamp;      // Время
        bool read;              // Прочитано
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 3: КОНСТАНТЫ
    // Настройки системы и бизнес-логика
    // ═════════════════════════════════════════════════════════════════
    
    /// @notice Длительность "дня" в секундах (5 сек = 1 день для демо)
    uint256 public constant DAY_IN_SECONDS = 5;
    
    /// @notice Максимальный вес отправления (10 кг = 10000 грамм)
    uint256 public constant MAX_WEIGHT = 10000;
    
    /// @notice Стоимость 1 класса: 0.5 WEST/кг * 10 = 5 (для целочисленности)
    uint256 public constant COST_CLASS_1 = 5;
    
    /// @notice Стоимость 2 класса: 0.3 WEST/кг * 10 = 3
    uint256 public constant COST_CLASS_2 = 3;
    
    /// @notice Стоимость 3 класса: 0.1 WEST/кг * 10 = 1
    uint256 public constant COST_CLASS_3 = 1;
    
    /// @notice Количество decimal для токена WEST (как ETH - 18)
    uint256 public constant DECIMALS = 18;

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 4: ХРАНИЛИЩЕ ДАННЫХ (STATE VARIABLES)
    // Все данные хранятся в блокчейне
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Основное хранилище пользователей
     * @dev Ключ: адрес кошелька -> значение: структура User
     */
    mapping(address => User) public users;
    
    /**
     * @notice Дополнительные данные сотрудников
     * @dev Ключ: адрес кошелька -> значение: структура Employee
     *      Отделено от User для экономии газа (не все пользователи - сотрудники)
     */
    mapping(address => Employee) public employees;
    
    /**
     * @notice Хранилище отправлений по трек-номеру
     * @dev Ключ: трек-номер (строка) -> значение: структура Shipment
     */
    mapping(string => Shipment) public shipments;
    
    /**
     * @notice История транзита для каждого отправления
     * @dev Ключ: трек-номер -> массив точек транзита
     *      Каждая точка = запись обработки в отделении
     */
    mapping(string => TransitPoint[]) public shipmentTransits;
    
    /**
     * @notice Хранилище денежных переводов
     * @dev Ключ: ID перевода -> значение: структура MoneyTransfer
     */
    mapping(string => MoneyTransfer) public transfers;
    
    /**
     * @notice Привязка отправлений к пользователям (для быстрого поиска)
     * @dev Ключ: адрес пользователя -> массив трек-номеров
     *      Позволяет быстро получить все отправления пользователя
     */
    mapping(address => string[]) public userShipments;
    
    /**
     * @notice Привязка переводов к пользователям
     * @dev Ключ: адрес пользователя -> массив ID переводов
     */
    mapping(address => string[]) public userTransfers;
    
    /**
     * @notice Уведомления пользователей
     * @dev Ключ: адрес пользователя -> массив уведомлений
     */
    mapping(address => Notification[]) public notifications;
    
    /**
     * @notice Список всех зарегистрированных пользователей
     * @dev Используется для администрирования и статистики
     */
    address[] public allUsers;
    
    /**
     * @notice Список всех сотрудников
     * @dev Для быстрого доступа к списку сотрудников
     */
    address[] public allEmployees;
    
    /**
     * @notice Список всех отправлений в системе
     * @dev Для аудита и просмотра истории
     */
    string[] public allShipments;
    
    /**
     * @notice Список всех переводов
     * @dev Для аудита
     */
    string[] public allTransfers;
    
    /// @notice Адрес администратора системы (устанавливается в конструкторе)
    address public admin;
    
    /// @notice Флаг инициализации (защита от повторной инициализации)
    bool public initialized;

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 5: СОБЫТИЯ (EVENTS)
    // Используются для логирования и отслеживания в UI
    // ═════════════════════════════════════════════════════════════════
    
    /// @notice Пользователь зарегистрирован
    /// @param user Адрес пользователя
    /// @param name ФИО
    /// @param role Присвоенная роль
    event UserRegistered(address indexed user, string name, Role role);
    
    /// @notice Сотрудник добавлен
    /// @param employee Адрес сотрудника
    /// @param officeId Идентификатор отделения
    event EmployeeAdded(address indexed employee, string officeId);
    
    /// @notice Сотрудник удален
    /// @param employee Адрес сотрудника
    event EmployeeRemoved(address indexed employee);
    
    /// @notice Отделение сотрудника изменено
    /// @param employee Адрес сотрудника
    /// @param newOfficeId Новый идентификатор отделения
    event OfficeChanged(address indexed employee, string newOfficeId);
    
    /// @notice Создано новое отправление
    /// @param trackNumber Трек-номер
    /// @param sender Адрес отправителя
    /// @param receiver Адрес получателя
    /// @param cost Стоимость отправления
    event ShipmentCreated(string indexed trackNumber, address indexed sender, address indexed receiver, uint256 cost);
    
    /// @notice Добавлена точка транзита
    /// @param trackNumber Трек-номер отправления
    /// @param officeId Идентификатор отделения
    event TransitPointAdded(string indexed trackNumber, string officeId);
    
    /// @notice Отправление доставлено в отделение
    /// @param trackNumber Трек-номер
    event ShipmentDelivered(string indexed trackNumber);
    
    /// @notice Отправление получено адресатом
    /// @param trackNumber Трек-номер
    event ShipmentReceived(string indexed trackNumber);
    
    /// @notice Отправление отказано
    /// @param trackNumber Трек-номер
    /// @param refund Сумма возврата
    event ShipmentRefused(string indexed trackNumber, uint256 refund);
    
    /// @notice Создан денежный перевод
    /// @param transferId ID перевода
    /// @param sender Отправитель
    /// @param receiver Получатель
    /// @param amount Сумма
    event TransferCreated(string indexed transferId, address indexed sender, address indexed receiver, uint256 amount);
    
    /// @notice Перевод принят
    /// @param transferId ID перевода
    event TransferAccepted(string indexed transferId);
    
    /// @notice Перевод отклонен
    /// @param transferId ID перевода
    /// @param refund Сумма возврата
    event TransferRejected(string indexed transferId, uint256 refund);
    
    /// @notice Перевод отменен
    /// @param transferId ID перевода
    /// @param refund Сумма возврата
    event TransferCancelled(string indexed transferId, uint256 refund);
    
    /// @notice Профиль обновлен
    /// @param user Адрес пользователя
    event ProfileUpdated(address indexed user);
    
    /// @notice Добавлено уведомление
    /// @param user Адрес получателя
    /// @param message Текст уведомления
    event NotificationAdded(address indexed user, string message);
    
    /// @notice Баланс пополнен (тестовая функция)
    /// @param user Адрес пользователя
    /// @param amount Сумма пополнения
    event BalanceToppedUp(address indexed user, uint256 amount);

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 6: МОДИФИКАТОРЫ (MODIFIERS)
    // Проверки условий перед выполнением функций
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Проверка: вызывающий - администратор
     * @dev Проверяет что msg.sender == admin или имеет роль Admin
     */
    modifier onlyAdmin() {
        require(msg.sender == admin || users[msg.sender].role == Role.Admin, "Only admin");
        _; // <- здесь вставляется тело функции
    }
    
    /**
     * @notice Проверка: вызывающий - сотрудник
     */
    modifier onlyEmployee() {
        require(users[msg.sender].role == Role.Employee, "Only employee");
        _;
    }
    
    /**
     * @notice Проверка: пользователь зарегистрирован
     */
    modifier onlyRegistered() {
        require(users[msg.sender].exists, "User not registered");
        _;
    }
    
    /**
     * @notice Проверка: система еще не инициализирована
     */
    modifier notInitialized() {
        require(!initialized, "Already initialized");
        _;
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 7: КОНСТРУКТОР
    // Вызывается один раз при деплое контракта
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Конструктор контракта
     * @dev Устанавливает администратора (deployer контракта)
     *      Полная инициализация происходит через initSystem()
     */
    constructor() {
        // msg.sender - адрес того, кто деплоит контракт
        admin = msg.sender;
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 8: ИНИЦИАЛИЗАЦИЯ СИСТЕМЫ
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Инициализация системы тестовыми данными
     * @dev Вызывается один раз после деплоя
     *      Создает: 1 админа, 2 сотрудников, 1 пользователя с балансом 50 WEST
     * 
     * @param employee1 Адрес кошелька Петрова (центральное ПО Ростова)
     * @param employee2 Адрес кошелька Антонова (центральное ПО Таганрога)
     * @param user1 Адрес кошелька Юрьева (обычный пользователь)
     * 
     * Требования: 
     * - Вызывать может только deployer
     * - Функция работает только один раз (notInitialized)
     */
    function initSystem(
        address employee1,
        address employee2,
        address user1
    ) external notInitialized {
        require(msg.sender == admin, "Only deployer can init");
        
        // ─── Создание администратора ───
        // Администратор Семенов Семен Семенович
        users[admin] = User({
            name: unicode"Семенов Семен Семенович",
            homeAddress: unicode"Ростов-на-Дону, ул. Ленина, 1",
            balance: 50 * 10**DECIMALS, // 50 WEST в wei
            role: Role.Admin,
            exists: true
        });
        allUsers.push(admin);
        
        // ─── Сотрудник 1: Петров Петр Петрович ───
        // Работает в центральном ПО Ростова-на-Дону (индекс 344000)
        users[employee1] = User({
            name: unicode"Петров Петр Петрович",
            homeAddress: unicode"Ростов-на-Дону, ул. Пушкина, 10",
            balance: 50 * 10**DECIMALS,
            role: Role.Employee,
            exists: true
        });
        // Дополнительные данные сотрудника
        employees[employee1] = Employee({officeId: "RR344000", exists: true});
        allUsers.push(employee1);
        allEmployees.push(employee1);
        
        // ─── Сотрудник 2: Антонов Антон Антонович ───
        // Работает в центральном ПО Таганрога (индекс 347900)
        users[employee2] = User({
            name: unicode"Антонов Антон Антонович",
            homeAddress: unicode"Таганрог, ул. Чехова, 5",
            balance: 50 * 10**DECIMALS,
            role: Role.Employee,
            exists: true
        });
        employees[employee2] = Employee({officeId: "RR347900", exists: true});
        allUsers.push(employee2);
        allEmployees.push(employee2);
        
        // ─── Пользователь: Юрьев Юрий Юрьевич ───
        users[user1] = User({
            name: unicode"Юрьев Юрий Юрьевич",
            homeAddress: unicode"Ростов-на-Дону, ул. Гагарина, 15",
            balance: 50 * 10**DECIMALS,
            role: Role.User,
            exists: true
        });
        allUsers.push(user1);
        
        // Устанавливаем флаг инициализации
        initialized = true;
        
        // Эмитируем события для логирования
        emit UserRegistered(admin, unicode"Семенов Семен Семенович", Role.Admin);
        emit EmployeeAdded(employee1, "RR344000");
        emit EmployeeAdded(employee2, "RR347900");
        emit UserRegistered(user1, unicode"Юрьев Юрий Юрьевич", Role.User);
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 9: РЕГИСТРАЦИЯ ПОЛЬЗОВАТЕЛЕЙ
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Самостоятельная регистрация нового пользователя
     * @dev Любой может зарегистрироваться как обычный пользователь
     *      Сотрудников добавляет только админ через addEmployee()
     * 
     * @param name ФИО пользователя
     * @param homeAddress Домашний адрес
     * 
     * Требования:
     * - Адрес не должен быть уже зарегистрирован
     */
    function registerUser(string calldata name, string calldata homeAddress) external {
        // Проверка: пользователь еще не существует
        require(!users[msg.sender].exists, "Already registered");
        
        // Создаем запись пользователя
        users[msg.sender] = User({
            name: name,
            homeAddress: homeAddress,
            balance: 0,             // Начальный баланс 0
            role: Role.User,        // Роль по умолчанию - User
            exists: true
        });
        
        // Добавляем в общий список
        allUsers.push(msg.sender);
        
        // Логируем событие
        emit UserRegistered(msg.sender, name, Role.User);
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 10: УПРАВЛЕНИЕ СОТРУДНИКАМИ (только Админ)
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Добавление нового сотрудника почтового отделения
     * @dev Только администратор может добавлять сотрудников
     *      Новый сотрудник получает начальный баланс 50 WEST
     * 
     * @param employeeAddress Адрес кошелька сотрудника
     * @param name ФИО сотрудника
     * @param homeAddress Домашний адрес
     * @param officeIndex Индекс отделения (без RR, например "344000")
     * 
     * Требования:
     * - Только админ (onlyAdmin)
     * - Адрес не должен быть занят
     */
    function addEmployee(
        address employeeAddress,
        string calldata name,
        string calldata homeAddress,
        string calldata officeIndex
    ) external onlyAdmin {
        require(!users[employeeAddress].exists, "User already exists");
        
        // Создаем запись пользователя с ролью Employee
        users[employeeAddress] = User({
            name: name,
            homeAddress: homeAddress,
            balance: 50 * 10**DECIMALS, // 50 WEST начальный баланс
            role: Role.Employee,
            exists: true
        });
        
        // Добавляем данные сотрудника (отделение)
        // Формируем officeId: "RR" + индекс
        employees[employeeAddress] = Employee({
            officeId: string(abi.encodePacked("RR", officeIndex)),
            exists: true
        });
        
        // Добавляем в списки
        allUsers.push(employeeAddress);
        allEmployees.push(employeeAddress);
        
        // Уведомляем нового сотрудника
        _addNotification(employeeAddress, "You have been registered as postal employee");
        
        emit EmployeeAdded(employeeAddress, employees[employeeAddress].officeId);
    }
    
    /**
     * @notice Удаление сотрудника из системы
     * @dev Только администратор. Сотрудник теряет роль, но остается в системе как None
     * 
     * @param employeeAddress Адрес сотрудника для удаления
     */
    function removeEmployee(address employeeAddress) external onlyAdmin {
        // Проверяем что это действительно сотрудник
        require(users[employeeAddress].role == Role.Employee, "Not an employee");
        
        // Сбрасываем роль и флаги
        users[employeeAddress].role = Role.None;
        users[employeeAddress].exists = false;
        employees[employeeAddress].exists = false;
        
        // Уведомляем бывшего сотрудника
        _addNotification(employeeAddress, "Your employee account has been removed");
        
        emit EmployeeRemoved(employeeAddress);
    }
    
    /**
     * @notice Изменение отделения сотрудника
     * @dev Перевод сотрудника в другое почтовое отделение
     * 
     * @param employeeAddress Адрес сотрудника
     * @param newOfficeIndex Новый индекс отделения (без RR)
     */
    function changeEmployeeOffice(
        address employeeAddress,
        string calldata newOfficeIndex
    ) external onlyAdmin {
        require(users[employeeAddress].role == Role.Employee, "Not an employee");
        
        // Формируем новый ID отделения
        string memory newOfficeId = string(abi.encodePacked("RR", newOfficeIndex));
        employees[employeeAddress].officeId = newOfficeId;
        
        // Уведомляем сотрудника
        _addNotification(employeeAddress, string(abi.encodePacked("Your office changed to ", newOfficeId)));
        
        emit OfficeChanged(employeeAddress, newOfficeId);
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 11: ПОЧТОВЫЕ ОТПРАВЛЕНИЯ (ОПТИМИЗИРОВАНО)
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice ВСПОМОГАТЕЛЬНАЯ СТРУКТУРА для createShipment
     * @dev Создана для борьбы с ошибкой "Stack too deep"
     *      Solidity ограничивает количество локальных переменных (макс 16)
     *      Упаковываем все параметры в одну struct вместо 13 отдельных
     */
    struct ShipmentInput {
        address sender;              // Адрес отправителя
        address receiver;            // Адрес получателя
        ShipmentType shipmentType;   // Тип отправления
        ShipmentClass classType;     // Класс отправления
        uint256 weight;              // Вес в граммах
        uint256 declaredValue;       // Объявленная ценность
        string destIndex;            // Индекс назначения
        string destCity;             // Город назначения
        string destStreet;           // Улица назначения
        string destHouse;            // Дом назначения
        string sourceCity;           // Город отправления
        string sourceStreet;         // Улица отправления
        string sourceHouse;          // Дом отправления (офис)
    }
    
    /**
     * @notice Создание нового почтового отправления - ОПТИМИЗИРОВАННАЯ ВЕРСИЯ
     * @dev ИСПРАВЛЕНИЕ: Используем struct ShipmentInput вместо 13 параметров
     *      Это решает проблему "Stack too deep"
     *      
     *      Только сотрудник может создавать отправления
     *      Автоматически списывает стоимость с баланса отправителя
     *      Генерирует уникальный трек-номер
     * 
     * @param input Структура со всеми данными отправления (ShipmentInput)
     * @return trackNumber Сгенерированный трек-номер
     */
    function createShipment(ShipmentInput calldata input) external onlyEmployee returns (string memory) {
        // ─── ВАЛИДАЦИЯ ВХОДНЫХ ДАННЫХ ───
        require(users[input.sender].exists, "Sender not exists");
        require(users[input.receiver].exists, "Receiver not exists");
        require(input.weight <= MAX_WEIGHT, "Weight > 10kg");
        
        // ─── ПОЛУЧЕНИЕ ДАННЫХ ОТДЕЛЕНИЯ ───
        // ID отделения сотрудника, который принимает отправление
        string memory officeId = employees[msg.sender].officeId;
        // Извлекаем индекс (убираем "RR" в начале)
        string memory officeIndex = _substring(officeId, 2, bytes(officeId).length);
        
        // ─── ГЕНЕРАЦИЯ ТРЕК-НОМЕРА ───
        // Формат: RR + timestamp + индекс_отправления + индекс_назначения
        string memory trackNumber = _generateTrackNumber(
            officeIndex,
            input.destIndex,
            block.timestamp
        );
        
        // Проверка уникальности трек-номера
        require(!shipments[trackNumber].exists, "Track number exists");
        
        // ─── РАСЧЕТ СТОИМОСТИ ───
        // Стоимость доставки = costPerKg * weight
        uint256 deliveryCost = _calculateDeliveryCost(input.classType, input.weight);
        // Страховка = 10% от объявленной ценности
        uint256 insuranceCost = (input.declaredValue * 10) / 100;
        // Итого = доставка + страховка
        uint256 totalCost = deliveryCost + insuranceCost;
        
        // Проверка баланса отправителя
        require(users[input.sender].balance >= totalCost, "Insufficient balance");
        
        // ─── ФОРМИРОВАНИЕ АДРЕСОВ СТРОКАМИ ───
        // Формат: "индекс,город,улица,дом"
        string memory destAddr = string(abi.encodePacked(
            input.destIndex, ",", input.destCity, ",", input.destStreet, ",", input.destHouse
        ));
        string memory sourceAddr = string(abi.encodePacked(
            officeIndex, ",", input.sourceCity, ",", input.sourceStreet, ",", input.sourceHouse
        ));
        
        // ─── СОЗДАНИЕ ЗАПИСИ ОТПРАВЛЕНИЯ ───
        shipments[trackNumber] = Shipment({
            trackNumber: trackNumber,
            sender: input.sender,
            receiver: input.receiver,
            shipmentType: input.shipmentType,
            classType: input.classType,
            deliveryDays: _getDeliveryDays(input.classType),
            deliveryCost: deliveryCost,
            weight: input.weight,
            declaredValue: input.declaredValue,
            totalCost: totalCost,
            destAddress: destAddr,
            sourceAddress: sourceAddr,
            status: ShipmentStatus.Sent,    // Начальный статус
            createdAt: block.timestamp,
            completedAt: 0,                 // Еще не завершено
            exists: true
        });
        
        // ─── ФИНАНСОВЫЕ ОПЕРАЦИИ ───
        // Списываем стоимость с баланса отправителя
        users[input.sender].balance -= totalCost;
        
        // ─── ИСТОРИЯ ТРАНЗИТА ───
        // Первая точка - прием в отделении отправления
        shipmentTransits[trackNumber].push(TransitPoint({
            employee: msg.sender,       // Кто принял
            officeId: officeId,         // Где приняли
            weight: input.weight,       // Вес при приеме
            timestamp: block.timestamp  // Когда
        }));
        
        // ─── ПРИВЯЗКА К ПОЛЬЗОВАТЕЛЯМ ───
        // Добавляем в списки отправлений для быстрого поиска
        userShipments[input.sender].push(trackNumber);
        userShipments[input.receiver].push(trackNumber);
        allShipments.push(trackNumber);
        
        // ─── УВЕДОМЛЕНИЯ ───
        _addNotification(input.sender, string(abi.encodePacked("Shipment ", trackNumber, " created. Cost: ", _uintToString(totalCost))));
        _addNotification(input.receiver, string(abi.encodePacked("Incoming shipment ", trackNumber)));
        
        // ─── ЛОГИРОВАНИЕ ───
        emit ShipmentCreated(trackNumber, input.sender, input.receiver, totalCost);
        
        return trackNumber;
    }
    
    /**
     * @notice Добавление точки транзита (промежуточное отделение)
     * @dev Вызывается когда отправление прибывает в очередное отделение
     *      Автоматически меняет статус на InTransit после первой точки
     * 
     * @param trackNumber Трек-номер отправления
     * @param weight Вес при обработке (контроль целостности)
     */
    function addTransitPoint(string calldata trackNumber, uint256 weight) external onlyEmployee {
        // Проверяем существование отправления
        require(shipments[trackNumber].exists, "Shipment not found");
        
        // storage - ссылка на хранилище, не копия (экономит газ)
        Shipment storage shipment = shipments[trackNumber];
        
        // Проверяем что отправление еще не завершено
        require(
            shipment.status != ShipmentStatus.Received && 
            shipment.status != ShipmentStatus.Refused,
            "Shipment completed"
        );
        
        string memory officeId = employees[msg.sender].officeId;
        
        // Добавляем точку в историю
        shipmentTransits[trackNumber].push(TransitPoint({
            employee: msg.sender,
            officeId: officeId,
            weight: weight,
            timestamp: block.timestamp
        }));
        
        // Если статус "Отправлено", меняем на "В пути"
        if (shipment.status == ShipmentStatus.Sent) {
            shipment.status = ShipmentStatus.InTransit;
        }
        
        // Уведомляем получателя о прибытии в новое отделение
        _addNotification(shipment.receiver, string(abi.encodePacked("Shipment ", trackNumber, " arrived at ", officeId)));
        
        emit TransitPointAdded(trackNumber, officeId);
    }
    
    /**
     * @notice Доставка отправления в отделение получателя
     * @dev Вызывается сотрудником когда отправление готово к выдаче
     *      Меняет статус на Delivered
     * 
     * @param trackNumber Трек-номер отправления
     */
    function deliverShipment(string calldata trackNumber) external onlyEmployee {
        require(shipments[trackNumber].exists, "Shipment not found");
        
        Shipment storage shipment = shipments[trackNumber];
        
        // Проверяем что отправление активно
        require(
            shipment.status != ShipmentStatus.Received && 
            shipment.status != ShipmentStatus.Refused,
            "Shipment completed"
        );
        
        string memory officeId = employees[msg.sender].officeId;
        shipment.status = ShipmentStatus.Delivered;
        
        // Уведомляем получателя что можно забирать
        _addNotification(shipment.receiver, string(abi.encodePacked("Shipment ", trackNumber, " ready for pickup at ", officeId)));
        
        emit ShipmentDelivered(trackNumber);
    }
    
    /**
     * @notice Получение отправления получателем
     * @dev Вызывается получателем когда он забрал отправление
     *      Меняет статус на Received, фиксирует время завершения
     * 
     * @param trackNumber Трек-номер отправления
     */
    function receiveShipment(string calldata trackNumber) external onlyRegistered {
        require(shipments[trackNumber].exists, "Shipment not found");
        
        Shipment storage shipment = shipments[trackNumber];
        
        // Только получатель может принять отправление
        require(msg.sender == shipment.receiver, "Only receiver");
        
        // Нельзя принять уже завершенное
        require(
            shipment.status != ShipmentStatus.Received && 
            shipment.status != ShipmentStatus.Refused,
            "Already completed"
        );
        
        shipment.status = ShipmentStatus.Received;
        shipment.completedAt = block.timestamp;
        
        // Уведомляем отправителя об успешном получении
        _addNotification(shipment.sender, string(abi.encodePacked("Shipment ", trackNumber, " received")));
        
        emit ShipmentReceived(trackNumber);
    }
    
    /**
     * @notice Отказ от получения отправления
     * @dev Вызывается получателем если он не хочет забирать отправление
     *      Возвращает полную стоимость отправителю
     * 
     * @param trackNumber Трек-номер отправления
     */
    function refuseShipment(string calldata trackNumber) external onlyRegistered {
        require(shipments[trackNumber].exists, "Shipment not found");
        
        Shipment storage shipment = shipments[trackNumber];
        
        require(msg.sender == shipment.receiver, "Only receiver");
        require(
            shipment.status != ShipmentStatus.Received && 
            shipment.status != ShipmentStatus.Refused,
            "Already completed"
        );
        
        shipment.status = ShipmentStatus.Refused;
        shipment.completedAt = block.timestamp;
        
        // Возврат средств отправителю
        users[shipment.sender].balance += shipment.totalCost;
        
        _addNotification(shipment.sender, string(abi.encodePacked("Shipment ", trackNumber, " refused. Refund: ", _uintToString(shipment.totalCost))));
        
        emit ShipmentRefused(trackNumber, shipment.totalCost);
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 12: ДЕНЕЖНЫЕ ПЕРЕВОДЫ
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Создание денежного перевода
     * @dev Блокирует сумму на балансе отправителя до принятия/отклонения
     *      Перевод имеет ограниченное время жизни (истекает = возврат)
     * 
     * @param receiver Адрес получателя
     * @param amount Сумма в WEST (wei)
     * @param lifetimeDays Время жизни в днях (1 день = 5 сек)
     * @return transferId Уникальный ID созданного перевода
     */
    function createTransfer(
        address receiver,
        uint256 amount,
        uint256 lifetimeDays
    ) external onlyRegistered returns (string memory) {
        // Валидация входных данных
        require(users[receiver].exists, "Receiver not exists");
        require(amount > 0, "Amount must be > 0");
        require(lifetimeDays > 0, "Lifetime must be > 0");
        require(users[msg.sender].balance >= amount, "Insufficient balance");
        
        // Генерация уникального ID
        // Формат: TR + адрес_отправителя + timestamp
        string memory transferId = string(abi.encodePacked(
            "TR", _addressToString(msg.sender), _uintToString(block.timestamp)
        ));
        
        require(!transfers[transferId].exists, "Transfer exists");
        
        // Расчет времени истечения
        uint256 expiryTime = block.timestamp + (lifetimeDays * DAY_IN_SECONDS);
        
        // Создание записи перевода
        transfers[transferId] = MoneyTransfer({
            id: transferId,
            sender: msg.sender,
            receiver: receiver,
            amount: amount,
            lifetimeDays: lifetimeDays,
            expiryTime: expiryTime,
            status: TransferStatus.Pending,
            createdAt: block.timestamp,
            exists: true
        });
        
        // Блокировка средств (списываем с баланса)
        users[msg.sender].balance -= amount;
        
        // Привязка к пользователям
        userTransfers[msg.sender].push(transferId);
        userTransfers[receiver].push(transferId);
        allTransfers.push(transferId);
        
        // Уведомления сторонам
        _addNotification(msg.sender, string(abi.encodePacked("Transfer ", transferId, " created for ", _uintToString(amount))));
        _addNotification(receiver, string(abi.encodePacked("Incoming transfer ", transferId, " for ", _uintToString(amount))));
        
        emit TransferCreated(transferId, msg.sender, receiver, amount);
        
        return transferId;
    }
    
    /**
     * @notice Принятие денежного перевода
     * @dev Вызывается получателем. Проверяет не истекло ли время.
     *      Зачисляет сумму на баланс получателя.
     * 
     * @param transferId ID перевода
     */
    function acceptTransfer(string calldata transferId) external onlyRegistered {
        require(transfers[transferId].exists, "Transfer not found");
        
        MoneyTransfer storage transfer = transfers[transferId];
        
        require(msg.sender == transfer.receiver, "Only receiver");
        require(transfer.status == TransferStatus.Pending, "Not pending");
        require(block.timestamp <= transfer.expiryTime, "Expired");
        
        transfer.status = TransferStatus.Accepted;
        users[msg.sender].balance += transfer.amount;
        
        _addNotification(transfer.sender, string(abi.encodePacked("Transfer ", transferId, " accepted")));
        
        emit TransferAccepted(transferId);
    }
    
    /**
     * @notice Отклонение денежного перевода
     * @dev Вызывается получателем. Возвращает сумму отправителю.
     * 
     * @param transferId ID перевода
     */
    function rejectTransfer(string calldata transferId) external onlyRegistered {
        require(transfers[transferId].exists, "Transfer not found");
        
        MoneyTransfer storage transfer = transfers[transferId];
        
        require(msg.sender == transfer.receiver, "Only receiver");
        require(transfer.status == TransferStatus.Pending, "Not pending");
        
        transfer.status = TransferStatus.Rejected;
        users[transfer.sender].balance += transfer.amount;
        
        _addNotification(transfer.sender, string(abi.encodePacked("Transfer ", transferId, " rejected")));
        
        emit TransferRejected(transferId, transfer.amount);
    }
    
    /**
     * @notice Отмена денежного перевода отправителем
     * @dev Возможна только если получатель еще не принял/отклонил
     *      Возвращает сумму отправителю
     * 
     * @param transferId ID перевода
     */
    function cancelTransfer(string calldata transferId) external onlyRegistered {
        require(transfers[transferId].exists, "Transfer not found");
        
        MoneyTransfer storage transfer = transfers[transferId];
        
        require(msg.sender == transfer.sender, "Only sender");
        require(transfer.status == TransferStatus.Pending, "Not pending");
        
        transfer.status = TransferStatus.Cancelled;
        users[msg.sender].balance += transfer.amount;
        
        _addNotification(transfer.receiver, string(abi.encodePacked("Transfer ", transferId, " cancelled")));
        
        emit TransferCancelled(transferId, transfer.amount);
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 13: УПРАВЛЕНИЕ ПРОФИЛЕМ
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Обновление персональных данных
     * @dev Любой зарегистрированный пользователь может изменить ФИО и адрес
     * 
     * @param newName Новое ФИО
     * @param newAddress Новый домашний адрес
     */
    function updateProfile(string calldata newName, string calldata newAddress) external onlyRegistered {
        users[msg.sender].name = newName;
        users[msg.sender].homeAddress = newAddress;
        
        emit ProfileUpdated(msg.sender);
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 14: ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ (внутренние)
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Добавление уведомления пользователю (внутренняя функция)
     * @dev Вызывается автоматически при ключевых событиях
     * 
     * @param user Адрес получателя уведомления
     * @param message Текст сообщения
     */
    function _addNotification(address user, string memory message) internal {
        notifications[user].push(Notification({
            message: message,
            timestamp: block.timestamp,
            read: false
        }));
        
        emit NotificationAdded(user, message);
    }
    
    /**
     * @notice Генерация трек-номера (внутренняя)
     * @dev Упрощенная версия: RR + timestamp + индексы
     *      В реальности нужен порядковый номер дня
     * 
     * @param officeIndex Индекс отделения отправления
     * @param destIndex Индекс отделения назначения
     * @param timestamp Текущее время
     * @return Сформированный трек-номер
     */
    function _generateTrackNumber(
        string memory officeIndex,
        string memory destIndex,
        uint256 timestamp
    ) internal pure returns (string memory) {
        return string(abi.encodePacked("RR", _uintToString(timestamp), officeIndex, destIndex));
    }
    
    /**
     * @notice Расчет стоимости доставки (внутренняя)
     * @dev Формула: costPerKg * weight / 100
     *      Делим на 100 т.к. weight в граммах, а costPerKg за 0.1 WEST
     * 
     * @param classType Класс отправления
     * @param weight Вес в граммах
     * @return Стоимость доставки
     */
    function _calculateDeliveryCost(ShipmentClass classType, uint256 weight) internal pure returns (uint256) {
        // Тернарный оператор для выбора стоимости (экономит стек)
        uint256 costPerKg = (classType == ShipmentClass.First) ? COST_CLASS_1 : 
                           (classType == ShipmentClass.Second) ? COST_CLASS_2 : COST_CLASS_3;
        return (costPerKg * weight) / 100;
    }
    
    /**
     * @notice Получение срока доставки по классу (внутренняя)
     * @param classType Класс отправления
     * @return Количество дней
     */
    function _getDeliveryDays(ShipmentClass classType) internal pure returns (uint256) {
        if (classType == ShipmentClass.First) return 5;
        if (classType == ShipmentClass.Second) return 10;
        return 15; // Third class по умолчанию
    }
    
    /**
     * @notice Пополнение баланса (тестовая функция)
     * @dev Для демонстрации - начисляет 10 WEST
     */
    function deposit() external onlyRegistered {
        users[msg.sender].balance += 10 * 10**DECIMALS; // 10 WEST
        emit BalanceToppedUp(msg.sender, 10 * 10**DECIMALS);
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 15: VIEW ФУНКЦИИ (чтение данных, без газа)
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Получение полной информации о пользователе
     * @param userAddress Адрес пользователя
     * @return name ФИО
     * @return homeAddress Домашний адрес
     * @return balance Баланс в WEST
     * @return role Роль
     * @return officeId ID отделения (если сотрудник, иначе пусто)
     */
    function getUserInfo(address userAddress) external view returns (
        string memory name,
        string memory homeAddress,
        uint256 balance,
        Role role,
        string memory officeId
    ) {
        User storage user = users[userAddress];
        require(user.exists, "User not found");
        
        name = user.name;
        homeAddress = user.homeAddress;
        balance = user.balance;
        role = user.role;
        officeId = (user.role == Role.Employee) ? employees[userAddress].officeId : "";
    }
    
    /**
     * @notice Получение данных отправления
     * @param trackNumber Трек-номер
     * @return Структура Shipment
     */
    function getShipment(string calldata trackNumber) external view returns (Shipment memory) {
        require(shipments[trackNumber].exists, "Not found");
        return shipments[trackNumber];
    }
    
    /**
     * @notice Получение истории транзита
     * @param trackNumber Трек-номер
     * @return Массив точек транзита
     */
    function getShipmentTransits(string calldata trackNumber) external view returns (TransitPoint[] memory) {
        return shipmentTransits[trackNumber];
    }
    
    /**
     * @notice Получение данных перевода
     * @param transferId ID перевода
     * @return Структура MoneyTransfer
     */
    function getTransfer(string calldata transferId) external view returns (MoneyTransfer memory) {
        require(transfers[transferId].exists, "Not found");
        return transfers[transferId];
    }
    
    /**
     * @notice Получение списка отправлений пользователя
     * @param user Адрес пользователя
     * @return Массив трек-номеров
     */
    function getUserShipments(address user) external view returns (string[] memory) {
        return userShipments[user];
    }
    
    /**
     * @notice Получение списка переводов пользователя
     * @param user Адрес пользователя
     * @return Массив ID переводов
     */
    function getUserTransfers(address user) external view returns (string[] memory) {
        return userTransfers[user];
    }
    
    /**
     * @notice Получение уведомлений пользователя
     * @param user Адрес пользователя
     * @return Массив уведомлений
     */
    function getNotifications(address user) external view returns (Notification[] memory) {
        return notifications[user];
    }
    
    /**
     * @notice Получение всех отправлений системы
     * @return Массив трек-номеров
     */
    function getAllShipments() external view returns (string[] memory) {
        return allShipments;
    }
    
    /**
     * @notice Получение всех сотрудников
     * @return Массив адресов
     */
    function getAllEmployees() external view returns (address[] memory) {
        return allEmployees;
    }

    // ═════════════════════════════════════════════════════════════════
    // РАЗДЕЛ 16: СТРОКОВЫЕ УТИЛИТЫ (внутренние pure функции)
    // Преобразование типов для формирования строк
    // ═════════════════════════════════════════════════════════════════
    
    /**
     * @notice Преобразование uint в строку
     * @dev Используется для генерации ID и трек-номеров
     * 
     * @param value Число для преобразования
     * @return Строковое представление числа
     */
    function _uintToString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        
        uint256 temp = value;
        uint256 digits;
        
        // Считаем количество цифр
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        
        // Выделяем память под строку
        bytes memory buffer = new bytes(digits);
        
        // Заполняем с конца
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        
        return string(buffer);
    }
    
    /**
     * @notice Преобразование адреса в строку
     * @dev Формат: 0x1234...abcd (42 символа)
     * 
     * @param addr Адрес Ethereum
     * @return Строка с адресом в hex-формате
     */
    function _addressToString(address addr) internal pure returns (string memory) {
        bytes memory alphabet = "0123456789abcdef";
        bytes memory data = abi.encodePacked(addr);
        bytes memory str = new bytes(2 + data.length * 2);
        
        str[0] = "0";
        str[1] = "x";
        
        for (uint256 i = 0; i < data.length; i++) {
            str[2 + i * 2] = alphabet[uint256(uint8(data[i] >> 4))];
            str[3 + i * 2] = alphabet[uint256(uint8(data[i] & 0x0f))];
        }
        
        return string(str);
    }
    
    /**
     * @notice Извлечение подстроки
     * @dev Используется для удаления "RR" из officeId
     * 
     * @param str Исходная строка
     * @param startIndex Начальный индекс (включительно)
     * @param endIndex Конечный индекс (не включительно)
     * @return Подстрока
     */
    function _substring(string memory str, uint256 startIndex, uint256 endIndex) internal pure returns (string memory) {
        bytes memory strBytes = bytes(str);
        bytes memory result = new bytes(endIndex - startIndex);
        
        for (uint256 i = startIndex; i < endIndex; i++) {
            result[i - startIndex] = strBytes[i];
        }
        
        return string(result);
    }
}