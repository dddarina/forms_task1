export default class Popover {
  static activePopovers = new Set();

  constructor(element) {
    if (!element) { 
      throw new Error('Element is required for Popover');
    }
    
    this.element = element;
    this.popover = null;
    this.title = element.dataset.popoverTitle || 'Popover title';
    this.content = element.dataset.popoverContent || 'Popover content';
    this.isVisible = false;
    this.boundHandleOutsideClick = this.handleOutsideClick.bind(this);
    this.boundToggle = this.toggle.bind(this);
    
    this.init();
  }

  init() {
    this.element.addEventListener('click', this.boundToggle);
  }

  toggle(event) {
    if (event) { 
      event.preventDefault();
    }
    
    if (this.isVisible) {
      this.hide();
    } else {
      Popover.hideAllExcept(this);
      this.show();
    }
  }

  show() {
    if (this.isVisible) return; 

    this.popover = document.createElement('div');
    this.popover.className = 'popover';
    
    const arrow = document.createElement('div');
    arrow.className = 'popover-arrow';
  
    const title = document.createElement('h3');
    title.className = 'popover-header';
    title.textContent = this.title;
    
    const content = document.createElement('div');
    content.className = 'popover-body';
    content.textContent = this.content;
    
    this.popover.appendChild(arrow);
    this.popover.appendChild(title);
    this.popover.appendChild(content);
    
    document.body.appendChild(this.popover);
    
    this.positionPopover();
    
    this.isVisible = true;
    Popover.activePopovers.add(this);
    
    setTimeout(() => {
      document.addEventListener('click', this.boundHandleOutsideClick);
    }, 0);
  }

  hide() {
    if (!this.isVisible || !this.popover) return; 
    
    document.body.removeChild(this.popover);
    this.popover = null;
    this.isVisible = false;
    Popover.activePopovers.delete(this);
    
    document.removeEventListener('click', this.boundHandleOutsideClick);
  }

  static hideAllExcept(exceptPopover) {
    Popover.activePopovers.forEach(popover => {
      if (popover !== exceptPopover && popover.isVisible) { 
        popover.hide();
      }
    });
  }

  positionPopover() {
    if (!this.popover) return;

    const elementRect = this.element.getBoundingClientRect();
    const popoverRect = this.popover.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
    
    const top = scrollTop + elementRect.top - popoverRect.height - 10;
    const left = scrollLeft + elementRect.left + (elementRect.width / 2) - (popoverRect.width / 2);
    
    this.popover.style.position = 'absolute';
    this.popover.style.top = `${Math.max(top, 10)}px`;
    this.popover.style.left = `${Math.max(left, 10)}px`;
    
    const arrow = this.popover.querySelector('.popover-arrow');
    if (arrow) { 
      arrow.style.left = `${popoverRect.width / 2 - 10}px`;
    }
  }

  handleOutsideClick(event) {
    if (!this.popover) { 
      document.removeEventListener('click', this.boundHandleOutsideClick);
      return;
    }
    
    if (this.popover && !this.popover.contains(event.target) && event.target !== this.element) { 
      this.hide();
    }
  }

  destroy() {
    if (this.isVisible) { 
      this.hide();
    }
    this.element.removeEventListener('click', this.boundToggle);
    document.removeEventListener('click', this.boundHandleOutsideClick);
    Popover.activePopovers.delete(this);
  }
}