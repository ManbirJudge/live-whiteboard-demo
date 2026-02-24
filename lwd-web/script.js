const canvas = document.getElementById("canvas");
const controlsCont = document.querySelector(".controls-container");
const strokeWidthIn = document.getElementById("stroke-width-in");
const strokeColorIn = document.getElementById("stroke-color-in");
const strokeTypeSelect = document.getElementById("stroke-type-select");

const dpr = window.devicePixelRatio || 1;

// ---
let isPointerDown = false;
let pointerMoved = false;
let isCtrlDown = false;
let wasCtrlDownBeforePointer = false;

let curTool = "laser";

const engine = new Engine();
const renderer = new Renderer(canvas);

// ---
function getScreenCoords(evt) {  // screen is canvas
    const canvasRc = canvas.getBoundingClientRect();
    return {
        x: evt.clientX - canvasRc.left,
        y: evt.clientY - canvasRc.top
    }
}

function resizeCanvas() { 
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const ctx = canvas.getContext("2d");

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
}

function getCurStyle() {
    return {
        strokeWidth: parseInt(strokeWidthIn.value),
        strokeClr: strokeColorIn.value,
        strokeType: strokeTypeSelect.value
    }
}

function updateSelectedObjStyle() {
    if (engine.isObjSelected())
        engine.updateSelectedObjStyle(getCurStyle());
}

// ---
window.addEventListener("resize", resizeCanvas);

window.addEventListener("keydown", evt => {
    const keyCode = evt.keyCode || evt.which;
    switch (keyCode) {
        case 27:
            engine.deselect();
            return;
    }

    if (evt.ctrlKey)
        isCtrlDown = true;
});

window.addEventListener("keyup", evt => {
    if (isCtrlDown && !evt.ctrlKey)
        isCtrlDown = false;
});

controlsCont.addEventListener("click", evt => {
    const btn = evt.target.closest("button");
    if (!btn) return;
    
    controlsCont.querySelector(".active").classList.remove("active");
    curTool = btn.getAttribute("data-tool");
    btn.classList.add("active");
});

canvas.addEventListener("pointerdown", evt => {
    isPointerDown = true;
    wasCtrlDownBeforePointer = isCtrlDown;
    
    if (curTool === "select" || curTool === "eraser") return;
    
    const { x, y } = engine.screenToWorld(getScreenCoords(evt));
    switch (curTool) {
        case "laser": {
            engine.startLaser(x, y);
            break;
        }
        default: {
            engine.startObj(curTool, x, y, getCurStyle());
        }
    }
});

canvas.addEventListener("pointermove", evt => { 
    if (!isPointerDown) return;
    pointerMoved = true;
    
    if (isCtrlDown && wasCtrlDownBeforePointer) {
        engine.moveSelectedObj({ 
            dx: evt.movementX / engine.model.viewport.scale, 
            dy: evt.movementY / engine.model.viewport.scale
        });
    } else {
        switch (curTool) {
            case "select":
                engine.moveViewport({ dx: evt.movementX, dy: evt.movementY });
                break;
            case "eraser":
                break;
            case "laser": {
                const { x, y } = engine.screenToWorld(getScreenCoords(evt));
                engine.moveLaser(x, y);
                break;
            }
            default: {
                const { x, y } = engine.screenToWorld(getScreenCoords(evt));
                engine.updateObj(x, y);
            }
        }
    }
});

canvas.addEventListener("pointerup", () => {
    if (!isPointerDown) return;

    engine.finishObj();
    isPointerDown = false;
});

canvas.addEventListener("click", evt => {
    if (pointerMoved) {
        pointerMoved = false;
        return;
    }

    if (curTool === "select")
        engine.select(engine.screenToWorld(getScreenCoords(evt)));
});

document.addEventListener("wheel", evt => {  // TODO: understand logic
    const { x: worldX, y: worldY } = engine.screenToWorld({ x: evt.clientX, y: evt.clientY });
    
    const zoomIn = evt.deltaY < 0 ? 1 : -1;
    engine.scaleViewport(Math.exp(zoomIn * 0.1));
    
    engine.setViewportOffset({
        x: evt.clientX - worldX * engine.model.viewport.scale,
        y: evt.clientY - worldY * engine.model.viewport.scale
    });
});

strokeWidthIn.addEventListener("change", updateSelectedObjStyle);
strokeColorIn.addEventListener("change", updateSelectedObjStyle);
strokeTypeSelect.addEventListener("change", updateSelectedObjStyle);

// ---
function loop(now) {
    engine.update(now);
    renderer.render(engine);
    window.requestAnimationFrame(loop);
}

resizeCanvas();

window.requestAnimationFrame(loop);
