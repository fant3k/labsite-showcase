# LabSite

[Тренажёр](https://project-lab-site.vercel.app/) · [Архитектура](docs/architecture.md) · [Правила проверки](src/catalog-contract.js) · [English](#english)

В LabSite участник читает код, отмечает строки, объясняет свой вывод и получает разбор.
В разделе Practice 147 заданий. Интерфейс работает на русском и английском языках.
Часть заданий доступна без регистрации.

## Проверьте каталог в браузере

Участнику нужен код задания, а эталонный ответ должен остаться на сервере.
В [вымышленном примере с корзиной](examples/catalog.json) один файл `cart.js`.
У него разрешены только поля `fileName`, `language` и `code`.

1. Скачайте репозиторий и откройте [examples/index.html](examples/index.html) в браузере.
   Оставьте [labsite-example.js](examples/labsite-example.js) рядом с HTML.
   Страница работает прямо с диска, без установки пакетов и сети.
2. Включите `"extra": true`. Проверка всего каталога укажет на файл
   `$[0].files[0]: unexpected field`. В ошибке нет имени и значения лишнего поля.
3. Снимите флажок. Проверка свежей копии вернёт `Catalog OK | tasks: 1 | files: 1`.

## Запуск в Node.js 22 или 24

```sh
node check.js examples/catalog.json
node --test
```

Команда `node check.js -` читает UTF-8 JSON из стандартного ввода. Код выхода `0`
означает успех, `1` — нарушение правил, `2` — ошибку аргументов, чтения, кодировки или JSON.

В браузере работает та же [проверка](src/catalog-contract.js).
`LabSiteExample.createCatalog()` создаёт новую копию примера, а
`LabSiteExample.checkCatalog(data)` принимает разобранный JSON и возвращает число
заданий и файлов. При нарушении правил возникает `CatalogError`.

После изменения правил или примера пересоберите [скрипт](examples/labsite-example.js)
из корня репозитория и запустите `node --test`. [Тесты](test/browser.test.js)
сверяют файл с результатом генератора.

```sh
node scripts/build-browser.js > examples/labsite-example.js
```

Проверка контролирует структуру и уникальность идентификаторов. Она не исполняет код
и не оценивает смысл подсказок. Сервер, рабочие задания, ответы и данные пользователей
остаются в приватном проекте. [Как сообщить о проблеме безопасности](SECURITY.md).

## English

LabSite is a bilingual [code review trainer](https://project-lab-site.vercel.app/).
This repository checks the shape of a fictional shopping cart exercise. The production
service, exercises and answer keys are private. The check never runs the exercise code
and cannot judge what a hint reveals.

Open [examples/index.html](examples/index.html) from a local checkout with
[labsite-example.js](examples/labsite-example.js) in the same folder. Toggle
`"extra": true` to reject the file. The error shows only the path and reason.
Uncheck it to restore the original example. No network, server or packages are required.

To embed it, copy [labsite-example.js](examples/labsite-example.js) alongside your HTML.
Each `createCatalog()` call returns a fresh copy. `checkCatalog(data)` accepts parsed JSON
and returns counts or throws a `CatalogError` with a path and reason.

```html
<script src="labsite-example.js"></script>
<script>
  const example = globalThis.LabSiteExample;
  console.log(example.checkCatalog(example.createCatalog())); // { tasks: 1, files: 1 }
</script>
```

Run `node check.js examples/catalog.json` and `node --test` on Node.js 22 or 24.
After editing the checker or fixture, regenerate the script from the repository root
with `node scripts/build-browser.js > examples/labsite-example.js`.
