const API_URL = 'http://localhost:3000/api/messages';

const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const messagesArea = document.getElementById('messagesArea');

const contacts = document.querySelectorAll('.contact');

let selectedReceiverId = null;

const activeContact = document.querySelector('.contact.active');

if (activeContact) {
  selectedReceiverId = Number(activeContact.dataset.userId);

  console.log('Selected receiver ID:', selectedReceiverId);

  if (!Number.isInteger(selectedReceiverId) || selectedReceiverId <= 0) {
    console.error('Invalid receiver ID. Check data-user-id in chat.html');
  } else {
    loadMessages(selectedReceiverId);
  }
}

// GET CURRENT USER TOKEN
function getToken() {
  return localStorage.getItem('token');
}

// DISPLAY MESSAGE
function displayMessage(msg) {
  const currentUser = JSON.parse(localStorage.getItem('user'));

  const isSender = Number(msg.senderId) === Number(currentUser.id);

  const messageElement = document.createElement('div');

  messageElement.classList.add('message', isSender ? 'sent' : 'received');

  const content = document.createElement('div');
  content.classList.add('message-content');

  // Use textContent to prevent HTML injection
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
  try {
    const response = await fetch(`${API_URL}/${receiverId}`, {
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message);
    }

    messagesArea.innerHTML = '';

    data.messages.forEach((msg) => {
      displayMessage(msg);
    });

    scrollToBottom();
  } catch (error) {
    console.error('Fetch messages error:', error);
    alert(error.message);
  }
}

// SEND MESSAGE
messageForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const message = messageInput.value.trim();

  if (!message) return;

  if (!selectedReceiverId) {
    alert('Please select a user first');
    return;
  }

  try {
    const response = await fetch(API_URL, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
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

    // Display only after successful database save
    displayMessage(data.data);

    messageInput.value = '';

    scrollToBottom();
  } catch (error) {
    console.error('Send message error:', error);
    alert(error.message);
  }
});

// SELECT CONTACT
contacts.forEach((contact) => {
  contact.addEventListener('click', () => {
    contacts.forEach((item) => {
      item.classList.remove('active');
    });

    contact.classList.add('active');

    selectedReceiverId = Number(contact.dataset.userId);

    const name = contact.dataset.name;

    document.getElementById('headerName').textContent = name;

    document.getElementById('headerAvatar').textContent = name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .slice(0, 2);

    loadMessages(selectedReceiverId);
  });
});

// INITIALIZE
if (!getToken()) {
  window.location.href = 'login.html';
} else {
  const activeContact = document.querySelector('.contact.active');

  if (activeContact) {
    selectedReceiverId = Number(activeContact.dataset.userId);

    loadMessages(selectedReceiverId);
  }
}
