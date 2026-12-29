/**
 * Bolt N Nut - Precision Circular Mouse Gesture Tracking
 * Detects circular motion around the centered vertical bolt, measures angular velocity,
 * and reports active tightening vs. idle state for gravity calculations.
 */

export class CircularControls {
    constructor(domElement, onRotateCallback) {
        this.domElement = domElement;
        this.onRotate = onRotateCallback;

        this.isActive = false;
        this.lastAngle = null;
        this.lastTime = performance.now();
        this.lastMoveTime = 0;
        this.angularSpeed = 0; // radians/sec
        this.centerX = window.innerWidth / 2;
        this.centerY = window.innerHeight / 2;
        this.isPointerDown = false;

        this.bindEvents();
    }

    bindEvents() {
        const updateCenter = () => {
            const rect = this.domElement.getBoundingClientRect();
            this.centerX = rect.left + rect.width / 2;
            this.centerY = rect.top + rect.height / 2;
        };

        window.addEventListener('resize', updateCenter);
        updateCenter();

        const handlePointerDown = (e) => {
            updateCenter();
            this.isPointerDown = true;
            this.lastAngle = Math.atan2(e.clientY - this.centerY, e.clientX - this.centerX);
            this.lastTime = performance.now();
            this.lastMoveTime = performance.now();
        };

        const handlePointerUp = () => {
            this.isPointerDown = false;
            this.lastAngle = null;
            this.angularSpeed = 0;
        };

        const handlePointerMove = (e) => {
            if (!this.isActive) return;

            const now = performance.now();
            const dt = Math.max((now - this.lastTime) / 1000, 0.001);
            this.lastTime = now;
            this.lastMoveTime = now;

            const currentAngle = Math.atan2(e.clientY - this.centerY, e.clientX - this.centerX);

            if (this.lastAngle !== null) {
                let deltaAngle = currentAngle - this.lastAngle;

                // Handle circular wrap-around (-PI to PI)
                if (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
                if (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;

                // Rotational speed in rad/sec
                this.angularSpeed = Math.abs(deltaAngle) / dt;

                // Clockwise motion in screen coordinates (where Y points downward)
                if (Math.abs(deltaAngle) > 0.004) {
                    this.onRotate({
                        deltaAngle,
                        angularSpeed: this.angularSpeed,
                        isClockwise: deltaAngle > 0,
                        clientX: e.clientX,
                        clientY: e.clientY,
                        isPointerDown: this.isPointerDown
                    });
                }
            }

            this.lastAngle = currentAngle;
        };

        this.domElement.addEventListener('pointerdown', handlePointerDown);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);
        window.addEventListener('pointermove', handlePointerMove);

        // Touch support for mobile devices
        this.domElement.addEventListener('touchmove', (e) => {
            if (e.touches.length > 0) {
                const touch = e.touches[0];
                handlePointerMove({ clientX: touch.clientX, clientY: touch.clientY });
            }
        }, { passive: true });
    }

    isActivelyMoving() {
        return (performance.now() - this.lastMoveTime) < 140 && this.angularSpeed > 0.8;
    }

    setActive(active) {
        this.isActive = active;
        if (!active) {
            this.lastAngle = null;
            this.angularSpeed = 0;
        }
    }
}
