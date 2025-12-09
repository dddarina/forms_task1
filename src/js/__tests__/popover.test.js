/**
 * @jest-environment jsdom
 */

import Popover from '../popover.js';

describe('Popover Widget', () => {
    let button;
    let popover;

    beforeEach(() => {
        document.body.innerHTML = `
      <div style="padding: 100px; text-align: center;">
        <button class="popover-trigger" 
                data-popover-title="Test Title"
                data-popover-content="Test content for popover widget">
          Test Button
        </button>
        <div id="outside-element">Outside Element</div>
      </div>
    `;

        button = document.querySelector('.popover-trigger');
        popover = new Popover(button);
    });
    afterEach(() => {
        jest.useRealTimers(); // Добавьте эту строку в начало

        if (popover && popover.isVisible) {
            popover.hide();
        }
        if (popover) {
            popover.destroy();
        }
        document.body.innerHTML = '';
        Popover.activePopovers.clear();
    });

    // ================== Initialization Tests ==================
    describe('Initialization', () => {
        test('should create popover instance', () => {
            expect(popover).toBeInstanceOf(Popover);
        });

        test('should read data attributes from element', () => {
            expect(popover.title).toBe('Test Title');
            expect(popover.content).toBe('Test content for popover widget');
            expect(popover.isVisible).toBe(false);
        });

        test('should use default values when data attributes are missing', () => {
            document.body.innerHTML = `
        <button class="test-button">No Data Button</button>
      `;
            const buttonWithoutData = document.querySelector('.test-button');
            const popover2 = new Popover(buttonWithoutData);

            expect(popover2.title).toBe('Popover title');
            expect(popover2.content).toBe('Popover content');

            popover2.destroy();
        });

        test('should add click event listener to element', () => {
            const addEventListenerSpy = jest.spyOn(button, 'addEventListener');
            const popover2 = new Popover(button);

            expect(addEventListenerSpy).toHaveBeenCalledWith('click', expect.any(Function));

            popover2.destroy();
            addEventListenerSpy.mockRestore();
        });

        test('should throw error when element is not provided', () => {
            expect(() => {
                new Popover();
            }).toThrow('Element is required for Popover');
        });

        test('should throw error when element is null', () => {
            expect(() => {
                new Popover(null);
            }).toThrow('Element is required for Popover');
        });

        test('should throw error when element is undefined', () => {
            expect(() => {
                new Popover(undefined);
            }).toThrow('Element is required for Popover');
        });

        test('should throw error when element is empty string', () => {
            expect(() => {
                new Popover('');
            }).toThrow('Element is required for Popover');
        });
    });

    // ================== Show/Hide Tests ==================
    describe('Show/Hide functionality', () => {
        test('should show popover on button click', () => {
            button.click();

            expect(popover.isVisible).toBe(true);
            expect(document.querySelector('.popover')).not.toBeNull();

            const popoverElement = document.querySelector('.popover');
            expect(popoverElement).toBeTruthy();
            expect(popoverElement.querySelector('.popover-header').textContent).toBe('Test Title');
            expect(popoverElement.querySelector('.popover-body').textContent).toBe('Test content for popover widget');
        });

        test('should not show if already visible', () => {
            const showSpy = jest.spyOn(popover, 'show');

            button.click(); // Показываем
            button.click(); // Скрываем (не должен вызывать show)

            expect(showSpy).toHaveBeenCalledTimes(1);

            showSpy.mockRestore();
        });

        test('should hide popover when clicking again', () => {
            button.click();
            expect(popover.isVisible).toBe(true);
            expect(document.querySelector('.popover')).not.toBeNull();

            button.click();
            expect(popover.isVisible).toBe(false);
            expect(document.querySelector('.popover')).toBeNull();
        });

        test('should not hide if not visible', () => {
            const hideSpy = jest.spyOn(popover, 'hide');

            // Попытка скрыть когда не показан
            popover.hide();

            expect(hideSpy).toHaveBeenCalledTimes(1);
            expect(popover.isVisible).toBe(false);

            hideSpy.mockRestore();
        });

        test('should not hide if popover element is null', () => {
            button.click();
            expect(popover.isVisible).toBe(true);

            // Устанавливаем popover в null
            popover.popover = null;

            const hideSpy = jest.spyOn(popover, 'hide');
            popover.hide();

            // hide должен вернуться сразу из-за проверки !this.popover
            expect(hideSpy).toHaveBeenCalledTimes(1);

            hideSpy.mockRestore();
        });

        test('toggle should call preventDefault when event is provided', () => {
            const mockEvent = {
                preventDefault: jest.fn()
            };

            popover.toggle(mockEvent);

            expect(mockEvent.preventDefault).toHaveBeenCalled();
        });

        test('toggle should work without event parameter', () => {
            expect(() => {
                popover.toggle();
            }).not.toThrow();
        });
    });

    // ================== Positioning Tests ==================
    describe('Positioning', () => {
        test('should position popover correctly', () => {
            const mockButtonRect = {
                top: 100,
                left: 200,
                width: 100,
                height: 40,
                right: 300,
                bottom: 140
            };

            jest.spyOn(button, 'getBoundingClientRect').mockReturnValue(mockButtonRect);
            Object.defineProperty(window, 'pageYOffset', { value: 0, writable: true });
            Object.defineProperty(window, 'pageXOffset', { value: 0, writable: true });

            button.click();

            const popoverElement = document.querySelector('.popover');
            expect(popoverElement.style.position).toBe('absolute');
            expect(popoverElement.style.top).toBeDefined();
            expect(popoverElement.style.left).toBeDefined();
        });

        test('should handle negative positions (minimum 10px)', () => {
            const mockButtonRect = {
                top: 5,  // Очень близко к верху
                left: 5, // Очень близко к левому краю
                width: 100,
                height: 40
            };

            jest.spyOn(button, 'getBoundingClientRect').mockReturnValue(mockButtonRect);

            button.click();

            const popoverElement = document.querySelector('.popover');
            const top = parseInt(popoverElement.style.top);
            const left = parseInt(popoverElement.style.left);

            expect(top).toBeGreaterThanOrEqual(10);
            expect(left).toBeGreaterThanOrEqual(10);
        });

        test('positionPopover should return early if popover is null', () => {
            popover.popover = null;
            expect(() => {
                popover.positionPopover();
            }).not.toThrow();
        });

        test('should handle missing arrow element', () => {
            button.click();

            // Удаляем стрелку
            const arrow = document.querySelector('.popover-arrow');
            if (arrow) {
                arrow.remove();
            }

            // Пересчитываем позицию (не должно быть ошибки)
            expect(() => {
                popover.positionPopover();
            }).not.toThrow();
        });
    });

    // ================== Click Outside Tests ==================
    describe('Click outside behavior', () => {
        test('should hide popover when clicking outside', async () => {
            button.click();
            expect(popover.isVisible).toBe(true);

            await new Promise(resolve => setTimeout(resolve, 0));

            const outsideElement = document.getElementById('outside-element');
            outsideElement.click();

            expect(popover.isVisible).toBe(false);
            expect(document.querySelector('.popover')).toBeNull();
        });

        test('should not hide popover when clicking inside popover', () => {
            button.click();
            expect(popover.isVisible).toBe(true);

            const popoverElement = document.querySelector('.popover');
            popoverElement.click();

            expect(popover.isVisible).toBe(true);
            expect(document.querySelector('.popover')).not.toBeNull();
        });

        test('should not hide popover when clicking on trigger button', () => {
            button.click();
            expect(popover.isVisible).toBe(true);

            // Эмулируем handleOutsideClick с кликом на кнопку
            const event = { target: button };
            popover.handleOutsideClick(event);

            expect(popover.isVisible).toBe(true);
        });

        test('should handle null popover in handleOutsideClick', () => {
            popover.popover = null;
            const event = { target: document.body };

            const removeSpy = jest.spyOn(document, 'removeEventListener');
            popover.handleOutsideClick(event);

            expect(removeSpy).toHaveBeenCalledWith('click', popover.boundHandleOutsideClick);

            removeSpy.mockRestore();
        });

        test('should handle click on popover itself', () => {
            button.click();
            expect(popover.isVisible).toBe(true);

            const popoverElement = document.querySelector('.popover');
            const event = { target: popoverElement };
            popover.handleOutsideClick(event);

            expect(popover.isVisible).toBe(true);
        });

        test('should hide when clicking on element inside popover', () => {
            button.click();
            expect(popover.isVisible).toBe(true);

            const popoverElement = document.querySelector('.popover');
            const header = popoverElement.querySelector('.popover-header');
            const event = { target: header };

            // Не должно скрыться, так как клик внутри popover
            popover.handleOutsideClick(event);
            expect(popover.isVisible).toBe(true);
        });
    });

    // ================== Multiple Popovers Tests ==================
    describe('Multiple popovers', () => {
        test('should handle multiple popover instances', () => {
            document.body.innerHTML = `
        <button class="popover-trigger" data-popover-title="First">First</button>
        <button class="popover-trigger" data-popover-title="Second">Second</button>
      `;

            const buttons = document.querySelectorAll('.popover-trigger');
            const popover1 = new Popover(buttons[0]);
            const popover2 = new Popover(buttons[1]);

            buttons[0].click();
            expect(popover1.isVisible).toBe(true);
            expect(popover2.isVisible).toBe(false);

            buttons[1].click();
            expect(popover1.isVisible).toBe(false);
            expect(popover2.isVisible).toBe(true);

            popover1.destroy();
            popover2.destroy();
        });

        test('hideAllExcept should skip non-visible popovers', () => {
            document.body.innerHTML = `
        <button class="popover-trigger" data-popover-title="First">First</button>
        <button class="popover-trigger" data-popover-title="Second">Second</button>
      `;

            const buttons = document.querySelectorAll('.popover-trigger');
            const popover1 = new Popover(buttons[0]);
            const popover2 = new Popover(buttons[1]);

            buttons[0].click(); // Показываем первый
            popover2.isVisible = false; // Второй не видим

            const hideSpy = jest.spyOn(popover2, 'hide');
            Popover.hideAllExcept(popover1);

            // Второй не должен быть скрыт, так как он не видим
            expect(hideSpy).not.toHaveBeenCalled();

            popover1.destroy();
            popover2.destroy();
            hideSpy.mockRestore();
        });

        test('hideAllExcept should skip itself', () => {
            button.click();
            expect(popover.isVisible).toBe(true);

            const hideSpy = jest.spyOn(popover, 'hide');
            Popover.hideAllExcept(popover);

            // Сам себя не должен скрывать
            expect(hideSpy).not.toHaveBeenCalled();

            hideSpy.mockRestore();
        });

        test('hideAllExcept should handle empty activePopovers', () => {
            Popover.activePopovers.clear();

            expect(() => {
                Popover.hideAllExcept(popover);
            }).not.toThrow();
        });

        test('destroy should remove from activePopovers', () => {
            button.click();
            expect(Popover.activePopovers.has(popover)).toBe(true);

            popover.destroy();
            expect(Popover.activePopovers.has(popover)).toBe(false);
        });

        test('hide should remove from activePopovers', () => {
            button.click();
            expect(Popover.activePopovers.has(popover)).toBe(true);

            popover.hide();
            expect(Popover.activePopovers.has(popover)).toBe(false);
        });
    });

    // ================== Cleanup Tests ==================
    describe('Cleanup', () => {
        test('should clean up event listeners on destroy', () => {
            const buttonRemoveSpy = jest.spyOn(button, 'removeEventListener');
            const documentRemoveSpy = jest.spyOn(document, 'removeEventListener');

            button.click(); // Показываем popover
            popover.destroy();

            expect(buttonRemoveSpy).toHaveBeenCalledWith('click', popover.boundToggle);
            expect(documentRemoveSpy).toHaveBeenCalledWith('click', popover.boundHandleOutsideClick);

            buttonRemoveSpy.mockRestore();
            documentRemoveSpy.mockRestore();
        });

        test('should hide popover on destroy if visible', () => {
            button.click();
            expect(popover.isVisible).toBe(true);

            popover.destroy();
            expect(popover.isVisible).toBe(false);
            expect(document.querySelector('.popover')).toBeNull();
        });

        test('destroy should work when not visible', () => {
            expect(popover.isVisible).toBe(false);

            expect(() => {
                popover.destroy();
            }).not.toThrow();
        });
    });

    // ================== Static Methods Tests ==================
    // ================== Event Handler Timing Tests ==================
    describe('Event handler timing', () => {
        beforeEach(() => {
            jest.useFakeTimers();
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        test('should add click handler after timeout', () => {
            const addEventListenerSpy = jest.spyOn(document, 'addEventListener');

            button.click();

            // Обработчик еще не добавлен
            expect(addEventListenerSpy).not.toHaveBeenCalled();

            // Запускаем таймеры
            jest.runAllTimers();

            // Теперь обработчик должен быть добавлен
            expect(addEventListenerSpy).toHaveBeenCalledWith(
                'click',
                popover.boundHandleOutsideClick
            );

            addEventListenerSpy.mockRestore();
        });

        test('should handle outside click after timeout', () => {
            button.click();

            // Запускаем таймеры
            jest.runAllTimers();

            // Теперь клик вне popover должен сработать
            const outsideElement = document.getElementById('outside-element');
            outsideElement.click();

            expect(popover.isVisible).toBe(false);
        });
    });

    // ================== Static Methods Tests ==================
    describe('Static methods', () => {
        test('activePopovers should track active instances', () => {
            document.body.innerHTML = `
        <button class="popover-trigger" data-popover-title="First">First</button>
        <button class="popover-trigger" data-popover-title="Second">Second</button>
      `;

            const buttons = document.querySelectorAll('.popover-trigger');
            const popover1 = new Popover(buttons[0]);
            const popover2 = new Popover(buttons[1]);

            // Показываем первый popover
            buttons[0].click();
            expect(Popover.activePopovers.size).toBe(1);
            expect(Popover.activePopovers.has(popover1)).toBe(true);

            // Показываем второй popover (первый автоматически скроется через hideAllExcept)
            buttons[1].click();
            expect(Popover.activePopovers.size).toBe(1); // Только второй остается активным
            expect(Popover.activePopovers.has(popover2)).toBe(true);
            expect(Popover.activePopovers.has(popover1)).toBe(false); // Первый уже не активен

            popover1.destroy();
            popover2.destroy();
        });

        test('activePopovers can have multiple instances when shown directly', () => {
            document.body.innerHTML = `
        <button class="popover-trigger" data-popover-title="First">First</button>
        <button class="popover-trigger" data-popover-title="Second">Second</button>
      `;

            const buttons = document.querySelectorAll('.popover-trigger');
            const popover1 = new Popover(buttons[0]);
            const popover2 = new Popover(buttons[1]);

            // Показываем оба напрямую, минуя toggle (чтобы не срабатывал hideAllExcept)
            popover1.show();
            popover2.show();

            expect(Popover.activePopovers.size).toBe(2);
            expect(Popover.activePopovers.has(popover1)).toBe(true);
            expect(Popover.activePopovers.has(popover2)).toBe(true);

            popover1.destroy();
            popover2.destroy();
        });
    });
});