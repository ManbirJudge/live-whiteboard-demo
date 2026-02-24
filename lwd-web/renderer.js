class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = this.canvas.getContext("2d");

        this.ctx.lineJoin = "round";
    }

    render(engine) {
        const ctx = this.ctx;
        const { objects, activeObj, viewport, selectedObjIdx, lasers } = engine.model;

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

        if (selectedObjIdx >= 0)
            this.drawBoundingBox(objects[selectedObjIdx].boundingBox);

       for (const laser of lasers) 
            this.drawLaser(laser);
    }

    drawObj(obj) {
        const ctx = this.ctx;
        
        ctx.lineWidth = obj.style.strokeWidth;
        ctx.strokeStyle = obj.style.strokeClr;
        ctx.lineJoin = "round";
        ctx.lineCap = obj.style.strokeType === "solid" ? "round" : "butt";
        
        switch (obj.style.strokeType) {
            case "dashed": 
                ctx.setLineDash([obj.style.strokeWidth * 2, obj.style.strokeWidth]);
                break;
            case "dotted": 
                ctx.setLineDash([obj.style.strokeWidth, obj.style.strokeWidth]);
                break;
            case "solid": 
                ctx.setLineDash([]);
                break;
        }

        switch (obj.type) {  // MAYBE: switch to registry-based render function lookup for each object type?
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
                ctx.moveTo(obj.data.points[0].x, obj.data.points[0].y);
                for (const pt of obj.data.points)  // FIX: we are doubling-counting the 1st point
                    ctx.lineTo(pt.x, pt.y);
                ctx.stroke();
                break;
            }
        }
    }

    drawBoundingBox(bb) {
        this.ctx.lineWidth = 1;
        this.ctx.strokeStyle = "lightskyblue";
        this.ctx.lineCap = "round";
        this.ctx.setLineDash([2, 1]);

        this.ctx.strokeRect(
            bb.x1, 
            bb.y1, 
            bb.x2 - bb.x1, 
            bb.y2 - bb.y1
        );
    }

    drawLaser(laserPoints) {
        if (laserPoints.length < 2) return;  // TODO: remove this check for performance improvement
        
        const ctx = this.ctx;
        
        ctx.lineWidth = 3;
        ctx.strokeStyle = "red";
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.shadowColor = "red";
        ctx.shadowBlur = 8;

        const ageOfYoungestPt = performance.now() - laserPoints.at(-1).ts;
        const fadeDur = ageOfYoungestPt - LASER_FADE_START;
        const shouldFade = fadeDur > 0;
        ctx.globalAlpha = Math.exp((-4 * (fadeDur / (LASER_LIFETIME - LASER_FADE_START))) * shouldFade);

        ctx.beginPath();
        ctx.moveTo(laserPoints[0].x, laserPoints[0].y);
        laserPoints.slice(1).forEach(pt => {
            ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.shadowColor = "transparent";
    }
}
