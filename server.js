const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3001;

// ============================================
// MIDDLEWARE
// ============================================

// Parse JSON request body
app.use(express.json());

// Enable CORS untuk frontend bisa akses API
app.use(cors());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============================================
// IN-MEMORY STORAGE
// ============================================

let todos = [
  {
    id: 1,
    title: "Learn Express.js",
    description: "Study REST API development with Express",
    completed: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    title: "Build Todo API",
    description: "Complete the coding interview test",
    completed: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

let nextId = 3; // Counter untuk ID todo berikutnya

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Find todo by ID
 * @param {number} id - Todo ID
 * @returns {object|null} Todo object or null if not found
 */
const findTodoById = (id) => {
  return todos.find((todo) => todo.id === parseInt(id));
};

/**
 * Find todo index by ID
 * @param {number} id - Todo ID
 * @returns {number} Index of todo or -1 if not found
 */
const findTodoIndexById = (id) => {
  return todos.findIndex((todo) => todo.id === parseInt(id));
};

/**
 * Validate todo data
 * @param {object} data - Todo data to validate
 * @returns {object} Validation result { valid: boolean, errors: array }
 */
const validateTodo = (data) => {
  const errors = [];

  if (!data.title || data.title.trim() === "") {
    errors.push("Title is required and cannot be empty");
  }

  if (data.title && data.title.length > 200) {
    errors.push("Title must be less than 200 characters");
  }

  if (data.description && data.description.length > 1000) {
    errors.push("Description must be less than 1000 characters");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

// ============================================
// ROUTES
// ============================================

/**
 * GET / - API Info
 */
app.get("/", (req, res) => {
  res.json({
    message: "Todo REST API - Question 2",
    version: "1.0.0",
    endpoints: {
      "GET /todos": "Get all todos",
      "GET /todos/:id": "Get todo by ID",
      "POST /todos": "Create new todo",
      "PATCH /todos/:id": "Update todo by ID",
      "DELETE /todos/:id": "Delete todo by ID",
    },
  });
});

/**
 * GET /todos - Get all todos
 * Query parameters:
 *   - completed: filter by completion status (true/false)
 *   - sort: sort by field (title, createdAt, updatedAt)
 *   - order: sort order (asc/desc)
 */
app.get("/todos", (req, res) => {
  try {
    const { completed, sort, order } = req.query;

    let filteredTodos = [...todos];

    // Filter by completion status
    if (completed !== undefined) {
      const isCompleted = completed === "true";
      filteredTodos = filteredTodos.filter(
        (todo) => todo.completed === isCompleted
      );
    }

    // Sort todos
    if (sort) {
      const validSortFields = ["title", "createdAt", "updatedAt"];
      if (validSortFields.includes(sort)) {
        filteredTodos.sort((a, b) => {
          const aVal = a[sort];
          const bVal = b[sort];

          if (typeof aVal === "string") {
            return order === "desc"
              ? bVal.localeCompare(aVal)
              : aVal.localeCompare(bVal);
          }

          return order === "desc" ? bVal - aVal : aVal - bVal;
        });
      }
    }

    res.json({
      success: true,
      message: "Todos retrieved successfully",
      count: filteredTodos.length,
      data: filteredTodos,
    });
  } catch (error) {
    console.error("Error getting todos:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

/**
 * GET /todos/:id - Get todo by ID
 */
app.get("/todos/:id", (req, res) => {
  try {
    const { id } = req.params;
    const todo = findTodoById(id);

    if (!todo) {
      return res.status(404).json({
        success: false,
        error: "Todo not found",
        message: `Todo with ID ${id} does not exist`,
      });
    }

    res.json({
      success: true,
      message: "Todo retrieved successfully",
      data: todo,
    });
  } catch (error) {
    console.error("Error getting todo:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

/**
 * POST /todos - Create new todo
 * Body: { title, description?, completed? }
 */
app.post("/todos", (req, res) => {
  try {
    const { title, description = "", completed = false } = req.body;

    // Validate input
    const validation = validateTodo({ title, description });
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        messages: validation.errors,
      });
    }

    // Create new todo
    const newTodo = {
      id: nextId++,
      title: title.trim(),
      description: description.trim(),
      completed: Boolean(completed),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    todos.push(newTodo);

    // Return created todo with 201 status
    res.status(201).json({
      success: true,
      message: "Todo created successfully",
      data: newTodo,
    });
  } catch (error) {
    console.error("Error creating todo:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

/**
 * PATCH /todos/:id - Update specific fields of todo
 * Body: { title?, description?, completed? }
 */
app.patch("/todos/:id", (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Find todo
    const todoIndex = findTodoIndexById(id);
    if (todoIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "Todo not found",
        message: `Todo with ID ${id} does not exist`,
      });
    }

    // Check if there are fields to update
    const allowedFields = ["title", "description", "completed"];
    const updateFields = Object.keys(updates).filter((key) =>
      allowedFields.includes(key)
    );

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No valid fields to update",
        message:
          "Please provide at least one field to update: title, description, or completed",
      });
    }

    // Validate updates
    if (updates.title !== undefined) {
      const validation = validateTodo({ title: updates.title });
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          messages: validation.errors,
        });
      }
    }

    // Apply updates
    const todo = todos[todoIndex];

    if (updates.title !== undefined) {
      todo.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      todo.description = updates.description.trim();
    }

    if (updates.completed !== undefined) {
      todo.completed = Boolean(updates.completed);
    }

    // Update timestamp
    todo.updatedAt = new Date().toISOString();

    res.json({
      success: true,
      message: "Todo updated successfully",
      data: todo,
    });
  } catch (error) {
    console.error("Error updating todo:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

/**
 * DELETE /todos/:id - Delete todo
 */
app.delete("/todos/:id", (req, res) => {
  try {
    const { id } = req.params;

    // Find todo index
    const todoIndex = findTodoIndexById(id);
    if (todoIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "Todo not found",
        message: `Todo with ID ${id} does not exist`,
      });
    }

    // Remove todo from array
    const deletedTodo = todos.splice(todoIndex, 1)[0];

    res.json({
      success: true,
      message: "Todo deleted successfully",
      data: deletedTodo,
    });
  } catch (error) {
    console.error("Error deleting todo:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
    });
  }
});

// ============================================
// ERROR HANDLING
// ============================================

// 404 Handler - Route not found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
    message: `Cannot ${req.method} ${req.path}`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Global error handler:", err.stack);
  res.status(500).json({
    success: false,
    error: "Something went wrong!",
    message: err.message,
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log("\n" + "=".repeat(60));
  console.log("🚀 TODO REST API - Question 2");
  console.log("=".repeat(60));
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log("");
  console.log("📌 Available Endpoints:");
  console.log("");
  console.log("   GET    /              - API info");
  console.log("   GET    /todos         - Get all todos");
  console.log("   GET    /todos/:id     - Get todo by ID");
  console.log("   POST   /todos         - Create new todo");
  console.log("   PATCH  /todos/:id     - Update todo");
  console.log("   DELETE /todos/:id     - Delete todo");
  console.log("");
  console.log("💡 Query Parameters for GET /todos:");
  console.log("   ?completed=true       - Filter by completed status");
  console.log("   ?sort=createdAt       - Sort by field");
  console.log("   ?order=desc           - Sort order");
  console.log("");
  console.log("📊 Current todos count:", todos.length);
  console.log("=".repeat(60) + "\n");
});

module.exports = app;
