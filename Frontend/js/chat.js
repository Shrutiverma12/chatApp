const API_URL = 'http://localhost:3000/api/messages';
const USERS_API = 'http://localhost:3000/api/users';

const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const messagesArea = document.getElementById('messagesArea');
const contactsList = document.getElementById('contactsList');

const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem('user') || 'null');

let selectedReceiverId = null;

if (!token || !currentUser) {
  window.location.href = 'login.html';
  throw new Error('User not logged in');
}
const searchUser = document.getElementById('searchUser');

searchUser.addEventListener('input', () => {
  const searchText = searchUser.value.toLowerCase();

  document.querySelectorAll('.contact').forEach((contact) => {
    const name = contact.dataset.name.toLowerCase();

    contact.style.display = name.includes(searchText) ? 'flex' : 'none';
  });
});

// SOCKET.IO CONNECTION
const socket = io('http://localhost:3000', {
  auth: { token },
});

socket.on('connect', () => {
  console.log('Socket connected:', socket.id);
});

socket.on('connect_error', (error) => {
  console.error('Socket error:', error.message);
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

    // Clear previous conversation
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

  document.getElementById('headerAvatar').textContent = user.name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  loadMessages(selectedReceiverId);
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

    contactsList.innerHTML = '';

    if (!data.users || data.users.length === 0) {
      contactsList.textContent = 'No other users found.';
      return;
    }

    data.users.forEach((user) => {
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

      contactsList.appendChild(contact);
    });
  } catch (error) {
    console.error('Load users error:', error);
    contactsList.textContent = 'Unable to load users.';
  }
}

// SEND MESSAGE
messageForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const message = messageInput.value.trim();

  if (!message) return;

  if (!selectedReceiverId) {
    alert('Please select a user first.');
    return;
  }

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        receiverId: selectedReceiverId,
        message,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message);
    }

    // Socket event and API response may both arrive.
    // displayMessage prevents duplicates.
    displayMessage(data.data);

    messageInput.value = '';
    scrollToBottom();
  } catch (error) {
    console.error('Send message error:', error);
    alert(error.message);
  }
});

// RECEIVE REAL-TIME MESSAGES
socket.on('newMessage', (msg) => {
  console.log('New message received:', msg);

  const isCurrentConversation =
    (Number(msg.senderId) === selectedReceiverId &&
      Number(msg.receiverId) === Number(currentUser.id)) ||
    (Number(msg.receiverId) === selectedReceiverId &&
      Number(msg.senderId) === Number(currentUser.id));

  if (isCurrentConversation) {
    displayMessage(msg);
    scrollToBottom();
  }
});

// INITIALIZE DASHBOARD
loadUsers();
