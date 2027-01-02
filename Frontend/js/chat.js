const API_URL = 'http://localhost:3000/api/messages';
const USERS_API = 'http://localhost:3000/api/users';

const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const messagesArea = document.getElementById('messagesArea');

const contactsList = document.getElementById('contactsList');
const usersContainer = document.getElementById('users-list');
const searchUser = document.getElementById('searchUser');

const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user') || 'null');

let selectedReceiverId = null;
let allUsers = [];

if (!token || !currentUser) {
  window.location.href = 'login.html';
  throw new Error('User not logged in');
}

// SOCKET.IO CONNECTION
const socket = io('http://localhost:3000', {
  auth: {
    token: token,
  },
});

socket.on('connect', () => {
  console.log('Socket connected:', socket.id);
  console.log('Authenticated user:', currentUser.id);
});

socket.on('connect_error', (error) => {
  console.error('Socket connection error:', error.message);
});

socket.on('disconnect', () => {
  console.log('Socket disconnected');
});

// DISPLAY MESSAGE
function displayMessage(msg) {
  // Prevent duplicate messages
  if (document.querySelector(`[data-message-id="${msg.id}"]`)) {
    return;
  }

  const isSender = Number(msg.senderId) === Number(currentUser.id);

  const messageElement = document.createElement('div');

  messageElement.classList.add('message', isSender ? 'sent' : 'received');

  messageElement.dataset.messageId = msg.id;

  const content = document.createElement('div');
  content.classList.add('message-content');

  content.appendChild(document.createTextNode(msg.message));

  const timestamp = document.createElement('span');
  timestamp.classList.add('timestamp');

  timestamp.textContent = new Date(msg.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  content.appendChild(timestamp);
  messageElement.appendChild(content);
  messagesArea.appendChild(messageElement);
}

// SCROLL TO BOTTOM
function scrollToBottom() {
  messagesArea.scrollTop = messagesArea.scrollHeight;
}

// FETCH CHAT HISTORY
async function loadMessages(receiverId) {
  if (!receiverId || receiverId === Number(currentUser.id)) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/${receiverId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message);
    }

    messagesArea.innerHTML = '';

    data.messages.forEach(displayMessage);

    scrollToBottom();
  } catch (error) {
    console.error('Fetch messages error:', error);
  }
}

// SELECT CONTACT
function selectContact(user, contactElement) {
  document.querySelectorAll('.contact').forEach((item) => {
    item.classList.remove('active');
  });

  contactElement.classList.add('active');

  selectedReceiverId = Number(user.id);

  document.getElementById('headerName').textContent = user.name;

  messagesArea.innerHTML = '';
  // Join personal chat room
  joinPersonalRoom(selectedReceiverId);

  // Load previous messages
  loadMessages(selectedReceiverId);
}

// RENDER USERS
function renderUsers(container) {
  if (!container) return;

  container.innerHTML = '';

  if (allUsers.length === 0) {
    container.textContent = 'No other users found.';
    return;
  }

  allUsers.forEach((user) => {
    const contact = document.createElement('div');

    contact.classList.add('contact');
    contact.dataset.userId = user.id;
    contact.dataset.name = user.name;

    const avatar = document.createElement('div');
    avatar.classList.add('contact-avatar');

    avatar.textContent = user.name.charAt(0).toUpperCase();

    const info = document.createElement('div');
    info.classList.add('contact-info');

    const name = document.createElement('h4');
    name.textContent = user.name;

    const status = document.createElement('p');
    status.textContent = user.isOnline ? 'Online' : 'Offline';

    info.appendChild(name);
    info.appendChild(status);

    contact.appendChild(avatar);
    contact.appendChild(info);

    contact.addEventListener('click', () => {
      selectContact(user, contact);
    });

    container.appendChild(contact);
  });
}

// LOAD ALL USERS
async function loadUsers() {
  try {
    const response = await fetch(USERS_API, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message);
    }

    // Backend returns { message, users }
    allUsers = data.users || [];

    // Render contacts
    if (contactsList) {
      renderUsers(contactsList);
    }

    // Render users in another container if present
    if (usersContainer && usersContainer !== contactsList) {
      renderUsers(usersContainer);
    }

    console.log('Users loaded:', allUsers);
  } catch (error) {
    console.error('Load users error:', error);

    if (contactsList) {
      contactsList.textContent = 'Unable to load users.';
    }
  }
}

// SEARCH USERS
if (searchUser) {
  searchUser.addEventListener('input', () => {
    const searchText = searchUser.value.toLowerCase();

    document.querySelectorAll('.contact').forEach((contact) => {
      const name = contact.dataset.name.toLowerCase();

      contact.style.display = name.includes(searchText) ? 'flex' : 'none';
    });
  });
}

// SEND MESSAGE
messageForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const message = messageInput.value.trim();

  if (!message) return;

  if (!selectedReceiverId) {
    alert('Please select a user first.');
    return;
  }

  const currentUserId = Number(currentUser.id);

  const roomId = [currentUserId, selectedReceiverId]
    .sort((a, b) => a - b)
    .join('_');

  socket.emit('new_message', {
    roomId,
    receiverId: Number(selectedReceiverId),
    message,
  });

  messageInput.value = '';
});

// RECEIVE REAL-TIME MESSAGES
socket.on('new_message', (data) => {
  const isCurrentConversation =
    data.roomId ===
    [Number(currentUser.id), selectedReceiverId]
      .sort((a, b) => a - b)
      .join('_');

  if (isCurrentConversation) {
    displayMessage(data);
    scrollToBottom();
  }
});

// INITIALIZE DASHBOARD
loadUsers();

function joinPersonalRoom(receiverId) {
  const roomId = [Number(currentUser.id), Number(receiverId)]
    .sort((a, b) => a - b)
    .join('_');

  socket.emit('join_room', {
    roomId,
    receiverId: Number(receiverId),
  });

  console.log('Joining room:', roomId);
}
