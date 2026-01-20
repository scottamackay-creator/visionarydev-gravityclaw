/**
 * Live Editor Loader Script
 * This script is injected into published sites to enable live editing for authenticated owners.
 * It creates a floating button that opens the Live Grok Editor when clicked.
 */

(function() {
  'use strict';

  // Configuration - use current origin to be domain-agnostic
  const getEditorUrl = () => {
    // In production, use the same origin as the current page
    return window.location.origin;
  };
  const KEYBOARD_SHORTCUT = { ctrlKey: true, shiftKey: true, key: 'E' };

  // Check if we're in an iframe (preview mode)
  if (window.self !== window.top) {
    return;
  }

  // Get project ID from meta tag or data attribute
  const projectId = document.querySelector('meta[name="project-id"]')?.content 
    || document.documentElement.dataset.projectId
    || window.__LIVE_EDIT_PROJECT_ID__;

  if (!projectId) {
    console.log('[LiveEditor] No project ID found, skipping initialization');
    return;
  }

  // Check for existing session token
  const sessionKey = `live_edit_${projectId}`;
  const existingSession = sessionStorage.getItem(sessionKey);
  
  let isAuthenticated = false;
  
  if (existingSession) {
    try {
      const session = JSON.parse(existingSession);
      if (new Date(session.expiresAt) > new Date()) {
        isAuthenticated = true;
      } else {
        sessionStorage.removeItem(sessionKey);
      }
    } catch (e) {
      sessionStorage.removeItem(sessionKey);
    }
  }

  // Create edit button
  function createEditButton() {
    const button = document.createElement('button');
    button.id = 'live-edit-button';
    button.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/>
        <path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>
      </svg>
    `;
    
    button.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 999999;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 20px rgba(99, 102, 241, 0.4);
      transition: transform 0.2s, box-shadow 0.2s;
      opacity: 0;
      transform: scale(0);
      animation: liveEditButtonIn 0.3s ease-out forwards;
    `;

    // Add hover effect
    button.addEventListener('mouseenter', () => {
      button.style.transform = 'scale(1.1)';
      button.style.boxShadow = '0 6px 30px rgba(99, 102, 241, 0.5)';
    });
    
    button.addEventListener('mouseleave', () => {
      button.style.transform = 'scale(1)';
      button.style.boxShadow = '0 4px 20px rgba(99, 102, 241, 0.4)';
    });

    button.addEventListener('click', openEditor);

    // Add keyframe animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes liveEditButtonIn {
        from {
          opacity: 0;
          transform: scale(0);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
    `;
    document.head.appendChild(style);

    document.body.appendChild(button);
  }

  // Open the editor
  function openEditor() {
    const EDITOR_URL = getEditorUrl();
    // Use URL path params instead of query params for cleaner routing
    const editorPath = `/editor/${projectId}`;
    const editorUrl = new URL(editorPath, EDITOR_URL);
    editorUrl.searchParams.set('liveEdit', 'true');
    editorUrl.searchParams.set('returnUrl', window.location.href);
    
    // Open in popup or new tab
    const width = 500;
    const height = 700;
    const left = window.screen.width - width - 50;
    const top = 50;
    
    window.open(
      editorUrl.toString(),
      'LiveGrokEditor',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
  }

  // Listen for keyboard shortcut
  function handleKeydown(e) {
    if (e.ctrlKey === KEYBOARD_SHORTCUT.ctrlKey &&
        e.shiftKey === KEYBOARD_SHORTCUT.shiftKey &&
        e.key === KEYBOARD_SHORTCUT.key) {
      e.preventDefault();
      openEditor();
    }
  }

  // Check URL for edit mode flag
  function checkEditModeUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get('edit') === 'true' || params.get('admin') === 'true';
  }

  // Initialize
  function init() {
    // Show button if authenticated or in edit mode
    if (isAuthenticated || checkEditModeUrl()) {
      createEditButton();
    }

    // Always listen for keyboard shortcut
    document.addEventListener('keydown', handleKeydown);

    // Listen for messages from editor popup
    window.addEventListener('message', (event) => {
      // Accept messages from same origin
      if (event.origin !== window.location.origin) return;
      
      if (event.data.type === 'LIVE_EDIT_AUTHENTICATED') {
        if (!document.getElementById('live-edit-button')) {
          createEditButton();
        }
      }
      
      if (event.data.type === 'LIVE_EDIT_DEPLOYED') {
        // Reload the page to show changes
        window.location.reload();
      }
    });
  }

  // Wait for DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
