const trigger = document.querySelector('[data-passkey]');
const panel = document.getElementById('passkey');

trigger.addEventListener('click', () => panel.showModal());
