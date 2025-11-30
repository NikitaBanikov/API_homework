export class TodoAPI {
  constructor(request, baseURL, token) {
    this.request = request;
    this.baseURL = baseURL;
    this.token = token;
    this.commonHeaders = {
      'X-Challenger': this.token,
    };
    this.jsonHeaders = {
      'X-Challenger': this.token,
      'Content-Type': 'application/json'
    };
  }

  // GET методы
  async getAll() {
    return await this.request.get(`${this.baseURL}/todos`, {
      headers: this.commonHeaders
    });
  }

  async getById(id) {
    return await this.request.get(`${this.baseURL}/todos/${id}`, {
      headers: this.commonHeaders
    });
  }

  async getFiltered(doneStatus) {
    return await this.request.get(`${this.baseURL}/todos?doneStatus=${doneStatus}`, {
      headers: this.commonHeaders
    });
  }

  // POST методы  
  async create(todoData) {
    return await this.request.post(`${this.baseURL}/todos`, {
      headers: this.jsonHeaders,
      data: todoData
    });
  }

  // PUT методы
  async update(id, todoData) {
    return await this.request.put(`${this.baseURL}/todos/${id}`, {
      headers: this.jsonHeaders,
      data: todoData
    });
  }

  // DELETE методы
  async delete(id) {
    return await this.request.delete(`${this.baseURL}/todos/${id}`, {
      headers: this.commonHeaders
    });
  }
}