export interface ApiTagMetadata {
  readonly name: string;
  readonly en: string;
  readonly ruName: string;
  readonly ru: string;
}

export const API_TAGS: ReadonlyArray<ApiTagMetadata> = [
  {
    name: 'storages',
    en: 'Create, list, inspect and delete storages.\n\nEach storage is a plain entity identified by a name and the Telegram chat id that stores its file chunks. Deleting a storage cascades to its files, chunks and worker assignments.',
    ruName: 'Хранилища',
    ru: 'Создание, просмотр и удаление хранилищ.\n\nХранилище — простая сущность с именем и Telegram chat id, в котором хранятся чанки его файлов. Удаление хранилища каскадно удаляет его файлы, чанки и привязки воркеров.',
  },
  {
    name: 'storage-workers',
    en: 'Manage the Telegram bot tokens (workers) that carry file chunks.\n\nA storage must have at least one assigned worker before it accepts uploads. Worker tokens are rotated per minute under a rate limit so a single bot stays inside the Telegram API budget.',
    ruName: 'Воркеры хранилищ',
    ru: 'Управление токенами Telegram-ботов (воркерами), через которые передаются чанки файлов.\n\nХранилище не принимает файлы, пока к нему не привязан хотя бы один воркер. Токены воркеров меняются каждую минуту по лимиту, чтобы один бот не выходил за бюджет Telegram API.',
  },
  {
    name: 'files',
    en: 'Folders, uploads, downloads, search and deletion inside one storage.\n\nUploads stream into a temporary disk, are split into ~20 MiB chunks and stored in Telegram as documents named `file.ext.part1`, `file.ext.part2`, …; downloads reassemble the chunks on the fly. Deleting a file also deletes its chunk messages from the chat (bots can delete their own messages within 48 hours). Folder paths end with a trailing slash internally.',
    ruName: 'Файлы',
    ru: 'Папки, загрузка, скачивание, поиск и удаление файлов внутри одного хранилища.\n\nЗагрузки потоково пишутся во временный диск, делятся на чанки ~20 МиБ и сохраняются в Telegram как документы с именами `файл.ext.part1`, `файл.ext.part2`, …; скачивание собирает чанки заново на лету. Удаление файла также удаляет его сообщения-чанки из чата (бот может удалять свои сообщения в течение 48 часов). Пути папок внутренне завершаются слэшем.',
  },
  {
    name: 'health',
    en: 'Liveness probe: verifies both the HTTP service and the SQLite database.',
    ruName: 'Состояние',
    ru: 'Проверка работоспособности: подтверждает доступность HTTP-сервиса и базы данных SQLite.',
  },
];
