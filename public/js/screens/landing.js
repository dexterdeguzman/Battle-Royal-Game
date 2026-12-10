import { network } from '../network.js';
import { showScreen } from '../main.js';
import { initXmas } from './xmas.js';

let createAvatarData = null;
let joinAvatarData = null;

export function initLanding() {
  initXmas();
  const btnCreate = document.getElementById('btnCreate');
  const btnJoin = document.getElementById('btnJoin');
  const createAvatar = document.getElementById('createAvatar');
  const joinAvatar = document.getElementById('joinAvatar');
  const errorMsg = document.getElementById('landingError');

  // Avatar upload handlers
  createAvatar.addEventListener('change', (e) => {
    handleAvatarUpload(e, 'createAvatarPreview', (data) => { createAvatarData = data; });
  });

  joinAvatar.addEventListener('change', (e) => {
    handleAvatarUpload(e, 'joinAvatarPreview', (data) => { joinAvatarData = data; });
  });

  // Create room
  btnCreate.addEventListener('click', () => {
    const name = document.getElementById('createName').value.trim();
    errorMsg.textContent = '';

    if (!name) {
      errorMsg.textContent = 'Please enter your name';
      return;
    }
    if (!createAvatarData) {
      errorMsg.textContent = 'Please upload your photo - it will be your character!';
      return;
    }

    btnCreate.disabled = true;

    network.createRoom((response) => {
      if (response.code) {
        network.joinRoom(response.code, name, createAvatarData, (joinResp) => {
          btnCreate.disabled = false;
          if (joinResp.success) {
            showScreen('lobby', {
              code: joinResp.code,
              players: joinResp.players,
              creatorId: joinResp.creatorId,
              isCreator: true,
            });
          } else {
            errorMsg.textContent = joinResp.error || 'Failed to join room';
          }
        });
      } else {
        btnCreate.disabled = false;
        errorMsg.textContent = 'Failed to create room';
      }
    });
  });

  // Join room
  btnJoin.addEventListener('click', () => {
    const code = document.getElementById('joinCode').value.trim().toUpperCase();
    const name = document.getElementById('joinName').value.trim();
    errorMsg.textContent = '';

    if (!name) {
      errorMsg.textContent = 'Please enter your name';
      return;
    }
    if (!joinAvatarData) {
      errorMsg.textContent = 'Please upload your photo - it will be your character!';
      return;
    }
    if (!code || code.length !== 4) {
      errorMsg.textContent = 'Please enter a 4-character room code';
      return;
    }

    btnJoin.disabled = true;

    network.joinRoom(code, name, joinAvatarData, (response) => {
      btnJoin.disabled = false;
      if (response.success) {
        showScreen('lobby', {
          code: response.code,
          players: response.players,
          creatorId: response.creatorId,
          isCreator: false,
        });
      } else {
        errorMsg.textContent = response.error || 'Failed to join room';
      }
    });
  });
}

function handleAvatarUpload(event, previewId, callback) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      // Resize to 128x128 for better quality as game character
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');

      // Crop to square
      const size = Math.min(img.width, img.height);
      const sx = (img.width - size) / 2;
      const sy = (img.height - size) / 2;
      ctx.drawImage(img, sx, sy, size, size, 0, 0, 128, 128);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
      callback(dataUrl);

      // Update preview
      const preview = document.getElementById(previewId);
      preview.innerHTML = `<img src="${dataUrl}" alt="Avatar">`;
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}
