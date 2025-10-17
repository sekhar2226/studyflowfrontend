// API Base URL
const API_URL = 'http://localhost:5000/api';

let tasks = [];

// Fetch all tasks from backend
async function fetchTasks() {
    try {
        const response = await fetch(`${API_URL}/tasks`);
        if (!response.ok) throw new Error('Failed to fetch tasks');
        tasks = await response.json();
        renderTasks();
        updateStats();
    } catch (error) {
        console.error('Error fetching tasks:', error);
        showNotification('Error loading tasks. Using offline mode.', 'error');
    }
}

// Set minimum date for deadline
function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('deadline').min = today;
    document.getElementById('deadline').value = today;
}

// Add new task
async function addTask(e) {
    e.preventDefault();
    
    const taskData = {
        subject: document.getElementById('subject').value,
        topic: document.getElementById('topic').value,
        duration: parseFloat(document.getElementById('duration').value),
        priority: document.getElementById('priority').value,
        deadline: document.getElementById('deadline').value
    };

    try {
        const response = await fetch(`${API_URL}/tasks`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(taskData)
        });

        if (!response.ok) throw new Error('Failed to create task');
        
        const newTask = await response.json();
        tasks.push(newTask);
        renderTasks();
        updateStats();
        e.target.reset();
        setMinDate();
        showNotification('Task added successfully!', 'success');
    } catch (error) {
        console.error('Error adding task:', error);
        showNotification('Error adding task. Please try again.', 'error');
    }
}

// Render tasks to UI
function renderTasks() {
    const container = document.getElementById('taskContainer');
    
    if (tasks.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No tasks yet. Add your first study task to get started!</p></div>';
        return;
    }

    container.innerHTML = tasks.map(task => `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <div class="task-info">
                <h3>${task.subject}</h3>
                <p><strong>Topic:</strong> ${task.topic}</p>
                <p><strong>Duration:</strong> ${task.duration} hour(s)</p>
                <p><strong>Deadline:</strong> ${new Date(task.deadline).toLocaleDateString()}</p>
                <div class="task-meta">
                    <span class="badge priority-${task.priority}">${task.priority.toUpperCase()}</span>
                    ${task.completed ? '<span class="badge" style="background: #4CAF50;">✓ Completed</span>' : ''}
                </div>
            </div>
            <div class="task-actions">
                ${!task.completed ? `<button class="btn-small btn-complete" onclick="completeTask('${task._id}')">Complete</button>` : ''}
                <button class="btn-small btn-delete" onclick="deleteTask('${task._id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

// Complete/Uncomplete task
async function completeTask(id) {
    try {
        const response = await fetch(`${API_URL}/tasks/${id}/complete`, {
            method: 'PATCH'
        });

        if (!response.ok) throw new Error('Failed to complete task');
        
        const updatedTask = await response.json();
        const taskIndex = tasks.findIndex(t => t._id === id);
        if (taskIndex !== -1) {
            tasks[taskIndex] = updatedTask;
        }
        
        renderTasks();
        updateStats();
        showNotification('Task updated!', 'success');
    } catch (error) {
        console.error('Error completing task:', error);
        showNotification('Error updating task.', 'error');
    }
}

// Delete task
async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Failed to delete task');
        
        tasks = tasks.filter(t => t._id !== id);
        renderTasks();
        updateStats();
        showNotification('Task deleted successfully!', 'success');
    } catch (error) {
        console.error('Error deleting task:', error);
        showNotification('Error deleting task.', 'error');
    }
}

// Update statistics
function updateStats() {
    document.getElementById('totalTasks').textContent = tasks.length;
    document.getElementById('completedTasks').textContent = tasks.filter(t => t.completed).length;
    document.getElementById('totalHours').textContent = tasks.reduce((sum, t) => sum + t.duration, 0).toFixed(1);
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
        color: white;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        z-index: 1000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('taskForm').addEventListener('submit', addTask);
    setMinDate();
    fetchTasks(); // Load tasks from backend
    
    // Check backend connection
    fetch(`${API_URL}/health`)
        .then(response => response.json())
        .then(data => {
            console.log('Backend connected:', data.message);
            showNotification('Connected to backend!', 'success');
        })
        .catch(error => {
            console.error('Backend connection failed:', error);
            showNotification('Backend offline. Using local mode.', 'error');
        });
});
