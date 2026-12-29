/**
 * Nut & Bolt - Lubricant & Friction Physics Controller
 * Handles subtle oil application, friction coefficient drops, and Mohanlal meme triggering.
 */

import { sound } from './audio.js';

export class LubricantSystem {
    constructor(scene, onMohanlalReactionCallback) {
        this.scene = scene;
        this.onMohanlalReaction = onMohanlalReactionCallback;
        this.applicationCount = 0;

        // Connect 3D scene drag-drop callback
        if (this.scene) {
            this.scene.onOilAppliedCallback = () => this.handleOilApplied();
        }
    }

    handleOilApplied() {
        this.applicationCount++;
        sound.playOilSquirt();

        // Trigger Mohanlal meme reaction immediately!
        if (this.onMohanlalReaction) {
            this.onMohanlalReaction({
                count: this.applicationCount
            });
        }
    }

    // Programmatic trigger if player clicks the UI oil button
    triggerOilApplication() {
        if (!this.scene) return;
        this.scene.applyLubrication();
    }
}
