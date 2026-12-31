const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const messagesArea = document.getElementById('messagesArea');
const contacts = document.querySelectorAll('.contact');
const searchUser = document.getElementById('searchUser');

// Auto scroll to latest message
function scrollToBottom() {
  messagesArea.scrollTop = messagesArea.scrollHeight;
}

scrollToBottom();

// Format current time
function getCurrentTime() {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Send message
messageForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const message = messageInput.value.trim();

  if (!message) return;

  const messageElement = document.createElement('div');
  messageElement.classList.add('message', 'sent');

  const content = document.createElement('div');
  content.classList.add('message-content');

  content.appendChild(document.createTextNode(message));

  const timestamp = document.createElement('span');
  timestamp.classList.add('timestamp');
  timestamp.textContent = getCurrentTime();

  content.appendChild(timestamp);
  messageElement.appendChild(content);

  messagesArea.appendChild(messageElement);

  messageInput.value = '';

  scrollToBottom();
});

// Search contacts
searchUser.addEventListener('input', () => {
  const searchValue = searchUser.value.toLowerCase();

  contacts.forEach((contact) => {
    const name = contact.dataset.name.toLowerCase();

    contact.style.display = name.includes(searchValue) ? 'flex' : 'none';
  });
});

// Select contact
contacts.forEach((contact) => {
  contact.addEventListener('click', () => {
    contacts.forEach((item) => {
      item.classList.remove('active');
    });

    contact.classList.add('active');

    const name = contact.dataset.name;

    document.getElementById('headerName').textContent = name;
    document.getElementById('headerAvatar').textContent = name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .slice(0, 2);
  });
});
