"use strict";

window.NovelEngine = {
    currentSceneKey: "scene1",
    currentLineIndex: 0,

    init: function() {
        const textWindow = document.getElementById("interactiveBox");
        if (textWindow) {
            textWindow.onclick = () => this.advanceLine();
        }
        this.startScene("scene1");
    },

    startScene: function(sceneKey) {
        if (!visualNovelData[sceneKey]) {
            console.error("Requested storyboard layout scene missing:", sceneKey);
            return;
        }
        this.currentSceneKey = sceneKey;
        this.currentLineIndex = 0;
        this.renderCurrentLine();
    },

    renderCurrentLine: function() {
        const lines = visualNovelData[this.currentSceneKey];
        const currentData = lines[this.currentLineIndex];
        
        const textElement = document.getElementById("sceneText");
        const nameElement = document.getElementById("speakerName");
        const ziziusSprite = document.getElementById("ziziusSprite");
        const asmodeusSprite = document.getElementById("asmodeusSprite");
        
        if (!textElement) return;

        textElement.style.transition = "none";
        textElement.style.opacity = "0";
        
        if (nameElement) {
            nameElement.innerText = currentData.speaker || "";
        }
        
        if (ziziusSprite && asmodeusSprite) {
            ziziusSprite.classList.remove("active");
            asmodeusSprite.classList.remove("active");

            if (currentData.sprite) {
                if (currentData.sprite.includes("zizius")) {
                    ziziusSprite.src = currentData.sprite;
                    ziziusSprite.classList.add("active");
                } else if (currentData.sprite.includes("asmodeus")) {
                    asmodeusSprite.src = currentData.sprite;
                    asmodeusSprite.classList.add("active");
                }
            }
        }
        
        setTimeout(() => {
            textElement.innerText = currentData.text;
            textElement.style.transition = "opacity 0.3s ease";
            textElement.style.opacity = "1";
        }, 150);
    },

    advanceLine: function() {
        const lines = visualNovelData[this.currentSceneKey];
        this.currentLineIndex++;

        if (this.currentLineIndex < lines.length) {
            this.renderCurrentLine();
        } else {
            this.completeScene();
        }
    },

    completeScene: function() {
        // Calculate the next scene key by incrementing the current scene number
        const sceneNumber = parseInt(this.currentSceneKey.replace("scene", ""));
        const nextSceneKey = "scene" + (sceneNumber + 1);

        if (visualNovelData[nextSceneKey]) {
            console.log("Moving to the next narrative segment: " + nextSceneKey);
            this.startScene(nextSceneKey);
        } else {
            // Truly finished everything in the story data file
            const textElement = document.getElementById("sceneText");
            const nameElement = document.getElementById("speakerName");
            const ziziusSprite = document.getElementById("ziziusSprite");
            const asmodeusSprite = document.getElementById("asmodeusSprite");

            if (nameElement) nameElement.innerText = "";
            if (ziziusSprite) ziziusSprite.classList.remove("active");
            if (asmodeusSprite) asmodeusSprite.classList.remove("active");
            
            if (textElement) {
                textElement.innerText = "[ All Scenes Dissolved. Prepare for Battle. ]";
            }
            console.log("Full campaign storyboard playthrough complete. Returning to game loop.");
        }
    }
};

window.onload = () => {
    window.NovelEngine.init();
};