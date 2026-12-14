import { ApiError } from './errors.js';

const PRIORITIES = new Set(['low', 'medium', 'high']);
const POST_FIELDS = ['title', 'priority', 'categoryId'];
const PATCH_FIELDS = ['title', 'priority', 'categoryId', 'completed'];

// categoryIds — Set существующих id категорий.
// Возвращает НОВЫЙ объект только с нормализованными разрешёнными полями.
// partial=false: title, priority, categoryId обязательны; completed/id запрещены.
// partial=true: хотя бы одно из title, priority, categoryId, completed; id запрещён.
// Ошибка: ApiError(400, 'VALIDATION_ERROR', сообщение, details).
export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  const details = Object.create(null);
  const isObject = value !== null && typeof value === 'object' && !Array.isArray(value);

  if (!isObject) {
    details.body = 'Тело должно быть JSON-объектом.';
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', details);
  }

  const allowedNames = partial ? PATCH_FIELDS : POST_FIELDS;
  const allowed = new Set(allowedNames);

  for (const name of Object.keys(value)) {
    if (allowed.has(name)) continue;
    if (name === 'id') details.id = 'Поле id назначается сервером и не изменяется.';
    else if (name === 'completed') details.completed = 'Поле completed задаётся сервером.';
    else details[name] = `Неизвестное поле: ${name}.`;
  }

  if (!partial) {
    for (const name of allowedNames) {
      if (!Object.hasOwn(value, name)) details[name] = 'Поле обязательно.';
    }
  } else if (!allowedNames.some(name => Object.hasOwn(value, name))) {
    details.body = 'Передайте хотя бы одно поле для обновления.';
  }

  if (Object.hasOwn(value, 'title') && allowed.has('title')) {
    if (typeof value.title !== 'string') details.title = 'Название должно быть строкой.';
    else {
      const length = value.title.trim().length;
      if (length < 1) details.title = 'Название обязательно.';
      else if (length > 100) details.title = 'Название не должно быть длиннее 100 символов.';
    }
  }
  if (Object.hasOwn(value, 'priority') && allowed.has('priority')) {
    if (!PRIORITIES.has(value.priority)) details.priority = 'Приоритет должен быть low, medium или high.';
  }
  if (Object.hasOwn(value, 'categoryId') && allowed.has('categoryId')) {
    const categoryId = value.categoryId;
    if (typeof categoryId !== 'number' || !Number.isSafeInteger(categoryId) || categoryId < 1 || !categoryIds.has(categoryId)) {
      details.categoryId = 'Неизвестная категория.';
    }
  }
  if (Object.hasOwn(value, 'completed') && allowed.has('completed')) {
    if (typeof value.completed !== 'boolean') details.completed = 'Поле completed должно быть boolean.';
  }

  if (Object.keys(details).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', details);
  }

  const normalized = {};
  for (const name of allowedNames) {
    if (Object.hasOwn(value, name)) {
      normalized[name] = name === 'title' ? value.title.trim() : value[name];
    }
  }
  return normalized;
}