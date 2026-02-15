# Venture DAO Interface

Веб-интерфейс для децентрализованной автономной организации (DAO) венчурного фонда.

## Описание

Система управления венчурным фондом на базе блокчейна Ethereum. Поддерживает создание предложений, голосование, делегирование голосов и управление токенами.

### Токены

- **PROFI** - Системный токен для голосования участников DAO (100,000 токенов, 12 decimals)
- **RTK** - Wrap-токен для делегирования голосов (20,000,000 токенов, 12 decimals, 1 ETH = 1 RTK)

### Типы пользователей

1. **Неавторизованный пользователь** - просмотр завершенных предложений
2. **Авторизованный пользователь** - покупка RTK, делегирование голосов
3. **Участник DAO** - создание предложений, голосование, инициирование голосований
4. **Владелец** - управление контрактами (mint PROFI, изменение курса, вывод ETH)

## Технологический стек

- Vue 3 (Composition API)
- TypeScript
- Vite
- Pinia (state management)
- Vue Router
- Vuetify 3 (UI components)
- Web3.js (blockchain interaction)
- vue-toastification (notifications)
- dayjs (date handling)

## Установка

```bash
# Установка зависимостей
npm install

# Настройка переменных окружения
cp .env.example .env
# Отредактируйте .env, указав адреса развернутых контрактов

# Запуск dev-сервера
npm run dev

# Сборка для production
npm run build
```

## Настройка MetaMask

1. Установите MetaMask расширение для браузера
2. Добавьте локальную сеть:
   - Network Name: Local Geth
   - RPC URL: http://localhost:8545
   - Chain ID: 1337
   - Currency Symbol: ETH

## Функциональные возможности

### Главная страница
- Общая статистика DAO
- Список активных голосований
- Информация о токенах

### Предложения
- Просмотр всех предложений
- Фильтрация по статусу и типу
- Создание новых предложений (для участников)
- Инициирование голосований

### Голосование
- Просмотр деталей голосования
- Голосование PROFI токенами (для участников)
- Делегирование через RTK токены
- Покупка RTK токенов
- Завершение и отмена голосований

### Профиль
- Информация о пользователе
- Балансы токенов
- История созданных предложений
- История голосований
- История делегирований

### Управление (для владельца)
- Выпуск PROFI токенов
- Изменение курса конвертации RTK/PROFI
- Вывод ETH с контракта

## Структура проекта

```
src/
  components/          # Vue компоненты
    AppHeader.vue
    AppFooter.vue
    StatsCard.vue
    ProposalCard.vue
    VotingCard.vue
    CreateProposalDialog.vue
    InitiateVotingDialog.vue
    VoteDialog.vue
    DelegateDialog.vue
    BuyRTKDialog.vue
  views/               # Страницы
    Home.vue
    Proposals.vue
    ProposalDetail.vue
    Voting.vue
    Profile.vue
    Admin.vue
    NotFound.vue
  stores/              # Pinia stores
    web3.ts
    dao.ts
  services/            # Сервисы и ABI
    abis/
      ProfiToken.ts
      RtkToken.ts
      VentureDAO.ts
  composables/         # Composable функции
    useWeb3.ts
    useDAO.ts
  types/               # TypeScript типы
    index.ts
  config/              # Конфигурация
    contracts.ts
  router/              # Vue Router
    index.ts
  App.vue
  main.ts
```

## Демонстрационные шаги

Интерфейс поддерживает выполнение всех 18 шагов из задания:

1. Запуск системы и развертывание контрактов
2. Создание предложения на инвестирование (Tom)
3-6. Голосование участников (Ben, Rick, Tom)
7. Создание предложения на добавление инвестиций (Rick)
8-9. Голосование (Tom, Ben)
10. Покупка RTK и делегирование (Jack)
11. Отмена голосования (Rick)
12. Создание предложения на управление RTK (Ben)
13-14. Голосование (Rick, Tom)
15. Создание предложения на добавление участника (Tom)
16. Голосование всеми участниками
17. Покупка RTK и делегирование (Jack)
18. Проверка изменений функционала Jack

## Лицензия

MIT
