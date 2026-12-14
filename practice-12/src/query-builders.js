export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery({ completed, priority, categoryId, q }) {
  const conditions = [];
  const values = [];

  for (const [column, value] of [['completed', completed], ['priority', priority], ['category_id', categoryId]]) {
    if (value != null) {
      values.push(value);
      conditions.push(`${column} = $${values.length}`);
    }
  }
  if (q) {
    values.push(`%${escapeLikePattern(q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
  return { text: `SELECT ${taskColumns} FROM public.tasks${where} ORDER BY id`, values };
}

const updateColumns = {
  title: 'title',
  completed: 'completed',
  priority: 'priority',
  categoryId: 'category_id',
};

export function buildUpdateTaskQuery(id, changes) {
  const keys = Object.keys(changes);
  if (!keys.length) throw new TypeError('Нужно указать хотя бы одно поле для изменения.');
  if (keys.some(key => !Object.hasOwn(updateColumns, key))) {
    throw new TypeError('Неизвестное поле для изменения.');
  }

  const assignments = [];
  const values = [];
  for (const [field, column] of Object.entries(updateColumns)) {
    if (Object.hasOwn(changes, field)) {
      assignments.push(`${column} = $${values.push(changes[field])}`);
    }
  }
  values.push(id);
  return {
    text: `UPDATE public.tasks SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING ${taskColumns}`,
    values,
  };
}
