export function focusTrap(node: HTMLElement, onEscape?: () => void) {
    const focusableElements = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

    function handleKeyDown(e: KeyboardEvent) {
        const isTabPressed = e.key === 'Tab';

        if (!isTabPressed) {
            if (e.key === 'Escape' && onEscape) {
                onEscape();
            }
            return;
        }

        const focusableContent = node.querySelectorAll<HTMLElement>(focusableElements);
        if (focusableContent.length === 0) return;

        const firstFocusableElement = focusableContent[0];
        const lastFocusableElement = focusableContent[focusableContent.length - 1];

        if (e.shiftKey) { // Shift + Tab
            if (document.activeElement === firstFocusableElement) {
                lastFocusableElement.focus();
                e.preventDefault();
            }
        } else { // Tab
            if (document.activeElement === lastFocusableElement) {
                firstFocusableElement.focus();
                e.preventDefault();
            }
        }
    }

    // Automatically focus first element
    setTimeout(() => {
        const focusable = node.querySelectorAll<HTMLElement>(focusableElements);
        if (focusable.length > 0) {
            focusable[0].focus();
        }
    }, 10);

    node.addEventListener('keydown', handleKeyDown);

    return {
        destroy() {
            node.removeEventListener('keydown', handleKeyDown);
        }
    };
}
