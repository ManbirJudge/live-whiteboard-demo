class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = this.canvas.getContext("2d");
    }

    render(engine) {
        const ctx = this.ctx;
        const { objects, activeObj, viewport } = engine.model;
        
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        ctx.setTransform(
            viewport.scale,
            0,
            0,
            viewport.scale,
            viewport.offset.x,
            viewport.offset.y
        );
        
        for (const obj of objects)
            this.drawObj(obj);

        if (activeObj)
            this.drawObj(activeObj);
    }

    drawObj(obj) {
        const ctx = this.ctx;
        
        switch (obj.type) {  // TODO: switch to registry-based lookup
            case "line": {
                ctx.beginPath();
                ctx.moveTo(obj.data.x1, obj.data.y1);
                ctx.lineTo(obj.data.x2, obj.data.y2);
                ctx.stroke();
                break;
            }
            case "rect": {
                ctx.strokeRect(
                    obj.data.x, 
                    obj.data.y, 
                    obj.data.w, 
                    obj.data.h
                );
                break;
            }
            case "ellipse": {
                ctx.beginPath();
                ctx.ellipse(obj.data.center.x, obj.data.center.y, obj.data.rX, obj.data.rY, 0, 0, 2 * Math.PI);
                ctx.stroke();
                break;
            }
            case "stroke": {
                ctx.beginPath();
                ctx.moveTo(obj.data.points[0].x, obj.data.points[1].y);
                for (const pt of obj.data.points) {   // FIX: we are doubling-counting the 1st point
                    ctx.lineTo(pt.x, pt.y);
                }
                ctx.stroke();
                break;
            }
        }
    }
}
