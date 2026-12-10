export const RU_INFO = {
  title: 'ufcs API',
  description:
    'Открытый backend API ufcs: хранилища, воркеры хранилищ, папки и файлы в Telegram. Аутентификации нет — ' +
    'обеспечьте изоляцию на уровне сети или обратного прокси.\n\n' +
    'Тела ошибок — простой текст, локализованный по запросу (Accept-Language: en | ru).\n\n' +
    'English version: [API reference (EN)](/api/v1/docs) · [OpenAPI (EN)](/api/v1/openapi.json)',
} as const;

export const RU_TAG_NAMES: Record<string, string> = {
  storages: 'Хранилища',
  'storage-workers': 'Воркеры хранилищ',
  files: 'Файлы',
  health: 'Состояние',
};

export const RU_SERVER_DESCRIPTION = 'Локальная разработка';

export interface OperationText {
  readonly summary: string;
  readonly description?: string;
}

export const RU_OPERATIONS: Record<string, OperationText> = {
  StoragesController_create: { summary: 'Создать хранилище' },
  StoragesController_list: { summary: 'Список хранилищ' },
  StoragesController_get: { summary: 'Получить хранилище' },
  StoragesController_delete: {
    summary: 'Удалить хранилище',
    description: 'Каскадно удаляет файлы, чанки и привязки воркеров.',
  },
  StorageWorkersController_create: {
    summary: 'Зарегистрировать воркер',
    description:
      'Регистрирует токен Telegram-бота. Укажите `storage_id`, чтобы сразу привязать воркер к хранилищу; ' +
      'привязку можно оставить пустой и назначить позже.',
  },
  StorageWorkersController_list: { summary: 'Список воркеров' },
  StorageWorkersController_hasStorageWorkers: { summary: 'Проверить наличие воркеров' },
  FilesController_createFolder: { summary: 'Создать папку' },
  FilesController_upload: {
    summary: 'Загрузить файл с автоименованием',
    description:
      'Файл сохраняется по пути `path/<имя файла>`; при конфликте выбирается свободное имя вида `report (1).txt`.',
  },
  FilesController_uploadTo: {
    summary: 'Загрузить файл по точному пути',
    description: 'Если файл по пути `path` уже существует, возвращается `409`.',
  },
  FilesController_listDirectory: { summary: 'Содержимое папки' },
  FilesController_download: { summary: 'Скачать файл' },
  FilesController_search: { summary: 'Поиск файлов по фрагменту пути' },
  FilesController_delete: {
    summary: 'Удалить файл или папку',
    description: 'Путь с завершающим слэшем (`/files/docs/`) удаляет папку вместе с содержимым.',
  },
  HealthController_check: { summary: 'Состояние сервиса и базы данных' },
};

/** `${operationId}:${status}` → text. */
export const RU_SUCCESS_DESCRIPTIONS: Record<string, string> = {
  'StoragesController_create:201': 'Хранилище создано',
  'StoragesController_list:200': 'Хранилища со статистикой использования',
  'StoragesController_get:200': 'Данные хранилища',
  'StoragesController_delete:204': 'Хранилище удалено; тело ответа пустое',
  'StorageWorkersController_create:201': 'Воркер зарегистрирован',
  'StorageWorkersController_list:200': 'Зарегистрированные воркеры',
  'StorageWorkersController_hasStorageWorkers:200': 'Наличие воркеров у хранилища',
  'FilesController_createFolder:201': 'Папка создана; тело ответа пустое',
  'FilesController_upload:201': 'Файл загружен; тело ответа пустое',
  'FilesController_uploadTo:201': 'Файл загружен; тело ответа пустое',
  'FilesController_listDirectory:200': 'Содержимое папки',
  'FilesController_download:200': 'Содержимое файла',
  'FilesController_search:200': 'Найденные пути',
  'FilesController_delete:200': 'Удалено; тело ответа пустое',
  'HealthController_check:200': 'Сервис и база данных работают',
  'HealthController_check:503': 'Сервис или база данных недоступны',
};

export const RU_PARAMETERS: Record<string, string> = {
  storageId: 'Идентификатор хранилища',
  storage_id: 'Идентификатор хранилища',
  path: 'Путь внутри хранилища',
  search_path: 'Регистронезависимый фрагмент пути для поиска',
};

/** `${operationId(без суффикса [n])}.${propertyName}` → text; multipart bodies. */
export const RU_MULTIPART_PROPERTIES: Record<`${string}.${string}`, string> = {
  'FilesController_upload.file': 'Загружаемый файл',
  'FilesController_upload.path': 'Путь целевой папки или пустая строка для корня хранилища',
  'FilesController_uploadTo.file': 'Загружаемый файл',
  'FilesController_uploadTo.path': 'Точный путь для сохранения файла',
};

export const RU_SCHEMA_PROPERTIES: Record<`${string}.${string}`, string> = {
  'CreateStorageDto.name': 'Имя хранилища (уникальное)',
  'CreateStorageDto.chat_id': 'Telegram chat id для хранения чанков файлов',
  'CreateStorageWorkerDto.name': 'Имя воркера (уникальное)',
  'CreateStorageWorkerDto.token': 'Токен Telegram-бота (уникальный)',
  'CreateStorageWorkerDto.storage_id': 'Хранилище, к которому привязывается воркер',
  'HasStorageWorkersQueryDto.storage_id': 'Идентификатор хранилища',
  'CreateFolderDto.path': 'Путь родительской папки или пустая строка для корня хранилища',
  'CreateFolderDto.folder_name': 'Имя новой папки',
  'UploadFileDto.path': 'Путь целевой папки или пустая строка для корня хранилища',
  'SearchFilesQueryDto.search_path': 'Регистронезависимый фрагмент пути для поиска',
  'StorageResponse.id': 'Идентификатор хранилища',
  'StorageResponse.name': 'Имя хранилища',
  'StorageResponse.chat_id': 'Telegram chat id для хранения чанков файлов',
  'StorageWithInfoResponse.id': 'Идентификатор хранилища',
  'StorageWithInfoResponse.name': 'Имя хранилища',
  'StorageWithInfoResponse.chat_id': 'Telegram chat id для хранения чанков файлов',
  'StorageWithInfoResponse.files_amount': 'Количество файлов в хранилище',
  'StorageWithInfoResponse.size': 'Общий размер файлов в байтах',
  'StoragesListResponse.storages': 'Все хранилища',
  'StorageWorkerResponse.id': 'Идентификатор воркера',
  'StorageWorkerResponse.name': 'Имя воркера',
  'StorageWorkerResponse.token': 'Токен Telegram-бота',
  'StorageWorkerResponse.storage_id': 'Идентификатор привязанного хранилища или null',
  'HasStorageWorkersResponse.has': 'Есть ли у хранилища хотя бы один воркер',
  'FileSystemElement.path': 'Полный путь внутри хранилища',
  'FileSystemElement.name': 'Имя элемента',
  'FileSystemElement.size': 'Размер в байтах; у папок 0',
  'FileSystemElement.is_file': 'Является ли элемент файлом (false для папок)',
  'SearchFileSystemElement.path': 'Полный путь внутри хранилища',
  'SearchFileSystemElement.is_file': 'Является ли элемент файлом (false для папок)',
  'HealthResponse.status': 'Общий статус сервиса',
  'HealthResponse.database': 'Доступность базы данных',
};
