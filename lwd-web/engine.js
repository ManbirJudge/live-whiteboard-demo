function Point(x, y) {
    return { x, y }
}

function perpDist(pt, p1, p2) {
    const area = Math.abs((p2.x - pt.x) * (p1.y - pt.y) - (p2.y - pt.y) * (p1.x - pt.x));  // cross product
    const len = Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
    return area / len;
}

function chaikinSmooth(points, nIter) {
    if (nIter === 0) return points;

    const smoothed = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i];
        const p1 = points[i + 1];

        smoothed.push({
            x: 0.75 * p0.x + 0.25 * p1.x,
            y: 0.75 * p0.y + 0.25 * p1.y
        });
        smoothed.push({
            x: 0.25 * p0.x + 0.75 * p1.x,
            y: 0.25 * p0.y + 0.75 * p1.y
        });
    }
    smoothed.push(points.at(-1));

    return chaikinSmooth(smoothed, nIter - 1);
}

function douglasPeucker(points, epsilon) {
    const end = points.length;
    let dMax = 0;
    let idx = 0;

    for (let i = 1; i < end - 1; i++) {
        const d = perpDist(points[i], points[0], points[end - 1]);
        if (d > dMax) {
            idx = i;
            dMax = d;
        }
    }
    
    if (dMax > epsilon) {
        const res1 = douglasPeucker(points.slice(0, idx + 1), epsilon);
        const res2 = douglasPeucker(points.slice(idx), epsilon);
        return [
            ...res1.slice(0, res1.length - 1),
            ...res2
        ];
    } else {
        return [points[0], points[end - 1]];
    }
}

class Engine {
    constructor() {
        this.model = {
            objects: [],
            activeObj: null,
            viewport: {
                offset: { x: 0, y: 0 },
                scale: 1
            },
            selectedObjIdx: -1,
            lasers: []
        };
    }
    
    update(now) {
        this.model.lasers = this.model.lasers.reduce((acc, laser) => {
            const firstAlivePtIdx = laser.findIndex(pt => (now - pt.ts) < LASER_LIFETIME);
            if (firstAlivePtIdx !== -1)
                acc.push(laser.slice(firstAlivePtIdx));
            return acc;
        }, []);
    }

    // ---
    startObj(type, x, y, style) {
        this.model.activeObj = { 
            type,
            tmpData: { x1: x, y1: y },
            data: {},
            style
        };

        switch (type) {
            case "line": {
                this.model.activeObj.data = {
                    x1: x, y1: y,
                    x2: x, y2: y
                };
                break;
            }
            case "rect": {
                this.model.activeObj.data = { x, y };
                break;
            }
            case "ellipse": {
                this.model.activeObj.data = {
                    center: { x, y },
                    rX: 0,
                    rY: 0
                };
                break;
            }
            case "stroke": {
                this.model.activeObj.data.points = [{ x, y }];
                this.model.activeObj.tmpData.points = [{ x, y }];
                break;
            }
        }
    }

    updateObj(x, y) {
        if (this.model.activeObj) {
            const tmpData = this.model.activeObj.tmpData;

            switch (this.model.activeObj.type) {
                case "line": {
                    this.model.activeObj.data.x2 = x;
                    this.model.activeObj.data.y2 = y;
                    break;
                }
                case "rect": {
                    this.model.activeObj.data.w = x - tmpData.x1;
                    this.model.activeObj.data.h = y - tmpData.y1;
                    break;
                }
                case "ellipse": {
                    this.model.activeObj.data = {
                        center: { x: (tmpData.x1 + x) / 2, y: (tmpData.y1 + y) / 2},
                        rX: Math.abs(tmpData.x1 - x) / 2,
                        rY: Math.abs(tmpData.y1 - y) / 2
                    };
                    break;
                }
                case "stroke": {
                    tmpData.points.push({ x, y });
                    
                    let oldPts = this.model.activeObj.tmpData.points;
                    this.model.activeObj.data.points = douglasPeucker(chaikinSmooth(oldPts, 4), 0.75);
                    
                    break;
                }
            }
        }
    }

    finishObj() {
        if (this.model.activeObj) {
            const activeObjData = this.model.activeObj.data;
            switch (this.model.activeObj.type) {
                case "line": {
                    this.model.activeObj.boundingBox = activeObjData;
                    break;
                }
                case "rect": {
                    this.model.activeObj.boundingBox = {
                        x1: activeObjData.x,
                        y1: activeObjData.y,
                        x2: activeObjData.x + activeObjData.w,
                        y2: activeObjData.y + activeObjData.h
                    }
                    break;
                }
                case "ellipse": {
                    this.model.activeObj.boundingBox = {
                        x1: activeObjData.center.x - activeObjData.rX,
                        y1: activeObjData.center.y - activeObjData.rY,
                        x2: activeObjData.center.x + activeObjData.rX,
                        y2: activeObjData.center.y + activeObjData.rY,
                    }
                    break;
                }
                case "stroke": {
                    let oldPts = this.model.activeObj.tmpData.points;
                    this.model.activeObj.data.points = douglasPeucker(chaikinSmooth(oldPts, 4), 0.75);

                    this.model.activeObj.boundingBox = this.model.activeObj.data.points.reduce((acc, point) => ({
                        x1: Math.min(acc.x1, point.x),
                        x2: Math.max(acc.x2, point.x),
                        y1: Math.min(acc.y1, point.y),
                        y2: Math.max(acc.y2, point.y)
                    }), { 
                        x1: Infinity, x2: -Infinity, 
                        y1: Infinity, y2: -Infinity 
                    });
                }
            }

            delete this.model.activeObj.tmpData;
            this.model.objects.push(this.model.activeObj);
            this.model.activeObj = null;
        }
    }

    // ---
    moveViewport({ dx, dy }) {
        this.model.viewport.offset.x += dx;
        this.model.viewport.offset.y += dy;
    }

    setViewportOffset(off) {
        this.model.viewport.offset = off;
    }

    scaleViewport(scaleFactor) {
        this.model.viewport.scale *= scaleFactor;
    }
    
    // ---
    screenToWorld({ x, y }) {
        const s = this.model.viewport.scale;
        const off = this.model.viewport.offset;
        return {
            x: (x - off.x) / s,
            y: (y - off.y) / s
        }
    }

    worldToScreen({ x, y }) {
        const s = this.model.viewport.scale;
        const off = this.model.viewport.offset;
        return {
            x: x * s + off.x,
            y: y * s + off.y 
        }
    }
        
    // ---
    select({ x, y }) {
        const nothingSelected = this.model.objects.every((obj, i) => {
            const bb = obj.boundingBox;
            if ((bb.x1 <= x && x <= bb.x2) && (bb.y1 <= y && y <= bb.y2)) {
                this.model.selectedObjIdx = i;
                return false;
            }
            return true;
        });

        if (nothingSelected) this.deselect();
    }

    deselect() {
        this.model.selectedObjIdx = -1;
    }

    isObjSelected() {
        return this.model.selectedObjIdx != -1;
    }

    updateSelectedObjStyle(newPartialStyle) {
        if (!this.isObjSelected()) return;
        
        const oldStyle = this.model.objects[this.model.selectedObjIdx].style;
        this.model.objects[this.model.selectedObjIdx].style = {
            ...oldStyle,
            ...newPartialStyle
        }
    }

    moveSelectedObj({ dx, dy }) {
        if (!this.isObjSelected()) return;

        const oldData = this.model.objects[this.model.selectedObjIdx].data;
        const oldBb = this.model.objects[this.model.selectedObjIdx].boundingBox;

        switch (this.model.objects[this.model.selectedObjIdx].type) {
            case "line":
                this.model.objects[this.model.selectedObjIdx].data = {
                    x1: oldData.x1 + dx,
                    y1: oldData.y1 + dy,
                    x2: oldData.x2 + dx,
                    y2: oldData.y2 + dy
                };
                break;
            case "rect":
                this.model.objects[this.model.selectedObjIdx].data = {
                    ...oldData,
                    x: oldData.x + dx,
                    y: oldData.y + dy
                };
                break;
            case "ellipse":
                this.model.objects[this.model.selectedObjIdx].data = {
                    ...oldData,
                    center: {
                        x: oldData.center.x + dx,
                        y: oldData.center.y + dy
                    }
                };
                break;
            case "stroke":
                this.model.objects[this.model.selectedObjIdx].data.points = oldData.points.map(p => { return { x: p.x + dx, y: p.y + dy }; });
                break;
        }

        this.model.objects[this.model.selectedObjIdx].boundingBox = {
            x1: oldBb.x1 + dx,
            y1: oldBb.y1 + dy,
            x2: oldBb.x2 + dx,
            y2: oldBb.y2 + dy
        }
    }

    // ---
    startLaser(x, y) {
        this.model.lasers.push([{ x, y, ts: performance.now() }]);
    }

    moveLaser(x, y) {
        if (this.model.lasers.length == 0) return;
        this.model.lasers.at(-1).push({ x, y, ts: performance.now() });
    }
}
