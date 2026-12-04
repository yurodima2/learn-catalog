# Мій каталог навчання

Застосунок Expo (React Native, TypeScript) для каталогу навчальних ресурсів.

## Встановлення

```
cd mobile
npm install
npx playwright install chromium
```

## Запуск у вебі

```
npm run web
```

## Тести

- Модульні: `npm run test:unit`
- Перевірка типів: `npx tsc --noEmit`
- E2E (Playwright, потрібен індивідуальний код, який видає викладач; у репозиторій його не додавайте):

```
$env:CATALOG_ACCESS_CODE = Read-Host "Код"
npm run test:e2e
Remove-Item Env:CATALOG_ACCESS_CODE
```

Playwright сам запускає `expo start --web --port 8098`.
