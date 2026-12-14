-- Каждый запрос завершается «;» и содержит явный ORDER BY.
-- Запросы не изменяют данные. Все колонки перечислены явно.

-- Q1: все задачи с category_name, порядок t.id.
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks t
JOIN public.categories c ON c.id = t.category_id
ORDER BY t.id;

-- Q2: незавершённые high в категории 2 (id 4, 34).
SELECT t.id
FROM public.tasks t
WHERE t.category_id = 2
  AND t.priority = 'high'
  AND NOT t.completed
ORDER BY t.id;

-- Q3: название содержит «ПРОВЕР» без учёта регистра (id 7, 16).
SELECT t.id
FROM public.tasks t
WHERE t.title ILIKE '%ПРОВЕР%'
ORDER BY t.id;

-- Q4: число задач в каждой категории, включая пустые (LEFT JOIN + count(t.id)).
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories c
LEFT JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5: число выполненных и невыполненных задач по категориям.
SELECT c.id,
       c.name,
       count(t.id) FILTER (WHERE t.completed)     AS completed_count,
       count(t.id) FILTER (WHERE NOT t.completed) AS incomplete_count
FROM public.categories c
LEFT JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6: категории, у которых не менее 4 задач (HAVING).
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories c
LEFT JOIN public.tasks t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7: задача id 4; category_id вывести как "categoryId".
SELECT t.id, t.title, t.completed, t.priority, t.category_id AS "categoryId"
FROM public.tasks t
WHERE t.id = 4;