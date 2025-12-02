import { test, expect } from '@playwright/test';
import { TodosController } from '../controllers/todos-controller.js';
import { TodoBuilder } from '../builders/todo-builder.js';

let todosController;
let challengerToken;

test.beforeAll(async ({ request }) => {
  const response = await request.post('https://apichallenges.herokuapp.com/challenger');
  const headers = response.headers();
  challengerToken = headers['x-challenger'];
  console.log('Challenger Token: ' + challengerToken);
});

test.beforeEach(async ({ request }) => {
  todosController = new TodosController(request, 'https://apichallenges.herokuapp.com', challengerToken);
});

// GET запросы
test.describe('GET запросы @API', () => {
  
  test('получение всех задач @GET', async () => {
    const response = await todosController.getAll();
    expect(response.status()).toBe(200);
    
    const data = await response.json();
    expect(Array.isArray(data.todos)).toBe(true);
    expect(data.todos.length).toBeGreaterThan(0);
    
    const firstTodo = data.todos[0];
    expect(firstTodo).toHaveProperty('id');
    expect(firstTodo).toHaveProperty('title');
    expect(firstTodo).toHaveProperty('doneStatus');
    expect(typeof firstTodo.doneStatus).toBe('boolean');
  });

  test('поиск задачи по идентификатору @GET', async () => {
    const testTodo = new TodoBuilder().withTitle('Поиск по ID тест').build();
    const createResponse = await todosController.create(testTodo);
    const createdTodo = await createResponse.json();

    const response = await todosController.getById(createdTodo.id);
    expect(response.status()).toBe(200);
    
    const foundData = await response.json();
    expect(foundData.todos).toBeDefined();
    expect(foundData.todos.length).toBe(1);
    
    const foundTodo = foundData.todos[0];
    expect(foundTodo.id).toBe(createdTodo.id);
    expect(foundTodo.title).toBe('Поиск по ID тест');
  });

  test('обработка несуществующей задачи @GET', async () => {
    const response = await todosController.getById(999999);
    expect(response.status()).toBe(404);
  });

  test('фильтрация выполненных задач @GET', async () => {
    const response = await todosController.getFiltered('true');
    expect(response.status()).toBe(200);
    
    const data = await response.json();
    if (data.todos.length > 0) {
      data.todos.forEach(todo => {
        expect(todo.doneStatus).toBe(true);
      });
    }
  });

  test('фильтрация невыполненных задач @GET', async () => {
    const response = await todosController.getFiltered('false');
    expect(response.status()).toBe(200);
    
    const data = await response.json();
    if (data.todos.length > 0) {
      data.todos.forEach(todo => {
        expect(todo.doneStatus).toBe(false);
      });
    }
  });

  test('проверка метаданных ответа @GET', async () => {
    const response = await todosController.getAll();
    expect(response.status()).toBe(200);
    
    const contentType = response.headers()['content-type'];
    expect(contentType).toContain('application/json');
  });

  test('обработка пустого списка задач @GET', async () => {
    const response = await todosController.getAll();
    expect(response.status()).toBe(200);
    
    const data = await response.json();
    expect(Array.isArray(data.todos)).toBe(true);
  });

  test('проверка пагинации @GET', async () => {
    const response = await todosController.request.get(`${todosController.baseURL}/todos?page=1&limit=5`, {
      headers: {
        'X-Challenger': challengerToken,
      }
    });
    expect(response.status()).toBe(200);
    
    const data = await response.json();
    expect(data.todos.length).toBeGreaterThan(0);
  });

  test('валидация структуры объекта задачи @GET', async () => {
    const response = await todosController.getAll();
    const data = await response.json();
    
    if (data.todos.length > 0) {
      const todo = data.todos[0];
      expect(todo).toHaveProperty('id');
      expect(todo).toHaveProperty('title');
      expect(todo).toHaveProperty('doneStatus');
      expect(todo).toHaveProperty('description');
      expect(typeof todo.id).toBe('number');
      expect(typeof todo.title).toBe('string');
      expect(typeof todo.doneStatus).toBe('boolean');
      expect(typeof todo.description).toBe('string');
    }
  });

  test('поиск задачи с минимальным идентификатором @GET', async () => {
    const response = await todosController.getAll();
    const data = await response.json();
    
    if (data.todos.length > 0) {
      const minIdTodo = data.todos.reduce((min, todo) => todo.id < min.id ? todo : min);
      const responseById = await todosController.getById(minIdTodo.id);
      expect(responseById.status()).toBe(200);
      
      const todoData = await responseById.json();
      expect(todoData.todos[0].id).toBe(minIdTodo.id);
    }
  });

  test('проверка заголовков ответа @GET', async () => {
    const response = await todosController.getAll();
    const headers = response.headers();
    
    expect(headers['content-type']).toContain('application/json');
    expect(headers['x-challenger']).toBe(challengerToken);
    expect(response.status()).toBe(200);
  });
});

// POST запросы
test.describe('POST запросы @API', () => {
  
  test('создание задачи со всеми параметрами @POST', async () => {
    const testTodo = new TodoBuilder()
      .withTitle('Тестовая задача для задания')
      .withDescription('Подробное описание для задания')
      .withDoneStatus(true)
      .build();

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.title).toBe('Тестовая задача для задания');
    expect(createdTodo.description).toBe('Подробное описание для задания');
    expect(createdTodo.doneStatus).toBe(true);
    expect(createdTodo.id).toBeDefined();
  });

  test('создание задачи с минимальными параметрами @POST', async () => {
    const minimalTodo = { title: 'Тест минимального набора' };

    const response = await todosController.create(minimalTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.title).toBe('Тест минимального набора');
    expect(createdTodo.doneStatus).toBe(false);
  });

  test('валидация пустого заголовка @POST', async () => {
    const invalidTodo = { title: '' };

    const response = await todosController.create(invalidTodo);
    expect(response.status()).toBe(400);
  });

  test('валидация отсутствия заголовка @POST', async () => {
    const invalidTodo = { description: 'Проверка без заголовка' };

    const response = await todosController.create(invalidTodo);
    expect(response.status()).toBe(400);
  });

  test('создание задачи со специальными символами @POST', async () => {
    const specialTodo = {
      title: 'Название со спецсимволами:测试 0!@#$%',
      description: 'Описание ><:='
    };

    const response = await todosController.create(specialTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.title).toBe('Название со спецсимволами:测试 0!@#$%');
  });

  test('проверка граничных значений @POST', async () => {
    const longTitle = 'A'.repeat(100);
    const longTodo = { title: longTitle };

    const response = await todosController.create(longTodo);
    
    if (response.status() === 201) {
      const createdTodo = await response.json();
      expect(createdTodo.title).toBe(longTitle);
    } else {
      expect(response.status()).toBe(400);
    }
  });

  test('множественное создание задач @POST', async () => {
    const todo1 = new TodoBuilder().withTitle('Первая запись').build();
    const todo2 = new TodoBuilder().withTitle('Вторая запись').build();

    const response1 = await todosController.create(todo1);
    const response2 = await todosController.create(todo2);
    
    expect(response1.status()).toBe(201);
    expect(response2.status()).toBe(201);
    
    const created1 = await response1.json();
    const created2 = await response2.json();
    expect(created1.id).not.toBe(created2.id);
  });

  test('создание задачи с максимальной длиной заголовка @POST', async () => {
    const maxTitle = '1'.repeat(50);
    const testTodo = { title: maxTitle };

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.title).toBe(maxTitle);
    expect(createdTodo.title.length).toBe(50);
  });

  test('создание задачи с максимальной длиной описания @POST', async () => {
    const maxDescription = 'B'.repeat(200);
    const testTodo = {
      title: 'Тест с максимальным описанием',
      description: maxDescription
    };

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.description).toBe(maxDescription);
  });

  test('создание задачи со статусом false @POST', async () => {
    const testTodo = {
      title: 'Тест со статусом false',
      doneStatus: false
    };

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.doneStatus).toBe(false);
  });

  test('создание задачи со статусом true @POST', async () => {
    const testTodo = {
      title: 'Тест со статусом true',
      doneStatus: true
    };

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.doneStatus).toBe(true);
  });
});

// PUT запросы
test.describe('PUT запросы @API', () => {
  let existingTodoId;

  test.beforeEach(async () => {
    const testTodo = new TodoBuilder().withTitle('Начальная запись').build();
    const createResponse = await todosController.create(testTodo);
    const createdTodo = await createResponse.json();
    existingTodoId = createdTodo.id;
  });

  test('полное обновление задачи @PUT', async () => {
    const updatedData = new TodoBuilder()
      .withTitle('Обновленная запись')
      .withDescription('Что-то новое здесь')
      .withDoneStatus(true)
      .build();

    const response = await todosController.update(existingTodoId, updatedData);
    expect(response.status()).toBe(200);
    
    const updatedTodo = await response.json();
    expect(updatedTodo.title).toBe('Обновленная запись');
    expect(updatedTodo.description).toBe('Что-то новое здесь');
    expect(updatedTodo.doneStatus).toBe(true);
  });

  test('перезапись данных задачи @PUT', async () => {
    const updateData = { title: 'Только заголовок изменен' };

    const response = await todosController.update(existingTodoId, updateData);
    expect(response.status()).toBe(200);
    
    const updatedTodo = await response.json();
    expect(updatedTodo.title).toBe('Только заголовок изменен');
  });

  test('обработка обновления несуществующей задачи @PUT', async () => {
    const updateData = new TodoBuilder().build();
    const response = await todosController.update(999999, updateData);
    expect(response.status()).toBe(400);
  });

  test('обновление только описания @PUT', async () => {
    const updateData = {
      title: 'Начальная запись', 
      description: 'Обновленное описание'
    };

    const response = await todosController.update(existingTodoId, updateData);
    expect(response.status()).toBe(200);
    
    const updatedTodo = await response.json();
    expect(updatedTodo.description).toBe('Обновленное описание');
    expect(updatedTodo.title).toBe('Начальная запись');
  });

  test('обновление только статуса выполнения @PUT', async () => {
    const updateData = {
      title: 'Начальная запись', 
      doneStatus: true
    };

    const response = await todosController.update(existingTodoId, updateData);
    expect(response.status()).toBe(200);
    
    const updatedTodo = await response.json();
    expect(updatedTodo.doneStatus).toBe(true);
    expect(updatedTodo.title).toBe('Начальная запись');
  });
});

// DELETE запросы
test.describe('DELETE запросы @API', () => {
  
  test('удаление задачи @DELETE', async () => {
    const testTodo = new TodoBuilder().withTitle('Задача для удаления').build();
    const createResponse = await todosController.create(testTodo);
    const createdTodo = await createResponse.json();
    const todoId = createdTodo.id;

    const deleteResponse = await todosController.delete(todoId);
    expect(deleteResponse.status()).toBe(200);

    const getResponse = await todosController.getById(todoId);
    expect(getResponse.status()).toBe(404);
  });

  test('обработка удаления несуществующей задачи @DELETE', async () => {
    const response = await todosController.delete(999999);
    expect(response.status()).toBe(404);
  });

  test('удаление с последующей проверкой отсутствия в списке @DELETE', async () => {
    const testTodo = new TodoBuilder().withTitle('Задача для удаления').build();
    const createResponse = await todosController.create(testTodo);
    const createdTodo = await createResponse.json();
    const todoId = createdTodo.id;

    const deleteResponse = await todosController.delete(todoId);
    expect(deleteResponse.status()).toBe(200);

    const allResponse = await todosController.getAll();
    const allTodos = await allResponse.json();
    
    const deletedTodoExists = allTodos.todos.some(todo => todo.id === todoId);
    expect(deletedTodoExists).toBe(false);
  });
});

// Тесты валидации
test.describe('Тесты валидации @API', () => {
  
  test('отклонение слишком длинного заголовка @POST', async () => {
    const tooLongTitle = 'A'.repeat(51);
    const testTodo = { title: tooLongTitle };

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(400);
  });

  test('отклонение неверного типа статуса выполнения @POST', async () => {
    const testTodo = {
      title: 'Тест с неверным статусом',
      doneStatus: 'неверный-булев'
    };

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(400);
  });
});

// Граничные случаи
test.describe('Граничные случаи @API', () => {
  
  test('создание задачи с очень коротким заголовком @POST', async () => {
    const shortTitle = '1';
    const testTodo = { title: shortTitle };

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.title).toBe(shortTitle);
  });

  test('создание задачи с пустым описанием @POST', async () => {
    const testTodo = {
      title: 'Тест с пустым описанием',
      description: ''
    };

    const response = await todosController.create(testTodo);
    expect(response.status()).toBe(201);
    
    const createdTodo = await response.json();
    expect(createdTodo.description).toBe('');
  });
});