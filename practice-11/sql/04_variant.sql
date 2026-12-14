-- Вариант 2: выполненные задачи категории «Проект».
-- Ожидаемые id: 16, 25.
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON c.id = t.category_id
WHERE c.name = 'Проект'
  AND t.completed
ORDER BY t.id;