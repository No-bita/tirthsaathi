import './style.css';
import Lenis from 'lenis';

// ==========================================
// 1. Smooth Scrolling (Lenis)
// ==========================================
let lenis;
const initScroll = () => {
  lenis = new Lenis({
    duration: 1.4,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 1.15,
  });

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
};

// ==========================================
// 2. Custom Magnetic Cursor
// ==========================================
const cursor = document.getElementById('customCursor');
const cursorDot = document.getElementById('customCursorDot');

let mouse = { x: 0, y: 0 };
let cursorOuter = { x: 0, y: 0 };
let cursorInner = { x: 0, y: 0 };

window.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

// Interpolation (lerp) loop for buttery cursor movements
const renderCursor = () => {
  // Lerp outer cursor
  cursorOuter.x += (mouse.x - cursorOuter.x) * 0.15;
  cursorOuter.y += (mouse.y - cursorOuter.y) * 0.15;
  cursor.style.transform = `translate3d(${cursorOuter.x}px, ${cursorOuter.y}px, 0) translate(-50%, -50%)`;

  // Lerp inner dot
  cursorInner.x += (mouse.x - cursorInner.x) * 0.35;
  cursorInner.y += (mouse.y - cursorInner.y) * 0.35;
  cursorDot.style.transform = `translate3d(${cursorInner.x}px, ${cursorInner.y}px, 0) translate(-50%, -50%)`;

  requestAnimationFrame(renderCursor);
};

// Magnetic hover effects
const initCursorHover = () => {
  const targets = document.querySelectorAll('.magnetic-target');

  targets.forEach((target) => {
    target.addEventListener('mouseenter', () => {
      cursor.classList.add('hovering');
      playTone('hover');
    });

    target.addEventListener('mousemove', (e) => {
      const rect = target.getBoundingClientRect();
      const targetX = rect.left + rect.width / 2;
      const targetY = rect.top + rect.height / 2;

      // Magnetic pull: slide the cursor toward center of the element
      mouse.x = targetX + (e.clientX - targetX) * 0.35;
      mouse.y = targetY + (e.clientY - targetY) * 0.35;

      cursor.classList.add('magnetic');
    });

    target.addEventListener('mouseleave', () => {
      cursor.classList.remove('hovering');
      cursor.classList.remove('magnetic');
    });
  });
};

// ==========================================
// 3. Immersive Audio Design (Web Audio API & Custom Chant)
// ==========================================
let audioCtx = null;
let droneGain = null;
let audioBuffer = null;
let audioSource = null;
let soundPlaying = false;
let audioLoading = false;

const initAudio = async () => {
  if (audioCtx) return;
  audioLoading = true;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  droneGain = audioCtx.createGain();
  droneGain.connect(audioCtx.destination);
  droneGain.gain.setValueAtTime(0, audioCtx.currentTime);

  try {
    const response = await fetch('/har_har_mahadev.mp3');
    const arrayBuffer = await response.arrayBuffer();
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    
    audioSource = audioCtx.createBufferSource();
    audioSource.buffer = audioBuffer;
    audioSource.loop = true;
    audioSource.connect(droneGain);
    audioSource.start(0);
  } catch (error) {
    console.error('Failed to load ambient audio:', error);
  } finally {
    audioLoading = false;
  }
};

const startAutoplay = async () => {
  // Remove event listeners immediately to prevent double calls
  window.removeEventListener('click', startAutoplay);
  window.removeEventListener('scroll', startAutoplay);
  window.removeEventListener('touchstart', startAutoplay);
  window.removeEventListener('keydown', startAutoplay);

  await initAudio();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const btn = document.getElementById('soundToggle');
  const label = btn.querySelector('.sound-label');

  // Fade in the ambient audio
  droneGain.gain.setTargetAtTime(0.5, audioCtx.currentTime, 1.5);
  btn.classList.add('playing');
  label.textContent = 'SOUND ON';
  soundPlaying = true;
};

// Listen for first interaction to trigger audio safely (due to autoplay policy)
window.addEventListener('click', startAutoplay);
window.addEventListener('scroll', startAutoplay);
window.addEventListener('touchstart', startAutoplay);
window.addEventListener('keydown', startAutoplay);

const toggleSound = async () => {
  if (!audioCtx) {
    await initAudio();
  }

  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const btn = document.getElementById('soundToggle');
  const label = btn.querySelector('.sound-label');

  if (!soundPlaying) {
    // Fade in
    droneGain.gain.setTargetAtTime(0.5, audioCtx.currentTime, 1.5);
    btn.classList.add('playing');
    label.textContent = 'SOUND ON';
    soundPlaying = true;
  } else {
    // Fade out
    droneGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.5);
    btn.classList.remove('playing');
    label.textContent = 'SOUND OFF';
    soundPlaying = false;
  }
};

// Play short UI feedback sounds
const playTone = (type) => {
  if (!audioCtx || !soundPlaying || audioLoading) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  if (type === 'hover') {
    // Subtle luxury high-freq bell/chime ping
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime); // High A
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.015, audioCtx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.6);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.65);
  } else if (type === 'click') {
    // Organic woodblock-style tick
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, audioCtx.currentTime);
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.04, audioCtx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
  } else if (type === 'success') {
    // Warm harmonic ascent
    const t = audioCtx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.4);
    gain.gain.setValueAtTime(0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    osc.start();
    osc.stop(t + 0.6);
  }
};

// ==========================================
// 4. Parallax & Motion Scroll Tracking
// ==========================================
const initScrollAnimations = () => {
  // Intersection Observer for scroll entrance reveals
  const revealElements = document.querySelectorAll('.reveal-el');
  const observerOptions = {
    root: null,
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px',
  };

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        // Once revealed, no need to track
        revealObserver.unobserve(entry.target);
      }
    });
  }, observerOptions);

  revealElements.forEach((el) => revealObserver.observe(el));

  // Simple Parallax Effect on scroll
  const parallaxItems = document.querySelectorAll('.parallax-item');
  if (lenis) {
    lenis.on('scroll', () => {
      const scrollY = window.scrollY;
      parallaxItems.forEach((item) => {
        const speed = parseFloat(item.getAttribute('data-speed')) || 1;
        // Shift item slowly based on speed ratio
        const yOffset = (scrollY * (1 - speed)) * 0.15;
        const img = item.querySelector('.dest-image');
        if (img) {
          img.style.transform = `scale(1.05) translateY(${yOffset}px)`;
        }
      });
    });
  }
};

// ==========================================
// 5. Navigation & Overlay Menu
// ==========================================
const initNavigation = () => {
  const menuBtn = document.getElementById('menuBtn');
  const overlayMenu = document.getElementById('overlayMenu');
  const navLinks = document.querySelectorAll('.nav-item-link');

  const toggleMenu = () => {
    menuBtn.classList.toggle('active');
    overlayMenu.classList.toggle('active');
    
    // Toggle page scroll state
    if (overlayMenu.classList.contains('active')) {
      lenis?.stop();
    } else {
      lenis?.start();
    }
    playTone('click');
  };

  menuBtn.addEventListener('click', toggleMenu);

  // Close menu when clicking nav links
  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      // Allow scroll transition
      menuBtn.classList.remove('active');
      overlayMenu.classList.remove('active');
      lenis?.start();
      
      const targetId = link.getAttribute('href');
      if (targetId.startsWith('#')) {
        e.preventDefault();
        const targetSection = document.querySelector(targetId);
        if (targetSection) {
          lenis.scrollTo(targetSection, { duration: 1.8 });
        }
      }
    });
  });
};

// ==========================================
// 6. Form Interactions & Submission
// ==========================================
const initForm = () => {
  const form = document.getElementById('inquiryForm');
  const submitBtn = document.getElementById('submitBtn');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    playTone('click');

    // Basic validity check
    if (form.checkValidity()) {
      const btnText = submitBtn.querySelector('.btn-text');
      btnText.textContent = 'REQUEST SENT';
      submitBtn.style.borderColor = 'var(--accent-gold)';
      submitBtn.style.color = 'var(--bg-color)';
      submitBtn.querySelector('.btn-hover-bg').style.transform = 'scaleX(1)';
      
      playTone('success');
      
      // Simple alert representation for high-end luxury
      setTimeout(() => {
        alert('TirthSaathi Private Office has received your request. An invitation advisor will reach out shortly.');
        form.reset();
        btnText.textContent = 'REQUEST AN INVITATION';
        submitBtn.style.color = 'var(--text-primary)';
        submitBtn.querySelector('.btn-hover-bg').style.transform = 'scaleX(0)';
      }, 500);
    } else {
      // Focus on first invalid
      form.reportValidity();
    }
  });

  submitBtn.addEventListener('click', () => {
    playTone('click');
  });
};

// ==========================================
// Initialization
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  initScroll();
  renderCursor();
  initCursorHover();
  initScrollAnimations();
  initNavigation();
  initForm();

  // Sound toggle activation
  document.getElementById('soundToggle').addEventListener('click', toggleSound);
});
