const express = require('express');
const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Welcome to Task Manager API');
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});


const { readTasks, writeTasks } = require('./utils/fileHandler');
const { v4: uuidv4 } = require('uuid');
const Joi = require('joi');

// Validation schema
const taskSchema = Joi.object({
  title: Joi.string().min(3).required(),
  description: Joi.string().optional(),
  status: Joi.string().valid('pending', 'in-progress', 'completed').required(),
  priority: Joi.string().valid('low', 'medium', 'high').required()
});

// GET all tasks
app.get('/api/tasks', (req, res) => {
  res.json(readTasks());
});

// GET task by ID
app.get('/api/tasks/:id', (req, res) => {
  const task = readTasks().find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

// POST create task
app.post('/api/tasks', (req, res) => {
  const { error } = taskSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });

  const tasks = readTasks();
  const newTask = {
    id: uuidv4(),
    ...req.body,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  tasks.push(newTask);
  writeTasks(tasks);
  res.status(201).json(newTask);
});

// PUT update task
app.put('/api/tasks/:id', (req, res) => {
  const { error } = taskSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });

  let tasks = readTasks();
  const index = tasks.findIndex(t => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Task not found' });

  tasks[index] = { ...tasks[index], ...req.body, updatedAt: new Date().toISOString() };
  writeTasks(tasks);
  res.json(tasks[index]);
});

// DELETE task
app.delete('/api/tasks/:id', (req, res) => {
  let tasks = readTasks();
  const filtered = tasks.filter(t => t.id !== req.params.id);
  if (tasks.length === filtered.length) return res.status(404).json({ error: 'Task not found' });

  writeTasks(filtered);
  res.json({ message: 'Task deleted' });
});

// additional - filter by status
app.get('/api/tasks', (req, res) => {
  let tasks = readTasks();
  const { status, priority, search } = req.query;

  if (status) tasks = tasks.filter(t => t.status === status);
  if (priority) tasks = tasks.filter(t => t.priority === priority);
  if (search) tasks = tasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));

  res.json(tasks);
});
