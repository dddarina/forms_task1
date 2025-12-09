import Popover from './js/popover.js';
import './css/style.css';

document.addEventListener('DOMContentLoaded', () => {
  const popoverTriggers = document.querySelectorAll('.popover-trigger');
  
  popoverTriggers.forEach(trigger => {
    new Popover(trigger);
  });
});