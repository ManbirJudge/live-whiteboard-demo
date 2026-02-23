const canvas = document.getElementById("canvas");
const controlsCont = document.querySelector(".controls-container");

// ---
function getCanvasCoords(evt) {
    const canvasRc = canvas.getBoundingClientRect();
    return {
        x: evt.clientX - canvasRc.left,
        y: evt.clientY - canvasRc.top
    }
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    canvas.style.width = window.innerWidth;
    canvas.style.height = window.innerHeight;
}

// ---
let drawing = false;
let curTool = "ellipse";

const engine = new Engine();
const renderer = new Renderer(canvas);

// ---
window.addEventListener("resize", resizeCanvas);

controlsCont.addEventListener("click", evt => {
    const btn = evt.target.closest("button");
    if (!btn) return;
    
    controlsCont.querySelector(".active").classList.remove("active");
    curTool = btn.getAttribute("data-tool");
    btn.classList.add("active");
});

canvas.addEventListener("pointerdown", evt => {
    drawing = true;
    if (curTool === "select" || curTool === "eraser") return;

    const { x, y } = engine.screenToWorld(getCanvasCoords(evt));
    engine.startObj(curTool, x, y);
});

canvas.addEventListener("pointermove", evt => {
    if (!drawing) return;
    
    if (curTool === "select") {
        engine.model.viewport.offset.x += evt.movementX;
        engine.model.viewport.offset.y += evt.movementY;
    } else if (curTool === "eraser") {
    } else {
        const { x, y } = engine.screenToWorld(getCanvasCoords(evt));
        engine.updateObj(x, y);
    }
});

canvas.addEventListener("pointerup", () => {
    engine.finishObj();
    drawing = false;
});

document.addEventListener("wheel", evt => {  // TODO: understand logic
    const { x: worldX, y: worldY } = engine.screenToWorld({ x: evt.clientX, y: evt.clientY });
    
    const wheel = evt.deltaY < 0 ? 1 : -1;
    engine.model.viewport.scale *= Math.exp(wheel * 0.1);
    // engine.model.viewport.scale += evt.deltaY * -0.001;
    
    engine.model.viewport.offset.x = evt.clientX - worldX * engine.model.viewport.scale;
    engine.model.viewport.offset.y = evt.clientY - worldY * engine.model.viewport.scale;
});

// ---
resizeCanvas();

function loop() {
    engine.update();
    renderer.render(engine);
    window.requestAnimationFrame(loop);
}

window.requestAnimationFrame(loop);
